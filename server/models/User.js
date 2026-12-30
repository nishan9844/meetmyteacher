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

    // Email verification. New accounts are always created with emailVerified: false.
    // The default is true so accounts created before this feature stay usable.
    emailVerified: { type: Boolean, default: true },
    otpHash: { type: String, default: null, select: false },
    otpExpiresAt: { type: Date, default: null, select: false },
    otpAttempts: { type: Number, default: 0, select: false },
    otpLastSentAt: { type: Date, default: null, select: false },
    otpRequestCount: { type: Number, default: 0, select: false },
    otpRequestWindowAt: { type: Date, default: null, select: false },

    // Password reset code (also stored hashed, never as plain text).
    resetTokenHash: { type: String, default: null, select: false },
    resetTokenExpiresAt: { type: Date, default: null, select: false },
    resetAttempts: { type: Number, default: 0, select: false },
    resetLastSentAt: { type: Date, default: null, select: false },
    resetRequestCount: { type: Number, default: 0, select: false },
    resetRequestWindowAt: { type: Date, default: null, select: false },
  },
  { timestamps: true },
);

export default mongoose.model("User", userSchema);
