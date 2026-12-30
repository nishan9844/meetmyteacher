import jwt from "jsonwebtoken";
import User from "../models/User.js";

const sessionCookie = "meetmyteacher_session";

export async function requireAuth(request, response, next) {
  const token = request.cookies?.[sessionCookie];
  if (!token || !process.env.JWT_SECRET) {
    return response.status(401).json({ message: "Please sign in to continue." });
  }

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return response.status(401).json({ message: "Your session has expired. Please sign in again." });
  }

  const user = await User.findById(payload.sub);
  if (!user) return response.status(401).json({ message: "Please sign in to continue." });
  if (user.status === "deactivated") {
    return response.status(403).json({ message: "This account has been deactivated." });
  }
  if (!user.emailVerified) {
    return response.status(403).json({ code: "EMAIL_NOT_VERIFIED", message: "Verify your email before you continue." });
  }
  request.user = user;
  return next();
}

export function requireAdmin(request, response, next) {
  if (request.user?.role !== "admin") {
    return response.status(403).json({ message: "Administrator access is required." });
  }
  return next();
}

export function requireRole(...roles) {
  return (request, response, next) => {
    if (!roles.includes(request.user?.role)) {
      return response.status(403).json({ message: "You do not have permission to access this resource." });
    }
    return next();
  };
}

export function requireApprovedTeacher(request, response, next) {
  if (request.user?.role !== "teacher") {
    return response.status(403).json({ message: "A teacher account is required." });
  }
  if (request.user.verificationStatus !== "approved") {
    return response.status(403).json({ message: "Your teacher account is pending administrator approval." });
  }
  return next();
}
