import { Router } from "express";
import mongoose from "mongoose";
import User from "../models/User.js";
import TeacherProfile from "../models/TeacherProfile.js";
import SessionRequest from "../models/SessionRequest.js";
import TeacherVerification from "../models/TeacherVerification.js";
import Subject from "../models/Subject.js";
import PlatformSetting from "../models/PlatformSetting.js";
import Transaction from "../models/Transaction.js";
import { requireAdmin, requireAuth } from "../middleware/auth.js";

const router = Router();
let seedPromise = null;

async function ensureSeedData() {
  if (seedPromise) return seedPromise;

  seedPromise = (async () => {
    const [subjectCount, settingExists, transactionCount] = await Promise.all([
      Subject.countDocuments(),
      PlatformSetting.exists({ key: "default" }),
      Transaction.countDocuments(),
    ]);

    const tasks = [];

    if (subjectCount === 0) {
      tasks.push(
        Subject.insertMany([
          {
            name: "Mathematics",
            topics: [
              { name: "Trigonometry", highlighted: true },
              { name: "Algebra", highlighted: false },
              { name: "Coordinate geometry", highlighted: false },
            ],
          },
          {
            name: "Science",
            topics: [
              { name: "Optics", highlighted: false },
              { name: "Mechanics", highlighted: false },
              { name: "Chemical equations", highlighted: false },
            ],
          },
          {
            name: "Computer Science",
            topics: [
              { name: "C Programming", highlighted: false },
              { name: "DBMS", highlighted: false },
            ],
          },
        ]),
      );
    }

    if (!settingExists) {
      tasks.push(PlatformSetting.create({ key: "default", commissionRate: 10 }));
    }

    if (transactionCount === 0) {
      tasks.push(
        Transaction.insertMany([
          {
            studentName: "Aarav Sharma",
            teacherName: "Prakash Thapa",
            amount: 700,
            commissionAmount: 70,
            provider: "eSewa (test)",
            status: "Paid",
          },
          {
            studentName: "Nisha Adhikari",
            teacherName: "Sita Rai",
            amount: 900,
            commissionAmount: 90,
            provider: "Khalti (test)",
            status: "Paid",
          },
        ]),
      );
    }

    await Promise.all(tasks);
  })().finally(() => {
    seedPromise = null;
  });

  return seedPromise;
}

async function computeMetrics() {
  const [
    totalUsers,
    students,
    teachers,
    admins,
    awaitingVerification,
    verifiedTeachers,
    openSessionRequests,
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ role: "student" }),
    User.countDocuments({ role: "teacher" }),
    User.countDocuments({ role: "admin" }),
    User.countDocuments({ role: "teacher", verificationStatus: "pending" }),
    User.countDocuments({ role: "teacher", verificationStatus: "approved", status: { $ne: "deactivated" } }),
    SessionRequest.countDocuments({ status: "pending" }),
  ]);

  return {
    totalUsers,
    students,
    teachers,
    admins,
    metrics: {
      awaitingVerification,
      registeredStudents: students,
      verifiedTeachers,
      openSessionRequests,
    },
  };
}

function shapeTeacherAccount(user, profile) {
  const levels = profile?.levels || [];
  const years = profile?.yearsExperience;
  return {
    _id: user._id,
    id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone || "",
    status: user.verificationStatus || "pending",
    userStatus: user.status || "active",
    subject: profile?.subject || "Not set",
    topics: profile?.topics || [],
    level: levels.length ? levels.join(", ") : "Not set",
    qualification: profile?.qualification || "",
    yearsExperience: Number.isFinite(years) ? years : null,
    experience: Number.isFinite(years) ? `${years} year${years === 1 ? "" : "s"} teaching experience` : "Not set",
    rate: profile?.rate ?? null,
    bio: profile?.about || "",
    about: profile?.about || "",
    certificateTitle: profile?.qualification ? `Qualification: ${profile.qualification}` : "Teacher account application",
    certificateSummary: "Registered teacher account. Review the profile details submitted at registration.",
    createdAt: user.createdAt,
    reviewedAt: user.verificationReviewedAt || null,
  };
}

