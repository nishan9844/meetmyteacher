import Subject from "../models/Subject.js";

// Read and check the subjects a teacher selected.
// Input shape: [{ subjectId, topicIds: [topicId, ...], levels: ["Grade 9", ...] }]
// It returns stored ObjectIds, so the recommendation can compare IDs instead of text.
export async function readSubjectsTaught(value) {
  if (!Array.isArray(value) || value.length === 0) {
    return { message: "Select at least one subject you teach." };
  }
  if (value.length > 10) {
    return { message: "Select up to 10 subjects." };
  }

  const subjects = await Subject.find({ active: true }).lean();
  const subjectById = new Map(subjects.map(subject => [String(subject._id), subject]));
  const usedSubjects = new Set();
  const subjectsTaught = [];
  const names = [];
  const topicNames = [];

  for (const item of value) {
    const subjectId = typeof item?.subjectId === "string" ? item.subjectId : "";
    const subject = subjectById.get(subjectId);
    if (!subject) return { message: "Choose a valid subject from the list." };
    if (usedSubjects.has(subjectId)) return { message: `Choose ${subject.name} only once.` };
    usedSubjects.add(subjectId);

    const topicIds = [...new Set((Array.isArray(item.topicIds) ? item.topicIds : []).map(String))];
    if (!topicIds.length) return { message: `Select at least one topic for ${subject.name}.` };
    for (const topicId of topicIds) {
      const topic = subject.topics.find(item => String(item._id) === topicId);
      if (!topic) return { message: `A selected topic does not belong to ${subject.name}.` };
      if (!topicNames.includes(topic.name)) topicNames.push(topic.name);
    }

    const levels = [...new Set(
      (Array.isArray(item.levels) ? item.levels : [])
        .filter(level => typeof level === "string")
        .map(level => level.trim())
        .filter(Boolean),
    )];
    if (!levels.length) return { message: `Select at least one teaching level for ${subject.name}.` };
    if (levels.length > 20 || levels.some(level => level.length > 40)) {
      return { message: "Choose valid teaching levels." };
    }

    names.push(subject.name);
    subjectsTaught.push({ subject: subject._id, topics: topicIds, levels });
  }

  const allLevels = [...new Set(subjectsTaught.flatMap(item => item.levels))];
  return {
    subjectsTaught,
    subject: names[0],
    otherSubjects: names.slice(1),
    topics: topicNames,
    levels: allLevels,
  };
}
