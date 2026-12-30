import mongoose from "mongoose";

const resourceSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 160 },
  kind: { type: String, enum: ["doc", "quiz"], default: "doc" },
}, { _id: false });

// One entry for each subject the teacher selected: the subject ID, the topic IDs and the levels taught.
const subjectsTaughtSchema = new mongoose.Schema({
  subject: { type: mongoose.Schema.Types.ObjectId, ref: "Subject", required: true },
  topics: [{ type: mongoose.Schema.Types.ObjectId, required: true }],
  levels: [{ type: String, trim: true, maxlength: 40 }],
}, { _id: false });

const breakdownSchema = new mongoose.Schema({
  subject: { type: Number, min: 0, max: 30, default: 30 },
  topic: { type: Number, min: 0, max: 30, default: 25 },
  level: { type: Number, min: 0, max: 20, default: 18 },
  availability: { type: Number, min: 0, max: 10, default: 8 },
  rating: { type: Number, min: 0, max: 10, default: 8 },
  ratingLabel: { type: String, default: "Rating 8/10" },
}, { _id: false });

const teacherProfileSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", unique: true, sparse: true },
  headline: { type: String, trim: true, maxlength: 100, default: "" },
  qualification: { type: String, trim: true, maxlength: 160, default: "" },
  otherSubjects: [{ type: String, trim: true, maxlength: 80 }],
  subjectsTaught: { type: [subjectsTaughtSchema], default: [] },
  slug: { type: String, required: true, unique: true, trim: true, lowercase: true, maxlength: 80 },
  name: { type: String, required: true, trim: true, maxlength: 100 },
  firstName: { type: String, required: true, trim: true, maxlength: 60 },
  initials: { type: String, required: true, trim: true, maxlength: 4 },
  avatarTone: { type: String, default: "mint", maxlength: 30 },
  subject: { type: String, required: true, trim: true, maxlength: 80, index: true },
  detail: { type: String, required: true, maxlength: 140 },
  profileMeta: { type: String, required: true, maxlength: 160 },
  topics: [{ type: String, trim: true, maxlength: 80 }],
  allTopics: [{ type: String, trim: true, maxlength: 80 }],
  levels: [{ type: String, trim: true, maxlength: 40 }],
  yearsExperience: { type: Number, min: 0, max: 60, default: 0 },
  rate: { type: Number, required: true, min: 0, max: 100000 },
  rating: { type: Number, min: 0, max: 5, default: null },
  reviews: { type: Number, min: 0, default: 0 },
  score: { type: Number, min: 0, max: 100, default: 80 },
  availabilityDays: [{ type: String, enum: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] }],
  availability: { type: String, default: "Flexible" },
  modes: [{ type: String, enum: ["Online", "Physical"] }],
  hasFreeSlot: { type: Boolean, default: true },
  whyMatch: { type: String, maxlength: 300, default: "" },
  breakdown: { type: breakdownSchema, default: () => ({}) },
  about: { type: String, trim: true, maxlength: 1200, default: "" },
  slots: [{ type: String, trim: true, maxlength: 100 }],
  resources: [resourceSchema],
  active: { type: Boolean, default: true, index: true },
  seedProfile: { type: Boolean, default: false },
}, { timestamps: true });

export default mongoose.model("TeacherProfile", teacherProfileSchema);
