import mongoose from "mongoose";

const platformSettingSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, default: "default" },
    commissionRate: { type: Number, required: true, default: 10, min: 0, max: 100 },
  },
  { timestamps: true },
);

export default mongoose.model("PlatformSetting", platformSettingSchema);