router.get("/overview", requireAuth, requireAdmin, async (_request, response) => {
  try {
    await ensureSeedData();
    const [counts, teacherUsers, users, subjects, setting, transactions] = await Promise.all([
      computeMetrics(),
      User.find({ role: "teacher" }).select("name email phone role status verificationStatus verificationReviewedAt createdAt").sort({ createdAt: 1 }).lean(),
      User.find({ role: { $ne: "admin" } }).select("name email role status verificationStatus createdAt").sort({ createdAt: 1 }).lean(),
      Subject.find().sort({ createdAt: 1 }).lean(),
      PlatformSetting.findOne({ key: "default" }).lean(),
      Transaction.find().sort({ createdAt: 1 }).lean(),
    ]);
    const teacherProfiles = await TeacherProfile.find({ userId: { $in: teacherUsers.map(u => u._id) } }).lean();
    const profileByUser = new Map(teacherProfiles.map(profile => [String(profile.userId), profile]));

    return response.json({
      ...counts,
      teacherAccounts: teacherUsers.map(u => shapeTeacherAccount(u, profileByUser.get(String(u._id)))),
      users: users.map(u => ({
        id: u._id,
        name: u.name,
        email: u.email,
        role: u.role,
        status: u.status || "active",
        verificationStatus: u.verificationStatus || "pending",
        createdAt: u.createdAt,
      })),
      subjects,
      commissionRate: setting?.commissionRate ?? 10,
      transactions,
    });
  } catch (error) {
    console.error("Failed to load admin overview:", error.message);
    return response.status(500).json({ message: "Could not load the admin console." });
  }
});

router.patch("/teachers/:id/verification", requireAuth, requireAdmin, async (request, response) => {
  const { status } = request.body ?? {};
  if (!["approved", "rejected"].includes(status)) {
    return response.status(400).json({ message: "Choose approved or rejected." });
  }
  if (!mongoose.isValidObjectId(request.params.id)) {
    return response.status(404).json({ message: "Teacher account not found." });
  }

  try {
    const teacher = await User.findOneAndUpdate(
      { _id: request.params.id, role: "teacher" },
      { $set: { verificationStatus: status, verificationReviewedAt: new Date(), verificationReviewedBy: request.user._id } },
      { returnDocument: "after", runValidators: true },
    );
    if (!teacher) {
      return response.status(404).json({ message: "Teacher account not found." });
    }

    const profile = await TeacherProfile.findOneAndUpdate(
      { userId: teacher._id },
      { $set: { active: status === "approved" } },
      { returnDocument: "after" },
    ).lean();

    const counts = await computeMetrics();
    return response.json({ teacher: shapeTeacherAccount(teacher, profile), metrics: counts.metrics });
  } catch (error) {
    console.error("Teacher verification update failed:", error.message);
    return response.status(400).json({ message: "Could not update teacher verification status." });
  }
});

router.patch("/verifications/:id", requireAuth, requireAdmin, async (request, response) => {
  const { status } = request.body ?? {};
  if (!["approved", "rejected"].includes(status)) {
    return response.status(400).json({ message: "Choose approved or rejected." });
  }

  try {
    const verification = await TeacherVerification.findByIdAndUpdate(
      request.params.id,
      { status, reviewedAt: new Date(), reviewedBy: request.user._id },
      { returnDocument: "after", runValidators: true },
    ).lean();

    if (!verification) {
      return response.status(404).json({ message: "Teacher verification record not found." });
    }

    const counts = await computeMetrics();
    return response.json({ verification, metrics: counts.metrics });
  } catch (error) {
    console.error("Verification update failed:", error.message);
    return response.status(400).json({ message: "Could not update verification status." });
  }
});

router.patch("/users/:id/status", requireAuth, requireAdmin, async (request, response) => {
  const { status } = request.body ?? {};
  if (!["active", "deactivated"].includes(status)) {
    return response.status(400).json({ message: "Status must be active or deactivated." });
  }

  try {
    const target = await User.findById(request.params.id);
    if (!target) {
      return response.status(404).json({ message: "User not found." });
    }
    if (target.role === "admin" || target.id === request.user.id) {
      return response.status(400).json({ message: "Administrator accounts cannot be deactivated here." });
    }

    target.status = status;
    await target.save();

    const counts = await computeMetrics();
    return response.json({
      user: {
        id: target._id,
        name: target.name,
        email: target.email,
        role: target.role,
        status: target.status,
      },
      metrics: counts.metrics,
    });
  } catch (error) {
    console.error("User status update failed:", error.message);
    return response.status(400).json({ message: "Could not update user status." });
  }
});

