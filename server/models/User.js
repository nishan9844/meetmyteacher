import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, trim: true, lowercase: true, unique: true, maxlength: 254 },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ["student", "teacher", "admin"], default: "student" },
    status: { type: String, enum: ["active", "deactivated"], default: "active" },
    phone: { type: String, trim: true, maxlength: 30, default: "" },
    verificationStatus: { type: String, enum: ["pending", "approved", "rejected"], default: "pending" },
    verificationReviewedAt: { type: Date, default: null },
    verificationReviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    teacherProfileDraft: { type: mongoose.Schema.Types.Mixed, default: null, select: false },
  },
  { timestamps: true },
);

export default mongoose.model("User", userSchema);
