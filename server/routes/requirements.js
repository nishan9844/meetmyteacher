import { Router } from "express";
import mongoose from "mongoose";
import Subject from "../models/Subject.js";
import LearningRequirement, { DAYS } from "../models/LearningRequirement.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

const router = Router();

function shapeRequirement(item) {
  return {
    id: item._id,
    level: item.level,
    subjectId: item.subject,
    subjectName: item.subjectName,
    topicId: item.topic,
    topicName: item.topicName,
    goal: item.goal,
    mode: item.mode,
    days: item.days,
    startTime: item.startTime,
    endTime: item.endTime,
    createdAt: item.createdAt,
  };
}

// A student submits a learning requirement. It is saved with subject and topic IDs.
router.post("/", requireAuth, requireRole("student"), async (request, response) => {
  const body = request.body ?? {};
  const level = typeof body.level === "string" ? body.level.trim() : "";
  const goal = typeof body.goal === "string" ? body.goal.trim() : "";
  const mode = body.mode === "Physical" ? "Physical" : "Online";
  const startTime = typeof body.startTime === "string" ? body.startTime : "";
  const endTime = typeof body.endTime === "string" ? body.endTime : "";
  const days = Array.isArray(body.days) ? [...new Set(body.days)] : [];

  if (!level || level.length > 40) {
    return response.status(400).json({ message: "Choose your education level." });
  }
  if (goal.length > 1000) {
    return response.status(400).json({ message: "Keep your learning goal under 1000 characters." });
  }
  if (!days.length || days.some(day => !DAYS.includes(day))) {
    return response.status(400).json({ message: "Choose at least one day you are free." });
  }
  if (!/^\d{2}:\d{2}$/.test(startTime) || !/^\d{2}:\d{2}$/.test(endTime) || startTime >= endTime) {
    return response.status(400).json({ message: "Choose a valid start time and end time." });
  }
  if (!mongoose.isValidObjectId(body.subjectId) || !mongoose.isValidObjectId(body.topicId)) {
    return response.status(400).json({ message: "Choose a subject and a topic." });
  }

  try {
    const subject = await Subject.findOne({ _id: body.subjectId, active: true }).lean();
    if (!subject) {
      return response.status(400).json({ message: "Choose a valid subject." });
    }
    const topic = subject.topics.find(item => String(item._id) === String(body.topicId));
    if (!topic) {
      return response.status(400).json({ message: `Choose a topic that belongs to ${subject.name}.` });
    }

    const requirement = await LearningRequirement.create({
      student: request.user._id,
      level,
      subject: subject._id,
      subjectName: subject.name,
      topic: topic._id,
      topicName: topic.name,
      goal,
      mode,
      days,
      startTime,
      endTime,
    });
    return response.status(201).json({ requirement: shapeRequirement(requirement) });
  } catch (error) {
    console.error("Save requirement failed:", error.message);
    return response.status(400).json({ message: "Could not save your requirement. Please try again." });
  }
});

// The student's most recent requirement, used to show saved matches later.
router.get("/latest", requireAuth, requireRole("student"), async (request, response) => {
  try {
    const requirement = await LearningRequirement.findOne({ student: request.user._id }).sort({ createdAt: -1 }).lean();
    return response.json({ requirement: requirement ? shapeRequirement(requirement) : null });
  } catch (error) {
    console.error("Load requirement failed:", error.message);
    return response.status(500).json({ message: "Could not load your requirement." });
  }
});

export default router;
