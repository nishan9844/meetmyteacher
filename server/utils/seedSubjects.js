import Subject from "../models/Subject.js";
import { subjectSeeds } from "../data/subjects.js";

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Add missing subjects and topics from the seed list.
// Subjects and topics that already exist are left unchanged, so running this again adds no duplicates.
export async function seedSubjects() {
  let addedSubjects = 0;
  let addedTopics = 0;

  for (const seed of subjectSeeds) {
    const existing = await Subject.findOne({ name: new RegExp(`^${escapeRegex(seed.name)}$`, "i") });

    if (!existing) {
      await Subject.create({
        name: seed.name,
        topics: seed.topics.map(name => ({ name, highlighted: false })),
      });
      addedSubjects += 1;
      addedTopics += seed.topics.length;
      continue;
    }

    const knownTopics = new Set(existing.topics.map(topic => topic.name.toLowerCase()));
    const newTopics = seed.topics
      .filter(name => !knownTopics.has(name.toLowerCase()))
      .map(name => ({ name, highlighted: false }));

    if (newTopics.length) {
      existing.topics.push(...newTopics);
      await existing.save();
      addedTopics += newTopics.length;
    }
  }

  return { addedSubjects, addedTopics };
}
