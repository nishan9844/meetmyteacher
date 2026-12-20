import { Router } from "express";
import TeacherProfile from "../models/TeacherProfile.js";
import { teacherProfileSeeds } from "../data/teacherProfiles.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();
let seedPromise;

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
    const profiles = await TeacherProfile.find({ active: true }).sort({ score: -1, name: 1 }).lean();
    return response.json({ teachers: profiles.map(profile => ({
      ...profile,
      id: profile.slug,
      rating: profile.rating == null ? null : String(profile.rating),
    })) });
  } catch (error) {
    console.error("Could not load teacher profiles:", error.message);
    return response.status(500).json({ message: "Could not load teacher profiles. Please try again." });
  }
});

export default router;