router.post("/subjects", requireAuth, requireAdmin, async (request, response) => {
  const rawName = typeof request.body?.name === "string" ? request.body.name.trim() : "";
  if (!rawName || rawName.length > 80) {
    return response.status(400).json({ message: "Enter a subject name of 1 to 80 characters." });
  }

  try {
    const existing = await Subject.findOne({ name: new RegExp(`^${rawName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") });
    if (existing) {
      return response.status(409).json({ message: `${existing.name} already exists.` });
    }

    const rawTopic = typeof request.body?.topic === "string" ? request.body.topic.trim() : "";
    const subject = await Subject.create({
      name: rawName,
      topics: rawTopic ? [{ name: rawTopic.slice(0, 80), highlighted: false }] : [],
    });

    return response.status(201).json({ subject });
  } catch (error) {
    console.error("Add subject failed:", error.message);
    return response.status(500).json({ message: "Could not add subject." });
  }
});

router.post("/subjects/:id/topics", requireAuth, requireAdmin, async (request, response) => {
  const rawTopic = typeof request.body?.name === "string" ? request.body.name.trim() : "";
  if (!rawTopic || rawTopic.length > 80) {
    return response.status(400).json({ message: "Enter a topic name of 1 to 80 characters." });
  }

  try {
    const subject = await Subject.findById(request.params.id);
    if (!subject) {
      return response.status(404).json({ message: "Subject not found." });
    }
    if (subject.topics.some(t => t.name.toLowerCase() === rawTopic.toLowerCase())) {
      return response.status(409).json({ message: "Topic already exists under this subject." });
    }

    subject.topics.push({ name: rawTopic, highlighted: false });
    await subject.save();
    return response.status(201).json({ subject });
  } catch (error) {
    console.error("Add topic failed:", error.message);
    return response.status(400).json({ message: "Could not add topic." });
  }
});

router.patch("/subjects/:id/topics/:topicId", requireAuth, requireAdmin, async (request, response) => {
  try {
    const subject = await Subject.findById(request.params.id);
    if (!subject) return response.status(404).json({ message: "Subject not found." });
    const topic = subject.topics.id(request.params.topicId);
    if (!topic) return response.status(404).json({ message: "Topic not found." });
    topic.highlighted = !topic.highlighted;
    await subject.save();
    return response.json({ subject });
  } catch (error) {
    console.error("Toggle topic failed:", error.message);
    return response.status(400).json({ message: "Could not update topic." });
  }
});

router.delete("/subjects/:id/topics/:topicId", requireAuth, requireAdmin, async (request, response) => {
  try {
    const subject = await Subject.findById(request.params.id);
    if (!subject) return response.status(404).json({ message: "Subject not found." });
    const topic = subject.topics.id(request.params.topicId);
    if (!topic) return response.status(404).json({ message: "Topic not found." });
    topic.deleteOne();
    await subject.save();
    return response.json({ subject });
  } catch (error) {
    console.error("Delete topic failed:", error.message);
    return response.status(400).json({ message: "Could not delete topic." });
  }
});

router.patch("/settings/commission", requireAuth, requireAdmin, async (request, response) => {
  const rate = Number(request.body?.commissionRate);
  if (!Number.isFinite(rate) || rate < 0 || rate > 100) {
    return response.status(400).json({ message: "Commission rate must be between 0 and 100." });
  }

  try {
    const setting = await PlatformSetting.findOneAndUpdate(
      { key: "default" },
      { commissionRate: Math.round(rate * 100) / 100 },
      { upsert: true, returnDocument: "after", runValidators: true },
    ).lean();

    return response.json({ commissionRate: setting.commissionRate });
  } catch (error) {
    console.error("Update commission failed:", error.message);
    return response.status(500).json({ message: "Could not save commission rate." });
  }
});

export default router;
