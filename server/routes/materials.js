import { Router, raw } from "express";
import { extname } from "node:path";
import { isValidObjectId } from "mongoose";
import { LearningMaterial, QuizAttempt } from "../models/LearningMaterial.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();
const types = {
  ".pdf": "application/pdf",
  ".doc": "application/msword",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".ppt": "application/vnd.ms-powerpoint",
  ".pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
};
router.use(requireAuth);
const clean = (value, max) => typeof value === "string" ? value.trim().slice(0, max) : "";
const teacherOnly = (req, res, next) => {
  if (req.user.role !== "teacher") return res.status(403).json({ message: "A teacher account is required." });
  if (req.user.verificationStatus !== "approved") {
    return res.status(403).json({ message: "Your teacher account is pending administrator approval." });
  }
  return next();
};
const studentOnly = (req, res, next) => req.user.role === "student"
  ? next() : res.status(403).json({ message: "A student account is required." });

router.get("/", async (req, res) => {
  const filter = req.user.role === "teacher" ? { teacher: req.user.id } : {};
  if (!["teacher", "student"].includes(req.user.role)) return res.status(403).json({ message: "Account type cannot access materials." });
  const materials = await LearningMaterial.find(filter).sort({ createdAt: -1 }).lean();
  return res.json({ materials });
});

router.post("/documents", teacherOnly, raw({ type: "application/octet-stream", limit: "10mb" }), async (req, res) => {
  const fileName = clean(req.query.fileName, 200).replace(/[\\/]/g, "_");
  const contentType = types[extname(fileName).toLowerCase()];
  const title = clean(req.query.title, 160) || fileName;
  if (!contentType || !Buffer.isBuffer(req.body) || !req.body.length || !title) {
    return res.status(400).json({ message: "Choose a supported file up to 10 MB." });
  }
  const material = await LearningMaterial.create({
    teacher: req.user.id, teacherName: req.user.name, kind: "doc", title,
    topic: clean(req.query.topic, 100) || "General", fileName, contentType, file: req.body,
  });
  return res.status(201).json({ material: { _id: material.id, title, kind: "doc" } });
});

router.post("/quizzes", teacherOnly, async (req, res) => {
  const title = clean(req.body?.title, 160);
  const question = clean(req.body?.question, 1000);
  const answer = clean(req.body?.answer, 500);
  if (!title || !question || !answer) return res.status(400).json({ message: "Enter a title, question and answer." });
  const material = await LearningMaterial.create({
    teacher: req.user.id, teacherName: req.user.name, kind: "quiz", title,
    topic: clean(req.body?.topic, 100) || "General", question, answer,
  });
  return res.status(201).json({ material: { _id: material.id, title, kind: "quiz" } });
});

router.get("/:id/file", async (req, res) => {
  if (!isValidObjectId(req.params.id)) return res.status(404).end();
  const material = await LearningMaterial.findOne({ _id: req.params.id, kind: "doc" }).select("+file");
  if (!material || !["student", "teacher"].includes(req.user.role) ||
      (req.user.role === "teacher" && String(material.teacher) !== req.user.id)) return res.status(404).end();
  res.type(material.contentType).attachment(material.fileName).send(material.file);
});

router.post("/:id/attempt", studentOnly, async (req, res) => {
  if (!isValidObjectId(req.params.id)) return res.status(404).json({ message: "Quiz not found." });
  const quiz = await LearningMaterial.findOne({ _id: req.params.id, kind: "quiz" }).select("+answer");
  if (!quiz) return res.status(404).json({ message: "Quiz not found." });
  const answer = clean(req.body?.answer, 500);
  if (!answer) return res.status(400).json({ message: "Enter your answer." });
  const correct = answer.toLowerCase() === quiz.answer.trim().toLowerCase();
  await QuizAttempt.create({ material: quiz.id, student: req.user.id, correct });
  return res.json({ correct });
});

router.delete("/:id", teacherOnly, async (req, res) => {
  if (!isValidObjectId(req.params.id)) return res.status(404).end();
  const removed = await LearningMaterial.findOneAndDelete({ _id: req.params.id, teacher: req.user.id });
  if (!removed) return res.status(404).json({ message: "Material not found." });
  return res.status(204).end();
});

export default router;
