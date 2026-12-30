import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import TeacherProfile from "../models/TeacherProfile.js";
import { requireAuth } from "../middleware/auth.js";
import { requireDatabase } from "../middleware/database.js";
import { readSubjectsTaught } from "../utils/teacherSelection.js";

const router = Router();
const sessionCookie = "meetmyteacher_session";
const sessionDuration = 7 * 24 * 60 * 60 * 1000;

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

router.post("/signup", requireDatabase, async (request, response) => {
  try {
    const body = request.body ?? {};
    const { name, email, password, role } = body;
    const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
    const normalizedName = typeof name === "string" ? name.trim() : "";

    if (!normalizedName || normalizedName.length > 100) {
      return response.status(400).json({ message: "Enter a name of 1 to 100 characters." });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) || normalizedEmail.length > 254) {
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

    if (await User.exists({ email: normalizedEmail })) {
      return response.status(409).json({ message: "An account with this email already exists. Sign in instead." });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({
      name: normalizedName,
      email: normalizedEmail,
      passwordHash,
      role,
      phone: profileInput?.phone || "",
      verificationStatus: role === "teacher" ? "pending" : "approved",
    });

    if (profileInput) {
      const nameParts = normalizedName.split(/\s+/);
      const { qualification, about, yearsExperience, rate, subject, otherSubjects, topics, levels, subjectsTaught } = profileInput;
      try {
        await TeacherProfile.create({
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

    response.cookie(sessionCookie, makeToken(user), cookieOptions());
    return response.status(201).json({ user: publicUser(user) });
  } catch (error) {
    if (error?.code === 11000) {
      return response.status(409).json({ message: "An account with this email already exists. Sign in instead." });
    }
    console.error("Sign-up failed:", error.message);
    return response.status(500).json({ message: "We couldn't create your account right now. Please try again." });
  }
});

router.post("/signin", requireDatabase, async (request, response) => {
  try {
    const { email, password, remember, adminPortal, role } = request.body ?? {};
    const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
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

    const shouldRemember = remember !== false;
    response.cookie(sessionCookie, makeToken(user, shouldRemember), cookieOptions(shouldRemember));
    return response.json({ user: publicUser(user) });
  } catch (error) {
    console.error("Sign-in failed:", error.message);
    return response.status(500).json({ message: "We couldn't sign you in right now. Please try again." });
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
