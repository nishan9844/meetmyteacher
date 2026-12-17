import mongoose from "mongoose";

const sessionRequestSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    teacherSlug: { type: String, required: true, maxlength: 80 },
    teacherName: { type: String, required: true, maxlength: 100 },
    subject: { type: String, required: true, maxlength: 80 },
    topic: { type: String, required: true, maxlength: 100 },
    level: { type: String, required: true, maxlength: 40 },
    mode: { type: String, enum: ["Online", "Physical"], required: true },
    slot: { type: String, required: true, maxlength: 100 },
    note: { type: String, trim: true, maxlength: 500, default: "" },
    status: { type: String, enum: ["pending", "accepted", "declined", "cancelled"], default: "pending" },
  },
  { timestamps: true },
);

export default mongoose.model("SessionRequest", sessionRequestSchema);
