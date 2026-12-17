import mongoose from "mongoose";

const transactionSchema = new mongoose.Schema(
  {
    studentName: { type: String, required: true, trim: true, maxlength: 100 },
    teacherName: { type: String, required: true, trim: true, maxlength: 100 },
    amount: { type: Number, required: true, min: 0 },
    commissionAmount: { type: Number, required: true, min: 0 },
    provider: { type: String, required: true, trim: true, maxlength: 60 },
    status: { type: String, enum: ["Paid", "Pending", "Refunded"], default: "Paid" },
  },
  { timestamps: true },
);

export default mongoose.model("Transaction", transactionSchema);
