import "dotenv/config";
import mongoose from "mongoose";
import { seedSubjects } from "../utils/seedSubjects.js";
import Subject from "../models/Subject.js";

// Run with: npm run seed:subjects
// It adds the 15 subjects and their topics. It never creates duplicates.
async function run() {
  if (!process.env.MONGODB_URI) {
    console.error("MONGODB_URI is missing. Add it to .env first.");
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGODB_URI);
  try {
    const result = await seedSubjects();
    const total = await Subject.countDocuments();
    console.log(`Subjects added: ${result.addedSubjects}, topics added: ${result.addedTopics}. Total subjects in database: ${total}.`);
  } finally {
    await mongoose.disconnect();
  }
}

run().catch(error => {
  console.error("Subject seeding failed:", error.message);
  process.exit(1);
});
