import { Router } from "express";
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import TeacherProfile from "../models/TeacherProfile.js";
import { requireAuth } from "../middleware/auth.js";
import { requireDatabase } from "../middleware/database.js";
import { readSubjectsTaught } from "../utils/teacherSelection.js";
import { isValidEmailFormat, hasMailDomain } from "../utils/emailCheck.js";
import { emailConfigured, sendVerificationEmail, sendPasswordResetEmail } from "../utils/mailer.js";

const router = Router();
const sessionCookie = "meetmyteacher_session";
const sessionDuration = 7 * 24 * 60 * 60 * 1000;

const OTP_TTL_MS = 5 * 60 * 1000;
const OTP_COOLDOWN_MS = 60 * 1000;
const OTP_MAX_ATTEMPTS = 5;
const OTP_MAX_REQUESTS = 5;
const OTP_REQUEST_WINDOW_MS = 60 * 60 * 1000;
const RESET_TTL_MS = 15 * 60 * 1000;
const RESET_COOLDOWN_MS = 60 * 1000;
const RESET_MAX_ATTEMPTS = 5;

const OTP_FIELDS = "+otpHash +otpExpiresAt +otpAttempts +otpLastSentAt +otpRequestCount +otpRequestWindowAt";
const RESET_FIELDS = "+resetTokenHash +resetTokenExpiresAt +resetAttempts +resetLastSentAt +resetRequestCount +resetRequestWindowAt";
const OTP_CLEAR = { otpHash: null, otpExpiresAt: null, otpAttempts: 0 };
const RESET_CLEAR = { resetTokenHash: null, resetTokenExpiresAt: null, resetAttempts: 0 };

function cookieOptions(remember = true) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    ...(remember ? { maxAge: sessionDuration } : {}),
    path: "/",
  };
}

function makeToken(user, remember = true) {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error("Set JWT_SECRET to a random value at least 32 characters long in .env.");
  }

  return jwt.sign({ sub: user.id }, process.env.JWT_SECRET, { expiresIn: remember ? "7d" : "12h" });
}

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    ...(user.role === "teacher" ? { verificationStatus: user.verificationStatus || "pending" } : {}),
  };
}

