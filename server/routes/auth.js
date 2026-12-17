import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { requireAuth } from "../middleware/auth.js";
import { requireDatabase } from "../middleware/database.js";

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
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}

router.post("/signup", requireDatabase, async (request, response) => {
  try {
    const { name, email, password, role } = request.body ?? {};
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

    if (await User.exists({ email: normalizedEmail })) {
      return response.status(409).json({ message: "An account with this email already exists. Sign in instead." });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({ name: normalizedName, email: normalizedEmail, passwordHash, role });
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
    const { email, password, remember, adminPortal } = request.body ?? {};
    const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
    const user = await User.findOne({ email: normalizedEmail }).select("+passwordHash");
    const validPassword = user && typeof password === "string" && await bcrypt.compare(password, user.passwordHash);

    if (!validPassword) {
      return response.status(401).json({ message: "Email or password is incorrect." });
    }
    if (user.status === "deactivated") {
      return response.status(403).json({ message: "This account has been deactivated. Contact platform support." });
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
