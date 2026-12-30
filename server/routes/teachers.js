import { Router } from "express";
import TeacherProfile from "../models/TeacherProfile.js";
import User from "../models/User.js";
import { LearningMaterial } from "../models/LearningMaterial.js";
import { teacherProfileSeeds } from "../data/teacherProfiles.js";
import { requireAuth } from "../middleware/auth.js";
import { readSubjectsTaught } from "../utils/teacherSelection.js";

const router = Router();
let seedPromise;

function teacherAccount(request, response, next) {
  if (request.user.role !== "teacher") {
    return response.status(403).json({ message: "A teacher account is required." });
  }
  return next();
}

const emptyProfile = {
  headline: "", subjects: "", topics: "", levels: "", experience: "",
  qualification: "", about: "", rate: "", slots: "",
};

function profileForm(body = {}) {
  return Object.fromEntries(Object.keys(emptyProfile).map(key => [
    key, typeof body?.[key] === "string" ? body[key].trim() : "",
  ]));
}

function splitList(value) {
  return [...new Set(value.split(",").map(item => item.trim()).filter(Boolean))];
}

router.get("/me", requireAuth, teacherAccount, async (request, response) => {
  const [profile, user] = await Promise.all([
    TeacherProfile.findOne({ userId: request.user.id }).lean(),
    User.findById(request.user.id).select("+teacherProfileDraft").lean(),
  ]);
  const published = profile ? {
    headline: profile.headline || "", subjects: [profile.subject, ...(profile.otherSubjects || [])].join(", "),
    topics: (profile.allTopics || []).join(", "), levels: (profile.levels || []).join(", "),
    experience: String(profile.yearsExperience), qualification: profile.qualification || "",
    about: profile.about || "", rate: String(profile.rate), slots: (profile.slots || []).join(", "),
    // Send the saved subject, topic and level IDs back for the subject picker.
    subjectsTaught: (profile.subjectsTaught || []).map(item => ({
      subjectId: String(item.subject), topicIds: (item.topics || []).map(String), levels: item.levels || [],
    })),
  } : null;
  return response.json({ form: user?.teacherProfileDraft || published || emptyProfile, published: Boolean(profile) });
});

router.put("/me/draft", requireAuth, teacherAccount, async (request, response) => {
  const form = profileForm(request.body);
  if (Object.values(form).some(value => value.length > 2000)) {
    return response.status(400).json({ message: "A profile field is too long." });
  }
  const draft = { ...form, subjectsTaught: Array.isArray(request.body?.subjectsTaught) ? request.body.subjectsTaught : [] };
  await User.updateOne({ _id: request.user.id }, { $set: { teacherProfileDraft: draft } });
  return response.json({ form });
});

router.put("/me", requireAuth, teacherAccount, async (request, response) => {
  const form = profileForm(request.body);
  const slots = splitList(form.slots);
  const years = Number(form.experience);
  const rate = Number(form.rate);

  // New forms send subjectsTaught (IDs). Old comma-separated text fields still work.
  let selection;
  if (request.body?.subjectsTaught !== undefined) {
    selection = await readSubjectsTaught(request.body.subjectsTaught);
    if (selection.message) return response.status(400).json({ message: selection.message });
  } else {
    const subjects = splitList(form.subjects);
    const topics = splitList(form.topics);
    const levels = splitList(form.levels);
    if (!subjects.length || subjects.some(s => s.length > 80) || !topics.length || topics.some(s => s.length > 80) ||
        !levels.length || levels.some(s => s.length > 40)) {
      return response.status(400).json({ message: "Select at least one subject, topic and teaching level." });
    }
    selection = { subjectsTaught: [], subject: subjects[0], otherSubjects: subjects.slice(1), topics, levels };
  }

  if (!form.headline || form.headline.length > 100 ||
      !form.experience || !Number.isInteger(years) || years < 0 || years > 60 ||
      !form.rate || !Number.isFinite(rate) || rate < 0 || rate > 100000 ||
      !form.qualification || form.qualification.length > 160 || !form.about || form.about.length > 1200 ||
      slots.some(s => s.length > 100) || slots.length > 20) {
    return response.status(400).json({ message: "Complete the profile fields with valid values before publishing." });
  }
  const name = request.user.name;
  const { subject, otherSubjects, topics, levels, subjectsTaught } = selection;
  const profile = await TeacherProfile.findOneAndUpdate(
    { userId: request.user.id },
    { $set: {
      slug: `teacher-${request.user.id}`, name, firstName: name.split(/\s+/)[0],
      initials: name.split(/\s+/).map(part => part[0]).join("").slice(0, 2).toUpperCase(),
      headline: form.headline, qualification: form.qualification, subject, otherSubjects, subjectsTaught,
      topics, allTopics: topics, levels, yearsExperience: years, rate, about: form.about, slots,
      detail: `${levels[0]} · ${years} years experience`,
      profileMeta: `${subject} teacher · ${years} years · ${levels.join(", ")}`.slice(0, 160),
      whyMatch: `Teaches ${subject} at ${levels.join(", ")}.`.slice(0, 300),
      hasFreeSlot: slots.length > 0,
      availability: slots.length ? slots.join(", ").slice(0, 160) : "No times listed",
      active: true,
    }, $setOnInsert: {
      rating: null, reviews: 0, score: 0, availabilityDays: [],
      modes: ["Online"],
      breakdown: { subject: 0, topic: 0, level: 0, availability: 0, rating: 0, ratingLabel: "New teacher" },
    } },
    { upsert: true, returnDocument: "after", runValidators: true, setDefaultsOnInsert: true },
  );
  await User.updateOne({ _id: request.user.id }, { $set: { teacherProfileDraft: null } });
  return response.json({ profile });
});

async function ensureTeacherProfiles() {
  if (!seedPromise) {
    seedPromise = TeacherProfile.bulkWrite(
      teacherProfileSeeds.map(profile => ({
        updateOne: {
          filter: { slug: profile.slug },
          update: { $setOnInsert: profile },
          upsert: true,
        },
      })),
      { ordered: false },
    ).catch(error => {
      seedPromise = null;
      throw error;
    });
  }
  await seedPromise;
}

router.get("/", requireAuth, async (request, response) => {
  try {
    await ensureTeacherProfiles();
    const approvedTeachers = await User.find({
      role: "teacher",
      verificationStatus: "approved",
      status: { $ne: "deactivated" },
    }).select("_id").lean();
    const profiles = await TeacherProfile.find({
      active: true,
      $or: [{ seedProfile: true }, { userId: { $in: approvedTeachers.map(teacher => teacher._id) } }],
    }).sort({ score: -1, name: 1 }).lean();
    const materials = await LearningMaterial.find({ teacher: { $in: profiles.map(p => p.userId).filter(Boolean) } })
      .select("teacher title kind topic").lean();
    return response.json({ teachers: profiles.map(profile => ({
      ...profile,
      id: profile.slug,
      rating: profile.rating == null ? null : String(profile.rating),
      resources: profile.userId ? materials.filter(item => String(item.teacher) === String(profile.userId)) : profile.resources,
    })) });
  } catch (error) {
    console.error("Could not load teacher profiles:", error.message);
    return response.status(500).json({ message: "Could not load teacher profiles. Please try again." });
  }
});

export default router;
