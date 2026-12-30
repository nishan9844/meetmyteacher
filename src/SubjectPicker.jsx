import React from 'react';

// Education levels used by both student and teacher forms.
export const EDUCATION_LEVELS = ['Grade 8', 'Grade 9', 'Grade 10', 'Grade 11', 'Grade 12', 'Bachelor'];

// Check the picker value before sending it to the server.
// Returns an error message, or an empty string when everything is valid.
export function selectionProblem(list) {
  if (!Array.isArray(list) || list.length === 0) return 'Select at least one subject you teach.';
  for (const item of list) {
    if (!item.subjectId) return 'Choose a subject for every subject row.';
    if (!item.topicIds?.length) return 'Select at least one topic for each selected subject.';
    if (!item.levels?.length) return 'Select at least one teaching level for each selected subject.';
  }
  return '';
}

// Keep only the fields the backend needs.
export function toSubjectsPayload(list) {
  return (list || [])
    .filter(item => item.subjectId)
    .map(item => ({ subjectId: item.subjectId, topicIds: item.topicIds || [], levels: item.levels || [] }));
}

// Reusable picker: choose a subject, then its topics, then the levels for that subject.
// `subjects` comes from GET /api/subjects. `value` is [{ subjectId, topicIds, levels }].
export default function SubjectPicker({ subjects = [], value = [], onChange, disabled = false, idPrefix = 'picker' }) {
  const usedSubjects = value.map(item => item.subjectId);

  const updateItem = (index, changes) => {
    onChange(value.map((item, i) => (i === index ? { ...item, ...changes } : item)));
  };

  const addSubject = () => {
    const next = subjects.find(subject => !usedSubjects.includes(subject._id));
    onChange([...value, { subjectId: next ? next._id : '', topicIds: [], levels: [] }]);
  };

  const removeSubject = index => {
    onChange(value.filter((_, i) => i !== index));
  };

  const toggleTopic = (index, topicId) => {
    const item = value[index];
    const topicIds = item.topicIds.includes(topicId)
      ? item.topicIds.filter(id => id !== topicId)
      : [...item.topicIds, topicId];
    updateItem(index, { topicIds });
  };

  const toggleLevel = (index, level) => {
    const item = value[index];
    const levels = item.levels.includes(level)
      ? item.levels.filter(item => item !== level)
      : [...item.levels, level];
    updateItem(index, { levels });
  };

  return (
    <div className="subject-picker">
      {value.length === 0 && (
        <p className="subject-picker-empty">No subject selected yet. Click “Add subject” to start.</p>
      )}

      {value.map((item, index) => {
        const subject = subjects.find(entry => entry._id === item.subjectId);

        return (
          <div className="subject-picker-card" key={index}>
            <div className="subject-picker-head">
              <label>
                <span>Subject {index + 1}</span>
                <select
                  value={item.subjectId}
                  disabled={disabled}
                  onChange={event => updateItem(index, { subjectId: event.target.value, topicIds: [] })}
                >
                  <option value="">Choose a subject</option>
                  {subjects
                    .filter(entry => entry._id === item.subjectId || !usedSubjects.includes(entry._id))
                    .map(entry => (
                      <option key={entry._id} value={entry._id}>{entry.name}</option>
                    ))}
                </select>
              </label>
              <button
                type="button"
                className="subject-picker-remove"
                disabled={disabled}
                onClick={() => removeSubject(index)}
              >
                Remove
              </button>
            </div>

            {subject && (
              <>
                <div className="subject-picker-group">
                  <span className="subject-picker-label">Topics you teach in {subject.name}</span>
                  <div className="subject-picker-options">
                    {subject.topics.map(topic => (
                      <label key={topic._id} className={item.topicIds.includes(topic._id) ? 'checked' : ''}>
                        <input
                          type="checkbox"
                          checked={item.topicIds.includes(topic._id)}
                          disabled={disabled}
                          onChange={() => toggleTopic(index, topic._id)}
                        />
                        <span>{topic.name}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="subject-picker-group">
                  <span className="subject-picker-label">Teaching levels for {subject.name}</span>
                  <div className="subject-picker-options">
                    {EDUCATION_LEVELS.map(level => (
                      <label key={level} className={item.levels.includes(level) ? 'checked' : ''}>
                        <input
                          type="checkbox"
                          checked={item.levels.includes(level)}
                          disabled={disabled}
                          onChange={() => toggleLevel(index, level)}
                        />
                        <span>{level}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        );
      })}

      <button
        type="button"
        className="subject-picker-add"
        disabled={disabled || subjects.length === 0 || value.length >= subjects.length}
        onClick={addSubject}
      >
        + Add another subject
      </button>
      {subjects.length === 0 && (
        <p className="subject-picker-empty">Subjects are not loaded yet. Check that the API is running, then reload.</p>
      )}
    </div>
  );
}
