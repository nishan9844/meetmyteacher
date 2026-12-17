import mongoose from "mongoose";

const teacherVerificationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, trim: true, lowercase: true, maxlength: 254, default: "" },
    subject: { type: String, required: true, trim: true, maxlength: 80 },
    topics: [{ type: String, trim: true, maxlength: 80 }],
    level: { type: String, required: true, trim: true, maxlength: 60 },
    experience: { type: String, trim: true, maxlength: 80, default: "4 years teaching experience" },
    certificateTitle: { type: String, trim: true, maxlength: 120, default: "Qualification certificate uploaded" },
    certificateSummary: {
      type: String,
      trim: true,
      maxlength: 300,
      default: "Verified academic transcript & teaching credential PDF attached.",
    },
    bio: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "Focused on building conceptual clarity with exam-ready problem solving.",
    },
    status: { type: String, enum: ["pending", "approved", "rejected"], default: "pending" },
    reviewedAt: { type: Date, default: null },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true },
);

export default mongoose.model("TeacherVerification", teacherVerificationSchema);
