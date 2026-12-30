import { Router } from "express";
import Subject from "../models/Subject.js";
import { seedSubjects } from "../utils/seedSubjects.js";

const router = Router();

// Public list of active subjects and their topics.
// Student and teacher forms use this list, and the sign-up page needs it before login.
router.get("/", async (_request, response) => {
  try {
    await seedSubjects();
    const subjects = await Subject.find({ active: true }).sort({ name: 1 }).lean();
    return response.json({
      subjects: subjects.map(subject => ({
        _id: subject._id,
        name: subject.name,
        topics: subject.topics.map(topic => ({ _id: topic._id, name: topic.name })),
      })),
    });
  } catch (error) {
    console.error("Could not load subjects:", error.message);
    return response.status(500).json({ message: "Could not load subjects. Please try again." });
  }
});

export default router;