function normalizeEmail(value) {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

// Cryptographically secure 6-digit code, always exactly 6 digits (for example "004215").
function makeOtp() {
  return String(crypto.randomInt(0, 1000000)).padStart(6, "0");
}

function isSixDigitCode(value) {
  return typeof value === "string" && /^\d{6}$/.test(value.trim());
}

function requestWindowActive(windowAt) {
  if (!windowAt) return false;
  return Date.now() - new Date(windowAt).getTime() < OTP_REQUEST_WINDOW_MS;
}

function parseList(value, maxItems, maxLength) {
  const raw = Array.isArray(value) ? value : typeof value === "string" ? value.split(",") : [];
  const items = [...new Set(raw.map(item => (typeof item === "string" ? item.trim() : "")).filter(Boolean))];
  if (!items.length || items.length > maxItems || items.some(item => item.length > maxLength)) return null;
  return items;
}

async function teacherRegistration(body) {
  const qualification = typeof body.qualification === "string" ? body.qualification.trim() : "";
  const about = typeof body.about === "string" ? body.about.trim() : "";
  const phone = typeof body.phone === "string" ? body.phone.trim() : "";
  const yearsExperience = Number(body.yearsExperience);
  const rate = Number(body.rate);

  if (!qualification || qualification.length > 160) return { message: "Enter your highest qualification (1 to 160 characters)." };
  if (!Number.isInteger(yearsExperience) || yearsExperience < 0 || yearsExperience > 60) {
    return { message: "Teaching experience must be a whole number of years from 0 to 60." };
  }
  if (!about || about.length > 1200) return { message: "Enter a short biography of 1 to 1200 characters." };
  if (!phone || phone.length < 5 || phone.length > 30) return { message: "Enter a contact number of 5 to 30 characters." };
  if (body.rate === "" || body.rate == null || !Number.isFinite(rate) || rate < 0 || rate > 100000) {
    return { message: "Session fee must be a number from 0 to 100000." };
  }

  // New forms send the selected subject, topic and level IDs. Old text lists still work.
  let selection;
  if (body.subjectsTaught !== undefined) {
    selection = await readSubjectsTaught(body.subjectsTaught);
    if (selection.message) return selection;
  } else {
    const subjects = parseList(body.subjects, 10, 80);
    const topics = parseList(body.topics, 30, 80);
    const levels = parseList(body.levels, 20, 40);
    if (!subjects || !topics || !levels) {
      return { message: "Add at least one subject, topic and education level. Use commas to separate items." };
    }
    selection = {
      subjectsTaught: [], subject: subjects[0], otherSubjects: subjects.slice(1), topics, levels,
    };
  }

  return { qualification, about, phone, yearsExperience, rate, ...selection };
}

// Save a new code on the user. The old code is overwritten, so it stops working immediately.
async function issueOtp(user) {
  const otp = makeOtp();
  const now = new Date();
  const codeHash = await bcrypt.hash(otp, 10);
  const active = requestWindowActive(user.otpRequestWindowAt);
  const updates = {
    otpHash: codeHash,
    otpExpiresAt: new Date(now.getTime() + OTP_TTL_MS),
    otpAttempts: 0,
    otpLastSentAt: now,
    otpRequestCount: active ? (user.otpRequestCount || 0) + 1 : 1,
    otpRequestWindowAt: active ? user.otpRequestWindowAt : now,
  };
  await User.updateOne({ _id: user._id }, { $set: updates });
  await sendVerificationEmail(user.email, otp);
  return otp;
}

// POST /api/auth/register (also /signup)
router.post(["/signup", "/register"], requireDatabase, async (request, response) => {
  try {
    const body = request.body ?? {};
    const { name, password, role } = body;
    const normalizedEmail = normalizeEmail(body.email);
    const normalizedName = typeof name === "string" ? name.trim() : "";

    if (!normalizedName || normalizedName.length > 100) {
      return response.status(400).json({ message: "Enter a name of 1 to 100 characters." });
    }
    if (!isValidEmailFormat(normalizedEmail)) {
      return response.status(400).json({ message: "Enter a valid email address." });
    }
    if (typeof password !== "string" || password.length < 8 || password.length > 128) {
      return response.status(400).json({ message: "Password must be between 8 and 128 characters." });
    }
    if (!["student", "teacher"].includes(role)) {
      return response.status(400).json({ message: "Choose Student or Teacher to create your account." });
    }

    let profileInput = null;
    if (role === "teacher") {
      profileInput = await teacherRegistration(body);
      if (profileInput.message) return response.status(400).json({ message: profileInput.message });
    }

    // Reject domains that cannot receive mail at all (no MX record).
    if (!(await hasMailDomain(normalizedEmail))) {
      return response.status(400).json({ message: "Enter a valid email address with a working mail domain." });
    }

    if (await User.exists({ email: normalizedEmail })) {
      return response.status(409).json({ message: "An account with this email already exists. Sign in instead." });
    }
    if (!emailConfigured()) {
      return response.status(503).json({ message: "Email verification is not available right now. Contact platform support." });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const now = new Date();
    const otp = makeOtp();
    const user = await User.create({
      name: normalizedName,
      email: normalizedEmail,
      passwordHash,
      role,
      phone: profileInput?.phone || "",
      verificationStatus: role === "teacher" ? "pending" : "approved",
      emailVerified: false,
      otpHash: await bcrypt.hash(otp, 10),
      otpExpiresAt: new Date(now.getTime() + OTP_TTL_MS),
      otpAttempts: 0,
      otpLastSentAt: now,
      otpRequestCount: 1,
      otpRequestWindowAt: now,
    });

    let profile = null;
    if (profileInput) {
      const nameParts = normalizedName.split(/\s+/);
      const { qualification, about, yearsExperience, rate, subject, otherSubjects, topics, levels, subjectsTaught } = profileInput;
      try {
        profile = await TeacherProfile.create({
          userId: user._id,
          slug: `teacher-${user.id}`,
          name: normalizedName,
          firstName: nameParts[0],
          initials: nameParts.map(part => part[0]).join("").slice(0, 2).toUpperCase(),
          avatarTone: "mint",
          headline: `${subject} teacher`.slice(0, 100),
          qualification,
          subject,
          otherSubjects,
          subjectsTaught,
          topics,
          allTopics: topics,
          levels,
          yearsExperience,
          rate,
          about,
          detail: `${levels[0]} · ${yearsExperience} years experience`.slice(0, 140),
          profileMeta: `${subject} teacher · ${yearsExperience} years · ${levels.join(", ")}`.slice(0, 160),
          whyMatch: `Teaches ${subject} at ${levels.join(", ")}.`.slice(0, 300),
          availability: "No times listed",
          hasFreeSlot: false,
          slots: [],
          modes: ["Online"],
          rating: null,
          reviews: 0,
          score: 0,
          breakdown: { subject: 0, topic: 0, level: 0, availability: 0, rating: 0, ratingLabel: "New teacher" },
          active: false,
        });
      } catch (profileError) {
        await User.deleteOne({ _id: user._id });
        throw profileError;
      }
    }

    try {
      await sendVerificationEmail(normalizedEmail, otp);
    } catch (mailError) {
      console.error("Verification email failed:", mailError.message);
      await User.deleteOne({ _id: user._id });
      if (profile) await TeacherProfile.deleteOne({ _id: profile._id });
      return response.status(502).json({ message: "We could not send the verification email. Please try again later." });
    }

    // No session cookie yet. The user must verify the email first.
    return response.status(201).json({
      requiresVerification: true,
      email: normalizedEmail,
      retryAfter: Math.ceil(OTP_COOLDOWN_MS / 1000),
      message: "We sent a 6-digit verification code to your email address.",
    });
  } catch (error) {
    if (error?.code === 11000) {
      return response.status(409).json({ message: "An account with this email already exists. Sign in instead." });
    }
    console.error("Sign-up failed:", error.message);
    return response.status(500).json({ message: "We couldn't create your account right now. Please try again." });
  }
});

// POST /api/auth/verify-email
router.post("/verify-email", requireDatabase, async (request, response) => {
  try {
    const { otp } = request.body ?? {};
    const email = normalizeEmail(request.body?.email);
    if (!isValidEmailFormat(email)) {
      return response.status(400).json({ message: "Enter a valid email address." });
    }
    if (!isSixDigitCode(otp)) {
      return response.status(400).json({ message: "Enter the 6-digit code from your email." });
    }

    const user = await User.findOne({ email }).select(OTP_FIELDS);
    if (!user) {
      return response.status(400).json({ message: "The code is incorrect or has expired. Request a new code." });
    }
    if (user.emailVerified) {
      return response.status(400).json({ message: "This email is already verified. Sign in instead." });
    }
    if (!user.otpHash || !user.otpExpiresAt) {
      return response.status(400).json({ message: "No active code. Request a new code." });
    }
    if (new Date(user.otpExpiresAt).getTime() < Date.now()) {
      await User.updateOne({ _id: user._id }, { $set: OTP_CLEAR });
      return response.status(400).json({ code: "OTP_EXPIRED", message: "This code has expired. Request a new code." });
    }
    if ((user.otpAttempts || 0) >= OTP_MAX_ATTEMPTS) {
      await User.updateOne({ _id: user._id }, { $set: OTP_CLEAR });
      return response.status(429).json({ code: "OTP_ATTEMPTS", message: "Too many incorrect attempts. Request a new code." });
    }

    const correct = await bcrypt.compare(otp.trim(), user.otpHash);
    if (!correct) {
      const attempts = (user.otpAttempts || 0) + 1;
      const left = OTP_MAX_ATTEMPTS - attempts;
      if (left <= 0) {
        await User.updateOne({ _id: user._id }, { $set: OTP_CLEAR });
        return response.status(429).json({ code: "OTP_ATTEMPTS", message: "Too many incorrect attempts. Request a new code." });
      }
      await User.updateOne({ _id: user._id }, { $set: { otpAttempts: attempts } });
      return response.status(400).json({ message: `The code is incorrect. ${left} ${left === 1 ? "try" : "tries"} left.` });
    }

    // Correct code: verify once and remove the code so it cannot be used again.
    await User.updateOne({ _id: user._id }, { $set: { emailVerified: true, ...OTP_CLEAR } });
    return response.json({ verified: true, message: "Email verified. You can sign in now." });
  } catch (error) {
    console.error("Email verification failed:", error.message);
    return response.status(500).json({ message: "We couldn't verify your email right now. Please try again." });
  }
});

// POST /api/auth/resend-otp
router.post("/resend-otp", requireDatabase, async (request, response) => {
  try {
    const email = normalizeEmail(request.body?.email);
    if (!isValidEmailFormat(email)) {
      return response.status(400).json({ message: "Enter a valid email address." });
    }
    if (!emailConfigured()) {
      return response.status(503).json({ message: "Email verification is not available right now. Contact platform support." });
    }

    const generic = {
      message: "If this email belongs to an unverified account, a new code has been sent.",
      retryAfter: Math.ceil(OTP_COOLDOWN_MS / 1000),
    };
    const user = await User.findOne({ email }).select(OTP_FIELDS);
    if (!user || user.emailVerified) {
      return response.json(generic);
    }

    const elapsed = user.otpLastSentAt ? Date.now() - new Date(user.otpLastSentAt).getTime() : OTP_COOLDOWN_MS;
    if (elapsed < OTP_COOLDOWN_MS) {
      const seconds = Math.ceil((OTP_COOLDOWN_MS - elapsed) / 1000);
      return response.status(429).json({ message: `Please wait ${seconds} seconds before requesting a new code.`, retryAfter: seconds });
    }
    if (requestWindowActive(user.otpRequestWindowAt) && (user.otpRequestCount || 0) >= OTP_MAX_REQUESTS) {
      return response.status(429).json({ message: "Too many code requests. Please try again later.", retryAfter: 3600 });
    }

    try {
      await issueOtp(user);
    } catch (mailError) {
      console.error("Verification email failed:", mailError.message);
      return response.status(502).json({ message: "We could not send the email right now. Please try again later." });
    }
    return response.json(generic);
  } catch (error) {
    console.error("Resend OTP failed:", error.message);
    return response.status(500).json({ message: "We couldn't send a new code right now. Please try again." });
  }
});

// POST /api/auth/login (also /signin)
router.post(["/signin", "/login"], requireDatabase, async (request, response) => {
  try {
    const { password, remember, adminPortal, role } = request.body ?? {};
    const normalizedEmail = normalizeEmail(request.body?.email);
    if (!isValidEmailFormat(normalizedEmail)) {
      return response.status(400).json({ message: "Enter a valid email address." });
    }
    if (role != null && !["student", "teacher"].includes(role)) {
      return response.status(400).json({ message: "Choose Student or Teacher to sign in." });
    }
    const user = await User.findOne({ email: normalizedEmail }).select("+passwordHash");
    const validPassword = user && typeof password === "string" && await bcrypt.compare(password, user.passwordHash);

    if (!validPassword) {
      return response.status(401).json({ message: "Email or password is incorrect." });
    }
    if (user.status === "deactivated") {
      return response.status(403).json({ message: "This account has been deactivated. Contact platform support." });
    }
    // The chosen switch (Student or Teacher) must match the account role.
    if (role && ["student", "teacher"].includes(user.role) && user.role !== role) {
      const accountLabel = user.role === "teacher" ? "Teacher" : "Student";
      return response.status(403).json({ message: `This is a ${accountLabel} account. Choose ${accountLabel} and sign in again.` });
    }
    if (adminPortal === true && user.role !== "admin") {
      return response.status(403).json({ message: "This account does not have administrator access." });
    }
    if (!user.emailVerified) {
      return response.status(403).json({
        code: "EMAIL_NOT_VERIFIED",
        message: "Verify your email before you sign in. Enter the 6-digit code we sent to your email.",
      });
    }

    const shouldRemember = remember !== false;
    response.cookie(sessionCookie, makeToken(user, shouldRemember), cookieOptions(shouldRemember));
    return response.json({ user: publicUser(user) });
  } catch (error) {
    console.error("Sign-in failed:", error.message);
    return response.status(500).json({ message: "We couldn't sign you in right now. Please try again." });
  }
});

// POST /api/auth/forgot-password
router.post("/forgot-password", requireDatabase, async (request, response) => {
  try {
    const email = normalizeEmail(request.body?.email);
    if (!isValidEmailFormat(email)) {
      return response.status(400).json({ message: "Enter a valid email address." });
    }
    if (!emailConfigured()) {
      return response.status(503).json({ message: "Password reset email is not available right now. Contact platform support." });
    }

    // Same reply for every email, so this page cannot be used to find accounts.
    const generic = { message: "If an account exists for this email, a password reset code has been sent." };
    const user = await User.findOne({ email }).select(RESET_FIELDS + " status");
    if (!user || user.status === "deactivated") {
      return response.json(generic);
    }

    const elapsed = user.resetLastSentAt ? Date.now() - new Date(user.resetLastSentAt).getTime() : RESET_COOLDOWN_MS;
    if (elapsed < RESET_COOLDOWN_MS) return response.json(generic);
    if (requestWindowActive(user.resetRequestWindowAt) && (user.resetRequestCount || 0) >= OTP_MAX_REQUESTS) {
      return response.json(generic);
    }

    const now = new Date();
    const otp = makeOtp();
    const active = requestWindowActive(user.resetRequestWindowAt);
    await User.updateOne(
      { _id: user._id },
      {
        $set: {
          resetTokenHash: await bcrypt.hash(otp, 10),
          resetTokenExpiresAt: new Date(now.getTime() + RESET_TTL_MS),
          resetAttempts: 0,
          resetLastSentAt: now,
          resetRequestCount: active ? (user.resetRequestCount || 0) + 1 : 1,
          resetRequestWindowAt: active ? user.resetRequestWindowAt : now,
        },
      },
    );
    try {
      await sendPasswordResetEmail(email, otp);
    } catch (mailError) {
      console.error("Password reset email failed:", mailError.message);
      return response.status(502).json({ message: "We could not send the email right now. Please try again later." });
    }
    return response.json(generic);
  } catch (error) {
    console.error("Forgot password failed:", error.message);
    return response.status(500).json({ message: "We couldn't start the password reset right now. Please try again." });
  }
});

// POST /api/auth/reset-password
router.post("/reset-password", requireDatabase, async (request, response) => {
  try {
    const body = request.body ?? {};
    const email = normalizeEmail(body.email);
    const code = typeof body.otp === "string" ? body.otp : typeof body.token === "string" ? body.token : "";
    const newPassword = body.newPassword;

    if (!isValidEmailFormat(email)) {
      return response.status(400).json({ message: "Enter a valid email address." });
    }
    if (!isSixDigitCode(code)) {
      return response.status(400).json({ message: "Enter the 6-digit reset code from your email." });
    }
    if (typeof newPassword !== "string" || newPassword.length < 8 || newPassword.length > 128) {
      return response.status(400).json({ message: "New password must be between 8 and 128 characters." });
    }

    const user = await User.findOne({ email }).select(RESET_FIELDS);
    const invalidMessage = "The reset code is incorrect or has expired. Request a new one.";
    if (!user || !user.resetTokenHash || !user.resetTokenExpiresAt) {
      return response.status(400).json({ message: invalidMessage });
    }
    if (new Date(user.resetTokenExpiresAt).getTime() < Date.now()) {
      await User.updateOne({ _id: user._id }, { $set: RESET_CLEAR });
      return response.status(400).json({ code: "RESET_EXPIRED", message: "The reset code has expired. Request a new one." });
    }
    if ((user.resetAttempts || 0) >= RESET_MAX_ATTEMPTS) {
      await User.updateOne({ _id: user._id }, { $set: RESET_CLEAR });
      return response.status(429).json({ message: "Too many incorrect attempts. Request a new reset code." });
    }

    const correct = await bcrypt.compare(code.trim(), user.resetTokenHash);
    if (!correct) {
      const attempts = (user.resetAttempts || 0) + 1;
      if (attempts >= RESET_MAX_ATTEMPTS) {
        await User.updateOne({ _id: user._id }, { $set: RESET_CLEAR });
        return response.status(429).json({ message: "Too many incorrect attempts. Request a new reset code." });
      }
      await User.updateOne({ _id: user._id }, { $set: { resetAttempts: attempts } });
      return response.status(400).json({ message: invalidMessage });
    }

    // Correct code: change the password, mark email as proven, remove the code and old OTP.
    const passwordHash = await bcrypt.hash(newPassword, 12);
    await User.updateOne(
      { _id: user._id },
      { $set: { passwordHash, emailVerified: true, ...RESET_CLEAR, ...OTP_CLEAR } },
    );
    return response.json({ message: "Password updated. Sign in with your new password." });
  } catch (error) {
    console.error("Password reset failed:", error.message);
    return response.status(500).json({ message: "We couldn't reset your password right now. Please try again." });
  }
});

router.get("/me", requireDatabase, requireAuth, (request, response) => response.json({ user: publicUser(request.user) }));

router.post("/signout", (_request, response) => {
  response.clearCookie(sessionCookie, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  });
  return response.status(204).end();
});

export default router;
