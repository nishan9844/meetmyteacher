import { Router } from "express";
import SessionRequest from "../models/SessionRequest.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

router.get("/inbox", requireAuth, async (request, response) => {
  if (request.user.role !== "teacher") {
    return response.status(403).json({ message: "Only teacher accounts can view session requests." });
  }
  if (request.user.verificationStatus !== "approved") {
    return response.status(403).json({ message: "Your teacher account is pending administrator approval." });
  }
  const requests = await SessionRequest.find({ $expr: { $eq: [{ $toLower: "$teacherName" }, request.user.name.trim().toLowerCase()] } })
    .populate("student", "name")
    .sort({ createdAt: -1 })
    .lean();
  return response.json({ requests });
});

router.patch("/:requestId", requireAuth, async (request, response) => {
  if (request.user.role === "student") {
    const { status, slot } = request.body ?? {};
    const changes = {};
    if (status === "cancelled") changes.status = "cancelled";
    if (typeof slot === "string" && slot.trim()) changes.slot = slot.trim().slice(0, 100);
    if (!Object.keys(changes).length) return response.status(400).json({ message: "Choose a new session time or cancel this request." });
    const updated = await SessionRequest.findOneAndUpdate(
      { _id: request.params.requestId, student: request.user._id, status: { $in: ["pending", "accepted"] } },
      changes,
      { returnDocument: "after", runValidators: true },
    );
    if (!updated) return response.status(404).json({ message: "This active session could not be found." });
    return response.json({ request: { id: updated.id, status: updated.status, slot: updated.slot } });
  }
  if (request.user.role !== "teacher") {
    return response.status(403).json({ message: "Only teacher accounts can update session requests." });
  }
  if (request.user.verificationStatus !== "approved") {
    return response.status(403).json({ message: "Your teacher account is pending administrator approval." });
  }
  const { status } = request.body ?? {};
  if (!["accepted", "declined"].includes(status)) {
    return response.status(400).json({ message: "Choose whether to accept or decline the request." });
  }
  const updated = await SessionRequest.findOneAndUpdate(
    { _id: request.params.requestId, $expr: { $eq: [{ $toLower: "$teacherName" }, request.user.name.trim().toLowerCase()] }, status: "pending" },
    { status },
    { returnDocument: "after", runValidators: true },
  );
  if (!updated) return response.status(404).json({ message: "This pending request could not be found." });
  return response.json({ request: { id: updated.id, status: updated.status } });
});

router.post("/", requireAuth, async (request, response) => {
  if (request.user.role !== "student") {
    return response.status(403).json({ message: "Only student accounts can request a session." });
  }

  const { teacherSlug, teacherName, subject, topic, level, mode, slot, note = "" } = request.body ?? {};
  const requiredText = [teacherSlug, teacherName, subject, topic, level, slot];
  if (requiredText.some(value => typeof value !== "string" || !value.trim()) || !["Online", "Physical"].includes(mode)) {
    return response.status(400).json({ message: "Choose a teacher, subject, topic, level, time, and session mode." });
  }
  if (typeof note !== "string" || note.length > 500) {
    return response.status(400).json({ message: "Your note must be 500 characters or fewer." });
  }

  try {
    const sessionRequest = await SessionRequest.create({
      student: request.user._id,
      teacherSlug: teacherSlug.trim().slice(0, 80),
      teacherName: teacherName.trim().slice(0, 100),
      subject: subject.trim().slice(0, 80),
      topic: topic.trim().slice(0, 100),
      level: level.trim().slice(0, 40),
      mode,
      slot: slot.trim().slice(0, 100),
      note: note.trim(),
    });
    return response.status(201).json({ request: { id: sessionRequest.id, status: sessionRequest.status } });
  } catch (error) {
    console.error("Session request failed:", error.message);
    return response.status(500).json({ message: "We couldn't send your session request. Please try again." });
  }
});

router.get("/", requireAuth, async (request, response) => {
  const requests = await SessionRequest.find({ student: request.user._id }).sort({ createdAt: -1 }).lean();
  return response.json({ requests });
});

export default router;
