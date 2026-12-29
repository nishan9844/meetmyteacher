import mongoose from "mongoose";

const materialSchema = new mongoose.Schema({
  teacher: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  teacherName: { type: String, required: true, maxlength: 100 },
  kind: { type: String, enum: ["doc", "quiz"], required: true },
  title: { type: String, required: true, trim: true, maxlength: 160 },
  topic: { type: String, trim: true, maxlength: 100, default: "General" },
  fileName: { type: String, maxlength: 200 },
  contentType: { type: String },
  file: { type: Buffer, select: false },
  question: { type: String, maxlength: 1000 },
  answer: { type: String, maxlength: 500, select: false },
}, { timestamps: true });

export const LearningMaterial = mongoose.model("LearningMaterial", materialSchema);

const attemptSchema = new mongoose.Schema({
  material: { type: mongoose.Schema.Types.ObjectId, ref: "LearningMaterial", required: true },
  student: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  correct: { type: Boolean, required: true },
}, { timestamps: true });

export const QuizAttempt = mongoose.model("QuizAttempt", attemptSchema);
