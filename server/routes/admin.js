import crypto from "node:crypto";
import { Router } from "express";
import bcrypt from "bcryptjs";
import User from "../models/User.js";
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
    const [verificationCount, subjectCount, settingExists, transactionCount, nonAdminUserCount] = await Promise.all([
      TeacherVerification.countDocuments(),
      Subject.countDocuments(),
      PlatformSetting.exists({ key: "default" }),
      Transaction.countDocuments(),
      User.countDocuments({ role: { $ne: "admin" } }),
    ]);

    const tasks = [];

    if (verificationCount === 0) {
      tasks.push(
        TeacherVerification.insertMany([
          {
            name: "Mina Shrestha",
            email: "mina.shrestha@meetmyteacher.local",
            subject: "Physics",
            topics: ["Optics", "Mechanics", "Waves"],
            level: "Grade 11–12",
            experience: "6 years teaching NEB Physics",
            certificateTitle: "Qualification certificate uploaded",
            certificateSummary: "M.Sc. Physics transcript & Higher Secondary Teaching License attached.",
            bio: "Specializes in visual intuition for ray optics, rotational mechanics, and wave superposition.",
            status: "pending",
          },
          {
            name: "Suman Basnet",
            email: "suman.basnet@meetmyteacher.local",
            subject: "Computer Science",
            topics: ["C Programming", "DBMS"],
            level: "Bachelor",
            experience: "5 years undergraduate CS mentoring",
            certificateTitle: "Qualification certificate uploaded",
            certificateSummary: "B.E. Computer Engineering degree certificate & course portfolio attached.",
            bio: "Helps bachelor students master pointers, memory models, SQL normalization, and transactions.",
            status: "pending",
          },
          {
            name: "Kabita Poudel",
            email: "kabita.poudel@meetmyteacher.local",
            subject: "Mathematics",
            topics: ["Calculus", "Vectors"],
            level: "Grade 11–12",
            experience: "7 years Grade 11–12 Mathematics tutoring",
            certificateTitle: "Qualification certificate uploaded",
            certificateSummary: "M.Sc. Mathematics degree certificate & verified teaching record attached.",
            bio: "Guides students step by step through differential calculus, integration, and 3D vectors.",
            status: "pending",
          },
        ]),
      );
    }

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

    if (nonAdminUserCount === 0) {
      const placeholderPassword = await bcrypt.hash(crypto.randomBytes(24).toString("hex"), 10);
      tasks.push(
        User.insertMany([
          {
            name: "Aarav Sharma",
            email: "aarav.sharma@meetmyteacher.local",
            passwordHash: placeholderPassword,
            role: "student",
            status: "active",
          },
          {
            name: "Prakash Thapa",
            email: "prakash.thapa@meetmyteacher.local",
            passwordHash: placeholderPassword,
            role: "teacher",
            status: "active",
          },
          {
            name: "Ramesh Bhandari",
            email: "ramesh.bhandari@meetmyteacher.local",
            passwordHash: placeholderPassword,
            role: "teacher",
            status: "deactivated",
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
    approvedVerifications,
    activeTeachers,
    openSessionRequests,
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ role: "student" }),
    User.countDocuments({ role: "teacher" }),
    User.countDocuments({ role: "admin" }),
    TeacherVerification.countDocuments({ status: "pending" }),
    TeacherVerification.countDocuments({ status: "approved" }),
    User.countDocuments({ role: "teacher", status: { $ne: "deactivated" } }),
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
      verifiedTeachers: activeTeachers + approvedVerifications,
      openSessionRequests,
    },
  };
}

router.get("/overview", requireAuth, requireAdmin, async (_request, response) => {
  try {
    await ensureSeedData();
    const [counts, verifications, users, subjects, setting, transactions] = await Promise.all([
      computeMetrics(),
      TeacherVerification.find().sort({ status: 1, createdAt: 1 }).lean(),
      User.find({ role: { $ne: "admin" } }).select("name email role status createdAt").sort({ createdAt: 1 }).lean(),
      Subject.find().sort({ createdAt: 1 }).lean(),
      PlatformSetting.findOne({ key: "default" }).lean(),
      Transaction.find().sort({ createdAt: 1 }).lean(),
    ]);

    return response.json({
      ...counts,
      verifications,
      users: users.map(u => ({
        id: u._id,
        name: u.name,
        email: u.email,
        role: u.role,
        status: u.status || "active",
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
