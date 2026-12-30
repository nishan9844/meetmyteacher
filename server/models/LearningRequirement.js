import mongoose from "mongoose";

export const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const learningRequirementSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    level: { type: String, required: true, trim: true, maxlength: 40 },
    subject: { type: mongoose.Schema.Types.ObjectId, ref: "Subject", required: true },
    subjectName: { type: String, required: true, trim: true, maxlength: 80 },
    topic: { type: mongoose.Schema.Types.ObjectId, required: true },
    topicName: { type: String, required: true, trim: true, maxlength: 80 },
    goal: { type: String, trim: true, maxlength: 1000, default: "" },
    mode: { type: String, enum: ["Online", "Physical"], default: "Online" },
    days: [{ type: String, enum: DAYS }],
    startTime: { type: String, default: "16:00", match: /^\d{2}:\d{2}$/ },
    endTime: { type: String, default: "19:00", match: /^\d{2}:\d{2}$/ },
  },
  { timestamps: true },
);

export default mongoose.model("LearningRequirement", learningRequirementSchema);
