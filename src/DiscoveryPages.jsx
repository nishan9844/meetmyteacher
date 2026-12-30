import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const TIME_OPTIONS = [
  { value: '08:00', label: '8:00 AM', short: '8 AM' },
  { value: '09:00', label: '9:00 AM', short: '9 AM' },
  { value: '10:00', label: '10:00 AM', short: '10 AM' },
  { value: '12:00', label: '12:00 PM', short: '12 PM' },
  { value: '15:00', label: '3:00 PM', short: '3 PM' },
  { value: '16:00', label: '4:00 PM', short: '4' },
  { value: '17:00', label: '5:00 PM', short: '5 PM' },
  { value: '18:00', label: '6:00 PM', short: '6 PM' },
  { value: '19:00', label: '7:00 PM', short: '7 PM' },
  { value: '20:00', label: '8:00 PM', short: '8 PM' },
];

function makeTeacher({ id, name, subject, topics, levels, years, rate, rating, reviews, score, days, tone, modes = ['Online'], about, resources }) {
  const firstName = name.split(' ')[0];
  const initials = name.split(/\s+/).map(part => part[0]).join('').slice(0, 2).toUpperCase();
  const topicPoints = Math.max(20, Math.min(30, score - 66));
  const ratingPoints = score - 58 - topicPoints;
  return {
    id, name, firstName, initials, avatarTone: tone, subject,
    detail: `${levels[0]} to ${levels[levels.length - 1]} · ${years} years experience`,
    profileMeta: `${subject} teacher · ${years} years · ${levels[0]} to ${levels[levels.length - 1]}`,
    topics, allTopics: topics, levels, rate, rating, reviews, score,
    availability: `${days.join(', ')} · 4–7 PM`, modes, hasFreeSlot: true,
    whyMatch: `Teaches ${subject} across ${levels[0]} to ${levels[levels.length - 1]} and has available ${days.join('/')} sessions.`,
    breakdown: { subject: 30, topic: topicPoints, level: 18, availability: 10, rating: ratingPoints, ratingLabel: `Rating ${ratingPoints}/10` },
    about,
    slots: [`${days[0]} 16 Dec · 4:00 to 5:00 PM`, `${days[0]} 16 Dec · 5:00 to 6:00 PM`, `${days[1] || days[0]} 18 Dec · 5:00 to 6:00 PM`],
    resources,
  };
}

const teachers = [
  {
    id: 'prakash-thapa',
    name: 'Prakash Thapa',
    firstName: 'Prakash',
    initials: 'PT',
    avatarTone: 'peach',
    subject: 'Mathematics',
    detail: 'Grade 9 to 12 · 6 years experience',
    profileMeta: 'Mathematics teacher · 6 years · Grade 9 to 12',
    topics: ['Trigonometry', 'Algebra', 'Coordinate geometry'],
    allTopics: ['Trigonometry', 'Algebra', 'Coordinate geometry', 'Sets and functions'],
    levels: ['Grade 9', 'Grade 10', 'Grade 11', 'Grade 12'],
    rate: 700,
    rating: '4.0',
    reviews: 11,
    score: 98,
    availability: 'Mon, Wed · 4–7 PM',
    modes: ['Online'],
    hasFreeSlot: true,
    whyMatch: 'Teaches Grade 10 Trigonometry and has open online slots on Mon and Wed between 4:00 PM and 7:00 PM.',
    breakdown: {
      subject: 30,
      topic: 30,
      level: 20,
      availability: 10,
      rating: 8,
      ratingLabel: 'Rating 8/10',
    },
    about: 'I hold a B.Sc. in Mathematics from Tribhuvan University and have taught SEE and +2 students in Kathmandu and online for six years. My sessions focus on breaking down word problems with clear diagrams before moving to timed practice questions.',
    slots: [
      'Mon 7 Dec · 4:00 to 5:00 PM',
      'Mon 7 Dec · 5:00 to 6:00 PM',
      'Wed 9 Dec · 4:00 to 5:00 PM',
      'Wed 9 Dec · 5:00 to 6:00 PM',
    ],
    resources: [
      { title: 'Trigonometric Ratios Formula Sheet (PDF)', kind: 'doc' },
      { title: 'Height and Distance Practice Quiz (10 questions)', kind: 'quiz' },
      { title: 'SEE Past Paper Trigonometry Set (PDF)', kind: 'doc' },
    ],
  },
  {
    id: 'sita-rai',
    name: 'Sita Rai',
    firstName: 'Sita',
    initials: 'SR',
    avatarTone: 'sky',
    subject: 'Mathematics',
    detail: 'Grade 9 to 12 · 8 years experience',
    profileMeta: 'Mathematics teacher · 8 years · Grade 9 to 12',
    topics: ['Trigonometry', 'Mensuration', 'Sets and functions'],
    allTopics: ['Trigonometry', 'Mensuration', 'Sets and functions', 'Algebra'],
    levels: ['Grade 9', 'Grade 10', 'Grade 11', 'Grade 12'],
    rate: 900,
    rating: '4.8',
    reviews: 24,
    score: 95,
    availability: 'Wed · 5–8 PM',
    modes: ['Online'],
    hasFreeSlot: true,
    whyMatch: 'Highest-rated Trigonometry specialist for Grade 10; available on Wed evenings.',
    breakdown: {
      subject: 30,
      topic: 30,
      level: 20,
      availability: 6,
      rating: 9,
      ratingLabel: 'Rating 9/10',
    },
    about: 'With eight years of classroom and 1-on-1 coaching experience, I help Grade 9–12 learners master Trigonometry, Mensuration, and proof techniques through structured visual breakdowns.',
    slots: [
      'Wed 9 Dec · 5:00 to 6:00 PM',
      'Wed 9 Dec · 6:00 to 7:00 PM',
      'Wed 9 Dec · 7:00 to 8:00 PM',
    ],
    resources: [
      { title: 'Grade 10 Trigonometry Identities Pack (PDF)', kind: 'doc' },
      { title: 'Mensuration & Heights Quiz (12 questions)', kind: 'quiz' },
    ],
  },
  {
    id: 'anita-gurung',
    name: 'Anita Gurung',
    firstName: 'Anita',
    initials: 'AG',
    avatarTone: 'mint',
    subject: 'Mathematics',
    detail: 'Grade 8 to 10 · 4 years experience',
    profileMeta: 'Mathematics teacher · 4 years · Grade 8 to 10',
    topics: ['Trigonometry (ratios only)', 'Algebra', 'Statistics'],
    allTopics: ['Trigonometry (ratios only)', 'Algebra', 'Statistics'],
    partialTopic: 'Trigonometry (ratios only)',
    levels: ['Grade 8', 'Grade 9', 'Grade 10'],
    rate: 600,
    rating: '4.5',
    reviews: 9,
    score: 84,
    availability: 'Mon, Wed · 4–7 PM',
    modes: ['Online', 'Physical'],
    hasFreeSlot: true,
    whyMatch: 'Matches Grade 10 Mathematics and your Mon/Wed schedule, though Trigonometry is only partly matched.',
    breakdown: {
      subject: 30,
      topic: 18,
      level: 20,
      availability: 10,
      rating: 8,
      ratingLabel: 'Rating 8/10',
      partialTopic: true,
    },
    about: 'I work with middle and secondary students to strengthen core algebra, trigonometric ratios, and statistics fundamentals at a calm, steady pace.',
    slots: [
      'Mon 7 Dec · 4:00 to 5:00 PM',
      'Wed 9 Dec · 4:00 to 5:00 PM',
      'Wed 9 Dec · 6:00 to 7:00 PM',
    ],
    resources: [
      { title: 'Trigonometric Ratios Quick Guide (PDF)', kind: 'doc' },
      { title: 'Algebra & Ratios Practice Check (8 questions)', kind: 'quiz' },
    ],
  },
  {
    id: 'rohan-karki',
    name: 'Rohan Karki',
    firstName: 'Rohan',
    initials: 'RK',
    avatarTone: 'lavender',
    subject: 'Mathematics',
    detail: 'Grade 8 to 10 · 1 year experience',
    profileMeta: 'Mathematics teacher · 1 year · Grade 8 to 10',
    topics: ['Trigonometry', 'Coordinate geometry'],
    allTopics: ['Trigonometry', 'Coordinate geometry', 'Algebra'],
    levels: ['Grade 8', 'Grade 9', 'Grade 10'],
    rate: 500,
    rating: null,
    reviews: 0,
    isNewTeacher: true,
    score: 81,
    availability: 'Mon · 5–7 PM',
    modes: ['Online', 'Physical'],
    hasFreeSlot: true,
    whyMatch: 'Covers Grade 10 Trigonometry at an affordable fee. As a new teacher, his rating criterion is scored neutral.',
    breakdown: {
      subject: 30,
      topic: 30,
      level: 12,
      availability: 4,
      rating: 5,
      ratingLabel: 'Rating 5/10 (neutral)',
      neutralRating: true,
    },
    about: 'Engineering graduate passionate about helping Grade 8–10 students build confidence in Trigonometry and Coordinate geometry with clear step-by-step examples.',
    slots: [
      'Mon 7 Dec · 5:00 to 6:00 PM',
      'Mon 7 Dec · 6:00 to 7:00 PM',
    ],
    resources: [
      { title: 'Coordinate Geometry Formula Sheet (PDF)', kind: 'doc' },
      { title: 'Trigonometry Basics Quiz (10 questions)', kind: 'quiz' },
    ],
  },
  makeTeacher({
    id: 'nabin-shrestha', name: 'Nabin Shrestha', subject: 'Physics', topics: ['Mechanics', 'Optics', 'Waves'], levels: ['Grade 10', 'Grade 11', 'Grade 12'], years: 7, rate: 850, rating: '4.8', reviews: 31, score: 94, days: ['Mon', 'Thu'], tone: 'sky',
    about: 'Physics tutor focused on clear diagrams, experiments, and step-by-step problem solving for secondary and higher secondary students.',
    resources: [{ title: 'Mechanics problem-solving notes (PDF)', kind: 'doc' }, { title: 'Optics concept check (10 questions)', kind: 'quiz' }],
  }),
  makeTeacher({
    id: 'asha-koirala', name: 'Asha Koirala', subject: 'English', topics: ['Grammar', 'Essay writing', 'Reading comprehension'], levels: ['Grade 8', 'Grade 9', 'Grade 10', 'Grade 11', 'Grade 12'], years: 5, rate: 700, rating: '4.9', reviews: 27, score: 93, days: ['Tue', 'Fri'], tone: 'peach', modes: ['Online', 'Physical'],
    about: 'English teacher helping learners write with confidence, improve grammar, and build strong reading comprehension through guided practice.',
    resources: [{ title: 'Essay planning worksheet (PDF)', kind: 'doc' }, { title: 'Grammar essentials quiz (8 questions)', kind: 'quiz' }],
  }),
  makeTeacher({
    id: 'bikash-adhikari', name: 'Bikash Adhikari', subject: 'Science', topics: ['Human biology', 'Electricity', 'Optics'], levels: ['Grade 8', 'Grade 9', 'Grade 10'], years: 6, rate: 750, rating: '4.7', reviews: 19, score: 91, days: ['Mon', 'Wed'], tone: 'mint', modes: ['Online', 'Physical'],
    about: 'Makes science approachable with everyday examples, simple demonstrations, and focused preparation for school assessments.',
    resources: [{ title: 'Electricity revision sheet (PDF)', kind: 'doc' }, { title: 'Human biology quick quiz (10 questions)', kind: 'quiz' }],
  }),
  makeTeacher({
    id: 'ritu-maharjan', name: 'Ritu Maharjan', subject: 'Chemistry', topics: ['Chemical equations', 'Acids and bases', 'Organic chemistry'], levels: ['Grade 9', 'Grade 10', 'Grade 11', 'Grade 12'], years: 8, rate: 950, rating: '4.9', reviews: 36, score: 96, days: ['Wed', 'Sat'], tone: 'lavender',
    about: 'Chemistry educator who breaks complex reactions into manageable steps and connects theory with practical examples.',
    resources: [{ title: 'Balancing equations practice (PDF)', kind: 'doc' }, { title: 'Acids and bases review (12 questions)', kind: 'quiz' }],
  }),
  makeTeacher({
    id: 'sanjay-basnet', name: 'Sanjay Basnet', subject: 'Computer Science', topics: ['C Programming', 'DBMS', 'Data structures', 'Web basics'], levels: ['Grade 11', 'Grade 12', 'Bachelor'], years: 4, rate: 1000, rating: '4.6', reviews: 14, score: 89, days: ['Tue', 'Thu'], tone: 'sky',
    about: 'Computer science mentor teaching programming fundamentals, database design, and practical web development through small projects.',
    resources: [{ title: 'C programming starter exercises (PDF)', kind: 'doc' }, { title: 'SQL and DBMS checkpoint (10 questions)', kind: 'quiz' }],
  }),
  makeTeacher({
    id: 'pratima-thapa', name: 'Pratima Thapa', subject: 'Mathematics', topics: ['Algebra', 'Statistics', 'Mensuration'], levels: ['Grade 8', 'Grade 9', 'Grade 10', 'Grade 11'], years: 9, rate: 900, rating: '4.9', reviews: 42, score: 95, days: ['Mon', 'Fri'], tone: 'peach',
    about: 'Experienced mathematics teacher helping learners build confidence in algebra, statistics, and geometry with patient guided practice.',
    resources: [{ title: 'Algebra foundations workbook (PDF)', kind: 'doc' }, { title: 'Statistics practice quiz (10 questions)', kind: 'quiz' }],
  }),
];

function getInitials(name = 'Aarav Sharma') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  if (parts.length === 1 && parts[0].length >= 2) return parts[0].slice(0, 2).toUpperCase();
  return 'ST';
}

function formatTimeRange(startTime, endTime) {
  const start = TIME_OPTIONS.find(t => t.value === startTime);
  const end = TIME_OPTIONS.find(t => t.value === endTime);
  if (start && end) {
    if (start.short === '4' && end.short === '7 PM') return '4–7 PM';
    return `${start.label} – ${end.label}`;
  }
  return `${startTime} – ${endTime}`;
}

function formatSummarySlots(needs) {
  const dayText = needs.days?.length ? needs.days.join(', ') : 'Flexible days';
  return `${dayText} · ${formatTimeRange(needs.startTime, needs.endTime)}`;
}

function formatChipSlots(needs) {
  const dayText = needs.days?.length ? needs.days.join(' ') : 'Flexible';
  const start = TIME_OPTIONS.find(t => t.value === needs.startTime)?.label.replace(':00 ', ' ') || needs.startTime;
  const end = TIME_OPTIONS.find(t => t.value === needs.endTime)?.label.replace(':00 ', ' ') || needs.endTime;
  const compactStart = start.replace(' PM', '').replace(' AM', '');
  return `${dayText} ${compactStart} to ${end}`;
}

function StudentHeader({ user, activeTab = 'find', onTabChange, onSignOut }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const closeOutside = event => {
      if (menuRef.current && !menuRef.current.contains(event.target)) setMenuOpen(false);
    };
    const closeEsc = event => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', closeOutside);
    document.addEventListener('keydown', closeEsc);
    return () => {
      document.removeEventListener('mousedown', closeOutside);
      document.removeEventListener('keydown', closeEsc);
    };
  }, [menuOpen]);

  const navItems = [
    { id: 'find', label: 'Find a teacher' },
    { id: 'sessions', label: 'My sessions' },
    { id: 'quizzes', label: 'Quizzes' },
    { id: 'progress', label: 'Progress' },
  ];

  const initials = getInitials(user?.name || 'Student');

  return (
    <header className="st-topbar">
      <div className="st-topbar-inner">
        <a
          className="st-brand"
          href="/dashboard"
          onClick={event => {
            event.preventDefault();
            onTabChange?.('find');
          }}
        >
          <span className="st-brand-badge">M</span>
          <span>Meet My Teacher</span>
        </a>

        <nav className="st-nav" aria-label="Student navigation">
          {navItems.map(item => (
            <button
              key={item.id}
              type="button"
              className={activeTab === item.id ? 'active' : ''}
              onClick={() => onTabChange?.(item.id)}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="st-account-wrap" ref={menuRef}>
          <button
            type="button"
            className="st-account-trigger"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(open => !open)}
          >
            <span className="st-account-avatar">{initials}</span>
            <span className="st-account-name">{user?.name || 'Student'}</span>
          </button>
          {menuOpen && (
            <div className="st-account-menu" role="menu">
              <div className="st-account-info">
                <strong>{user?.name}</strong>
                <span>{user?.email}</span>
              </div>
              <button type="button" role="menuitem" onClick={onSignOut}>
                Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

export function LearningRequirementPage({
  user,
  needs,
  setNeeds,
  onContinue,
  onCancel,
  onSignOut,
  onTabChange,
}) {
  const [subjects, setSubjects] = useState([]);
  const [subjectsError, setSubjectsError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);

  // Load the subjects and topics saved in MongoDB.
  useEffect(() => {
    let active = true;
    fetch('/api/subjects', { credentials: 'include' })
      .then(async response => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || 'Could not load subjects.');
        return data.subjects || [];
      })
      .then(list => {
        if (!active) return;
        setSubjects(list);
        if (!list.length) return;
        // Keep the chosen subject and topic if they still exist. Otherwise choose the first ones.
        const subject = list.find(item => item._id === needs.subjectId)
          || list.find(item => item.name.toLowerCase() === String(needs.subject).toLowerCase())
          || list[0];
        const topic = subject.topics.find(item => item.name.toLowerCase() === String(needs.topic).toLowerCase())
          || subject.topics[0];
        setNeeds(previous => ({
          ...previous,
          subjectId: subject._id,
          subject: subject.name,
          topicId: topic ? topic._id : '',
          topic: topic ? topic.name : '',
        }));
      })
      .catch(reason => {
        if (active) setSubjectsError(reason instanceof TypeError ? 'Could not reach the server to load subjects.' : reason.message);
      });
    return () => { active = false; };
  }, []);

  const update = (key, value) => setNeeds(previous => ({ ...previous, [key]: value }));

  const handleSubjectChange = subjectId => {
    const subject = subjects.find(item => item._id === subjectId);
    if (!subject) return;
    const topic = subject.topics[0];
    setNeeds(previous => ({
      ...previous,
      subjectId: subject._id,
      subject: subject.name,
      topicId: topic ? topic._id : '',
      topic: topic ? topic.name : '',
    }));
  };

  const handleTopicChange = topicId => {
    const subject = subjects.find(item => item._id === needs.subjectId);
    const topic = (subject?.topics || []).find(item => item._id === topicId);
    setNeeds(previous => ({ ...previous, topicId, topic: topic ? topic.name : '' }));
  };

  const toggleDay = day => {
    update(
      'days',
      needs.days.includes(day)
        ? needs.days.filter(item => item !== day)
        : [...needs.days, day],
    );
  };

  const currentSubject = subjects.find(item => item._id === needs.subjectId);
  const topicChoices = currentSubject ? currentSubject.topics : [];

  const submit = async event => {
    event.preventDefault();
    setSaveError('');
    if (!needs.subjectId || !needs.topicId) {
      setSaveError('Choose a subject and a topic.');
      return;
    }
    if (!needs.days.length) {
      setSaveError('Choose at least one day you are free.');
      return;
    }
    setSaving(true);
    try {
      const response = await fetch('/api/requirements', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          level: needs.level,
          subjectId: needs.subjectId,
          topicId: needs.topicId,
          goal: needs.goal,
          mode: needs.mode,
          days: needs.days,
          startTime: needs.startTime,
          endTime: needs.endTime,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Could not save your requirement.');
      onContinue(data.requirement);
    } catch (reason) {
      setSaveError(reason instanceof TypeError ? 'Could not reach the server. Please try again.' : reason.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="st-page">
      <StudentHeader user={user} activeTab="find" onTabChange={onTabChange} onSignOut={onSignOut} />
      <div className="st-shell st-req-shell">
        <div className="st-step-heading">
          <span className="st-step-kicker">Step 1 of 2 · Your requirement</span>
          <h1>What do you need help with?</h1>
        </div>

        <div className="st-req-grid">
          <form className="st-card st-req-form" onSubmit={submit}>
            <div className="st-field">
              <span className="st-label">Education level</span>
              <div className="st-pill-row">
                {['Grade 8', 'Grade 9', 'Grade 10', 'Grade 11', 'Grade 12', 'Bachelor'].map(level => (
                  <button
                    key={level}
                    type="button"
                    className={`st-choice-pill ${needs.level === level ? 'selected' : ''}`}
                    onClick={() => update('level', level)}
                  >
                    {level}
                  </button>
                ))}
              </div>
            </div>

            {subjectsError && <p className="st-save-error" role="alert">{subjectsError}</p>}
            <div className="st-field-pair">
              <label className="st-field">
                <span className="st-label">Subject</span>
                <select value={needs.subjectId || ''} disabled={!subjects.length} onChange={event => handleSubjectChange(event.target.value)}>
                  {!subjects.length && <option value="">Loading subjects…</option>}
                  {subjects.map(subject => (
                    <option key={subject._id} value={subject._id}>{subject.name}</option>
                  ))}
                </select>
              </label>

              <label className="st-field">
                <span className="st-label">Specific topic</span>
                <select value={needs.topicId || ''} disabled={!topicChoices.length} onChange={event => handleTopicChange(event.target.value)}>
                  {!topicChoices.length && <option value="">Choose a subject first</option>}
                  {topicChoices.map(topic => (
                    <option key={topic._id} value={topic._id}>{topic.name}</option>
                  ))}
                </select>
              </label>
            </div>

            <label className="st-field">
              <span className="st-label">What is the difficulty or your learning goal?</span>
              <textarea
                rows="3"
                value={needs.goal}
                onChange={event => update('goal', event.target.value)}
                placeholder="I understand basic sine and cosine ratios, but I struggle with height and distance word problems and angle of depression diagrams for SEE preparation."
              />
            </label>

            <fieldset className="st-field st-fieldset">
              <legend className="st-label">Preferred mode</legend>
              <div className="st-mode-grid">
                <button
                  type="button"
                  className={`st-mode-card ${needs.mode === 'Online' ? 'selected' : ''}`}
                  onClick={() => update('mode', 'Online')}
                >
                  <span className="st-mode-title">
                    <span className="st-mode-icon" aria-hidden="true">▣</span>
                    <strong>Online</strong>
                  </span>
                  <small>Live 1-on-1 video session with shared notes and quizzes.</small>
                </button>

                <button
                  type="button"
                  className={`st-mode-card ${needs.mode === 'Physical' ? 'selected' : ''}`}
                  onClick={() => update('mode', 'Physical')}
                >
                  <span className="st-mode-title">
                    <span className="st-mode-icon" aria-hidden="true">⌖</span>
                    <strong>Physical</strong>
                  </span>
                  <small>In-person tuition at an agreed location.</small>
                </button>
              </div>
            </fieldset>

            <fieldset className="st-field st-fieldset">
              <legend className="st-label">When are you free?</legend>
              <div className="st-pill-row st-days-row">
                {DAYS.map(day => (
                  <button
                    key={day}
                    type="button"
                    className={`st-choice-pill st-day-pill ${needs.days.includes(day) ? 'selected' : ''}`}
                    onClick={() => toggleDay(day)}
                  >
                    {day}
                  </button>
                ))}
              </div>
              <div className="st-field-pair st-time-pair">
                <label className="st-field">
                  <span className="st-sublabel">From</span>
                  <select value={needs.startTime} onChange={event => update('startTime', event.target.value)}>
                    {TIME_OPTIONS.map(option => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                </label>
                <label className="st-field">
                  <span className="st-sublabel">Until</span>
                  <select value={needs.endTime} onChange={event => update('endTime', event.target.value)}>
                    {TIME_OPTIONS.map(option => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                </label>
              </div>
            </fieldset>

            {saveError && <p className="st-save-error" role="alert">{saveError}</p>}
            <div className="st-req-actions">
              <button type="submit" className="st-btn-primary" disabled={saving || !needs.subjectId || !needs.topicId}>
                {saving ? 'Saving…' : 'Find matching teachers'}
              </button>
              <button type="button" className="st-btn-secondary" onClick={onCancel}>Cancel</button>
            </div>
          </form>

          <aside className="st-req-aside">
            <section className="st-card st-summary-card">
              <h2>Your requirement</h2>
              <dl className="st-summary-list">
                <div>
                  <dt>Education level</dt>
                  <dd>{needs.level}</dd>
                </div>
                <div>
                  <dt>Subject</dt>
                  <dd>{needs.subject}</dd>
                </div>
                <div>
                  <dt>Specific topic</dt>
                  <dd className="teal">{needs.topic}</dd>
                </div>
                <div>
                  <dt>Mode</dt>
                  <dd>{needs.mode}</dd>
                </div>
                <div>
                  <dt>Free slots</dt>
                  <dd>{formatSummarySlots(needs)}</dd>
                </div>
              </dl>
            </section>

            <section className="st-match-info-card">
              <h2><span aria-hidden="true">⊞</span> How we match you</h2>
              <p>Every teacher is scored out of 100 across five transparent criteria:</p>
              <div className="st-criteria-list">
                <div><span>Subject match</span><b>30 pts</b></div>
                <div><span>Topic expertise</span><b>30 pts</b></div>
                <div><span>Education level</span><b>20 pts</b></div>
                <div><span>Availability overlap</span><b>10 pts</b></div>
                <div><span>Student rating</span><b>10 pts</b></div>
              </div>
            </section>
          </aside>
        </div>
      </div>
    </main>
  );
}

function TeacherAvatar({ teacher, large = false }) {
  return (
    <span className={`st-teacher-avatar tone-${teacher.avatarTone} ${large ? 'large' : ''}`}>
      {teacher.initials}
    </span>
  );
}

function TeacherCard({ teacher, onProfile }) {
  return (
    <article className="st-teacher-card">
      <div className="st-teacher-card-main">
        <TeacherAvatar teacher={teacher} />
        <div className="st-teacher-info">
          <div className="st-teacher-name-row">
            <h2>{teacher.name}</h2>
            <span className="st-verified-pill">✓ Verified</span>
            {teacher.isNewTeacher ? (
              <span className="st-new-teacher-pill">New teacher · No rating yet</span>
            ) : (
              <span className="st-rating-inline">
                <span className="st-star">★</span> <strong>{teacher.rating}</strong> ({teacher.reviews})
              </span>
            )}
          </div>

          <p className="st-teacher-subline">{teacher.subject} · {teacher.detail}</p>

          <div className="st-topic-tags">
            {teacher.topics.map((topic, index) => {
              const isPartial = teacher.partialTopic === topic;
              const isPrimary = index === 0 && !isPartial;
              return (
                <span
                  key={topic}
                  className={isPartial ? 'amber' : isPrimary ? 'teal' : ''}
                >
                  {topic}
                </span>
              );
            })}
          </div>

          <div className="st-why-box">
            <strong>Why this match:</strong> {teacher.whyMatch}
          </div>

          <div className="st-score-chips">
            <span>Subject {teacher.breakdown.subject}/30</span>
            <span className={teacher.breakdown.partialTopic ? 'amber' : ''}>
              Topic {teacher.breakdown.topic}/30
            </span>
            <span>Level {teacher.breakdown.level}/20</span>
            <span>Availability {teacher.breakdown.availability}/10</span>
            <span className={teacher.breakdown.neutralRating ? 'blue' : ''}>
              {teacher.breakdown.ratingLabel}
            </span>
          </div>
        </div>
      </div>

      <div className="st-teacher-card-aside">
        <div className="st-score-badge">
          <b>{teacher.score}</b>
          <span>/100</span>
        </div>
        <div className="st-teacher-price">
          <strong>NPR {teacher.rate}</strong>
          <span>/ session</span>
        </div>
        <div className="st-teacher-btns">
          <button type="button" className="st-btn-primary small" onClick={() => onProfile(teacher)}>
            Request session
          </button>
          <button type="button" className="st-btn-secondary small" onClick={() => onProfile(teacher)}>
            View profile
          </button>
        </div>
      </div>
    </article>
  );
}

export function RecommendedTeachersPage({
  user,
  needs,
  teacherProfiles = teachers,
  onProfile,
  onBack,
  onSignOut,
  onTabChange,
}) {
  const [filterOnline, setFilterOnline] = useState(needs.mode !== 'Physical');
  const [filterPhysical, setFilterPhysical] = useState(needs.mode === 'Physical');
  const [maxPrice, setMaxPrice] = useState(1200);
  const [minRating, setMinRating] = useState('Any rating');
  const [hasFreeSlot, setHasFreeSlot] = useState(true);
  const [sortBy, setSortBy] = useState('Best match');

  const filtered = useMemo(() => teacherProfiles.filter(teacher => {
    if (teacher.rate > Number(maxPrice)) return false;
    if (filterOnline || filterPhysical) {
      const matchesMode =
        (filterOnline && teacher.modes.includes('Online')) ||
        (filterPhysical && teacher.modes.includes('Physical'));
      if (!matchesMode) return false;
    }
    if (minRating === '4.0+' && (!teacher.rating || Number(teacher.rating) < 4.0)) return false;
    if (minRating === '4.5+' && (!teacher.rating || Number(teacher.rating) < 4.5)) return false;
    if (hasFreeSlot && !teacher.hasFreeSlot) return false;
    return true;
  }), [teacherProfiles, maxPrice, filterOnline, filterPhysical, minRating, hasFreeSlot]);

  const ordered = useMemo(() => [...filtered].sort((a, b) => {
    if (sortBy === 'Price: low to high') return a.rate - b.rate;
    if (sortBy === 'Highest rated') return Number(b.rating || 0) - Number(a.rating || 0);
    return b.score - a.score;
  }), [filtered, sortBy]);

  return (
    <main className="st-page">
      <StudentHeader user={user} activeTab="find" onTabChange={onTabChange} onSignOut={onSignOut} />
      <div className="st-shell">
        <div className="st-results-header">
          <h1>{ordered.length} {ordered.length === 1 ? 'teacher matches' : 'teachers match'} your requirement</h1>
          <label className="st-sort-control">
            <span>Sort by</span>
            <select value={sortBy} onChange={event => setSortBy(event.target.value)}>
              <option>Best match</option>
              <option>Price: low to high</option>
              <option>Highest rated</option>
            </select>
          </label>
        </div>

        <div className="st-req-strip">
          <div className="st-req-chips">
            <span className="highlight">{needs.level}</span>
            <span>{needs.subject}</span>
            <span>{needs.topic}</span>
            <span>{needs.mode}</span>
            <span>{formatChipSlots(needs)}</span>
          </div>
          <button type="button" className="st-edit-req-link" onClick={onBack}>
            Edit requirement
          </button>
        </div>

        <div className="st-results-layout">
          <aside className="st-card st-filter-panel">
            <h2>Filters</h2>

            <div className="st-filter-group">
              <span className="st-filter-title">Mode</span>
              <label className="st-check-row">
                <input
                  type="checkbox"
                  checked={filterOnline}
                  onChange={event => setFilterOnline(event.target.checked)}
                />
                <span>Online</span>
              </label>
              <label className="st-check-row">
                <input
                  type="checkbox"
                  checked={filterPhysical}
                  onChange={event => setFilterPhysical(event.target.checked)}
                />
                <span>Physical</span>
              </label>
            </div>

            <div className="st-filter-group">
              <div className="st-price-head">
                <span className="st-filter-title">Max price</span>
                <span className="st-price-val">NPR {Number(maxPrice).toLocaleString()}</span>
              </div>
              <input
                type="range"
                min="400"
                max="1500"
                step="50"
                value={maxPrice}
                onChange={event => setMaxPrice(Number(event.target.value))}
                aria-label="Maximum price per session"
              />
              <div className="st-range-labels">
                <span>NPR 400</span>
                <span>NPR 1,500</span>
              </div>
            </div>

            <div className="st-filter-group">
              <span className="st-filter-title">Rating</span>
              {[
                { value: 'Any rating', label: 'Any rating' },
                { value: '4.0+', label: '4.0+ stars' },
                { value: '4.5+', label: '4.5+ stars' },
              ].map(option => (
                <label className="st-check-row" key={option.value}>
                  <input
                    type="radio"
                    name="rating"
                    checked={minRating === option.value}
                    onChange={() => setMinRating(option.value)}
                  />
                  <span>{option.label}</span>
                </label>
              ))}
            </div>

            <div className="st-filter-group">
              <label className="st-check-row align-top">
                <input
                  type="checkbox"
                  checked={hasFreeSlot}
                  onChange={event => setHasFreeSlot(event.target.checked)}
                />
                <span>Has a slot in my free times</span>
              </label>
            </div>
          </aside>

          <section className="st-teacher-list" aria-label="Recommended teachers">
            {ordered.map(teacher => (
              <TeacherCard key={teacher.id} teacher={teacher} onProfile={onProfile} />
            ))}
            {ordered.length === 0 && (
              <div className="st-card st-empty-card">
                <h2>No teachers match these filters</h2>
                <p>Try increasing your max price or clearing one of the mode/rating filters.</p>
                <button
                  type="button"
                  className="st-btn-secondary"
                  onClick={() => {
                    setFilterOnline(false);
                    setFilterPhysical(false);
                    setMaxPrice(1500);
                    setMinRating('Any rating');
                    setHasFreeSlot(false);
                  }}
                >
                  Reset filters
                </button>
              </div>
            )}
            <p className="st-results-disclaimer">
              The match score is a decision aid based on your requirement and teacher profile data, not a guarantee of teaching quality.
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}

export function TeacherProfilePage({
  user,
  teacher,
  teacherProfiles = teachers,
  needs,
  onBack,
  onSignOut,
  onTabChange,
}) {
  const activeTeacher = teacher || teacherProfiles[0];
  const slots = activeTeacher.slots || [];
  const [slot, setSlot] = useState(slots[0]);
  const [mode, setMode] = useState(
    activeTeacher.modes.includes(needs.mode) ? needs.mode : activeTeacher.modes[0],
  );
  const [note, setNote] = useState(
    needs.goal?.trim() || 'Focus on height and distance word problems and angle of depression.',
  );
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    setSlot((activeTeacher.slots || [])[0]);
    setMode(activeTeacher.modes.includes(needs.mode) ? needs.mode : activeTeacher.modes[0]);
    setMessage('');
    setSavedSuccess(false);
  }, [activeTeacher, needs.mode]);

  async function sendRequest(event) {
    event.preventDefault();
    setMessage('');
    setSavedSuccess(false);
    setSubmitting(true);
    try {
      const response = await fetch('/api/session-requests', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          teacherSlug: activeTeacher.id,
          teacherName: activeTeacher.name,
          subject: needs.subject,
          topic: needs.topic,
          level: needs.level,
          mode,
          slot,
          note,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Could not send your session request.');
      setSavedSuccess(true);
      setMessage('Your session request was sent and saved as pending teacher reply.');
    } catch (error) {
      setSavedSuccess(false);
      setMessage(error instanceof TypeError ? 'Could not reach the server. Please try again.' : error.message);
    } finally {
      setSubmitting(false);
    }
  }

  const matchBars = [
    { label: `Subject (${needs.subject})`, score: `${activeTeacher.breakdown.subject}/30`, pct: (activeTeacher.breakdown.subject / 30) * 100 },
    { label: `Topic (${needs.topic})`, score: `${activeTeacher.breakdown.topic}/30`, pct: (activeTeacher.breakdown.topic / 30) * 100 },
    { label: `Education level (${needs.level})`, score: `${activeTeacher.breakdown.level}/20`, pct: (activeTeacher.breakdown.level / 20) * 100 },
    { label: `Availability overlap (${formatSummarySlots(needs)})`, score: `${activeTeacher.breakdown.availability}/10`, pct: (activeTeacher.breakdown.availability / 10) * 100 },
    {
      label: activeTeacher.rating ? `Student rating (${activeTeacher.rating} average)` : 'Student rating (new teacher neutral)',
      score: `${activeTeacher.breakdown.rating}/10`,
      pct: (activeTeacher.breakdown.rating / 10) * 100,
    },
  ];

  return (
    <main className="st-page">
      <StudentHeader user={user} activeTab="find" onTabChange={onTabChange} onSignOut={onSignOut} />
      <div className="st-shell st-profile-shell">
        <button type="button" className="st-back-link" onClick={onBack}>
          ← Back to matches
        </button>

        <div className="st-profile-grid">
          <section className="st-profile-main">
            <article className="st-card st-profile-hero">
              <TeacherAvatar teacher={activeTeacher} large />
              <div className="st-profile-identity">
                <div className="st-teacher-name-row">
                  <h1>{activeTeacher.name}</h1>
                  {activeTeacher.seedProfile && <span className="st-verified-pill">✓ Verified by admin</span>}
                </div>
                <p className="st-profile-sub">{activeTeacher.profileMeta || activeTeacher.detail}</p>
                <div className="st-profile-rating">
                  {activeTeacher.rating ? (
                    <>
                      <span className="st-star">★</span> <strong>{activeTeacher.rating}</strong> from {activeTeacher.reviews} reviews
                    </>
                  ) : (
                    <span>New teacher · No reviews yet</span>
                  )}
                </div>
              </div>
              <div className="st-score-badge big">
                <b>{activeTeacher.score}</b>
                <span>/100</span>
              </div>
            </article>

            <article className="st-card st-profile-card">
              <h2>About</h2>
              {activeTeacher.headline && <h3>{activeTeacher.headline}</h3>}
              <p className="st-about-copy">{activeTeacher.about}</p>
              {activeTeacher.qualification && <p className="st-about-copy">Qualification: {activeTeacher.qualification}</p>}
            </article>

            <article className="st-card st-profile-card">
              <h2>Why {activeTeacher.firstName === 'Anita' || activeTeacher.firstName === 'Sita' ? 'she' : 'he'} matches you</h2>
              <div className="st-match-bars">
                {matchBars.map(bar => (
                  <div className="st-bar-row" key={bar.label}>
                    <div className="st-bar-head">
                      <span>{bar.label}</span>
                      <b>{bar.score}</b>
                    </div>
                    <div className="st-bar-track">
                      <i style={{ width: `${bar.pct}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </article>

            <article className="st-card st-profile-card">
              <h2>Teaching expertise</h2>
              <div className="st-expertise-block">
                {!!activeTeacher.otherSubjects?.length && <p>Also teaches {activeTeacher.otherSubjects.join(', ')}</p>}
                <span className="st-expertise-label">Topics</span>
                <div className="st-expertise-pills">
                  {(activeTeacher.allTopics || activeTeacher.topics).map(topic => (
                    <span
                      key={topic}
                      className={topic.toLowerCase().includes(needs.topic.toLowerCase()) ? 'selected' : ''}
                    >
                      {topic}
                    </span>
                  ))}
                </div>
              </div>
              <div className="st-expertise-block">
                <span className="st-expertise-label">Education levels</span>
                <div className="st-expertise-pills">
                  {(activeTeacher.levels || ['Grade 9', 'Grade 10', 'Grade 11', 'Grade 12']).map(level => (
                    <span key={level} className={level === needs.level ? 'selected' : ''}>
                      {level}
                    </span>
                  ))}
                </div>
              </div>
            </article>

            <article className="st-card st-profile-card">
              <h2>Shared resources and quizzes</h2>
              <div className="st-resource-list">
                {(activeTeacher.resources || []).map(resource => (
                  <div className="st-resource-item" key={resource.title}>
                    <span className="st-resource-name">
                      <span className="st-resource-icon" aria-hidden="true">
                        {resource.kind === 'quiz' ? '☑' : '📄'}
                      </span>
                      {resource.title}
                    </span>
                    {activeTeacher.userId && resource.kind === 'doc'
                      ? <a className="st-resource-badge" href={'/api/materials/' + resource._id + '/file'}>Download</a>
                      : <span className="st-resource-badge">{activeTeacher.userId ? 'Open in Quizzes' : 'Sample material'}</span>}
                  </div>
                ))}
              </div>
            </article>
          </section>

          <aside className="st-card st-booking-card">
            <div className="st-booking-head">
              <strong>NPR {activeTeacher.rate}</strong>
              <span>per session</span>
            </div>

            <form onSubmit={sendRequest} className="st-booking-form">
              <fieldset className="st-field st-fieldset">
                <legend className="st-label">Choose a time</legend>
                <div className="st-slot-list">
                  {slots.length === 0 && <p>No session times are listed yet.</p>}
                  {slots.map(value => (
                    <label className={`st-slot-item ${slot === value ? 'selected' : ''}`} key={value}>
                      <input
                        type="radio"
                        name="slot"
                        checked={slot === value}
                        onChange={() => setSlot(value)}
                      />
                      <span>{value}</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <label className="st-field">
                <span className="st-label">Note for the teacher</span>
                <textarea
                  rows="3"
                  maxLength={500}
                  value={note}
                  onChange={event => setNote(event.target.value)}
                  placeholder="Share what you want to focus on in this session."
                />
              </label>

              <div className="st-booking-meta">
                <div>
                  <span>Mode</span>
                  {activeTeacher.modes.length > 1 ? (
                    <select
                      className="st-inline-mode-select"
                      value={mode}
                      onChange={event => setMode(event.target.value)}
                      aria-label="Session mode"
                    >
                      {activeTeacher.modes.map(item => (
                        <option key={item} value={item}>{item}</option>
                      ))}
                    </select>
                  ) : (
                    <strong>{mode}</strong>
                  )}
                </div>
                <div>
                  <span>Status after sending</span>
                  <strong className="amber">Pending teacher reply</strong>
                </div>
              </div>

              <button type="submit" className="st-btn-primary st-booking-submit" disabled={submitting || !slot}>
                {submitting ? 'Sending request…' : 'Send session request'}
              </button>

              <p className="st-booking-footnote">
                You only pay in NPR (eSewa or Khalti test environment) after {activeTeacher.name} accepts your request.
              </p>

              {message && (
                <div className={`st-booking-alert ${savedSuccess ? 'success' : 'error'}`} role="status">
                  {message}
                </div>
              )}
            </form>
          </aside>
        </div>
      </div>
    </main>
  );
}

export function StudentSessionsTab({ user, onFindTeacher, onSignOut, onTabChange, onCheckout, onManage, onRate }) {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadSessions = useCallback(async () => {
    try {
      const response = await fetch('/api/session-requests', { credentials: 'include' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Could not load your sessions.');
      setRequests(data.requests || []);
      setError('');
    } catch (reason) {
      setError(reason instanceof TypeError ? 'Could not reach the server.' : reason.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  return (
    <main className="st-page">
      <StudentHeader user={user} activeTab="sessions" onTabChange={onTabChange} onSignOut={onSignOut} />
      <div className="st-shell">
        <div className="st-results-header">
          <h1>My sessions</h1>
          <button type="button" className="st-btn-primary" onClick={onFindTeacher}>
            Find a teacher
          </button>
        </div>

        {error && <div className="st-booking-alert error">{error}</div>}

        <section className="st-card">
          {loading ? (
            <p className="st-muted-copy">Loading your session requests…</p>
          ) : requests.length === 0 ? (
            <div className="st-empty-card">
              <h2>No session requests yet</h2>
              <p>Complete your learning requirement and request a session with a matched teacher.</p>
              <button type="button" className="st-btn-primary" onClick={onFindTeacher}>
                Find a teacher
              </button>
            </div>
          ) : (
            <div className="st-session-list">
              {requests.map(item => (
                <article className="st-session-row" key={item._id}>
                  <div>
                    <div className="st-teacher-name-row">
                      <h3>{item.teacherName}</h3>
                      <span className={`st-status-badge status-${item.status}`}>
                        {item.status === 'pending' ? 'Pending teacher reply' : item.status}
                      </span>
                    </div>
                    <p className="st-teacher-subline">
                      {item.level} · {item.subject} · {item.topic} · {item.mode}
                    </p>
                    <p className="st-session-slot">Slot: {item.slot}</p>
                    {item.note && <p className="st-session-note">“{item.note}”</p>}
                    <div className="session-actions">{item.status === 'accepted' && onCheckout && <button type="button" className="st-btn-primary small session-pay-button" onClick={() => onCheckout(item)}>Continue to payment ↗</button>}{['pending','accepted'].includes(item.status) && onManage && <button type="button" className="st-btn-secondary small" onClick={() => onManage(item)}>Reschedule or cancel</button>}{item.status === 'accepted' && onRate && <button type="button" className="st-btn-secondary small" onClick={() => onRate(item)}>Rate session</button>}</div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

export function StudentQuizzesTab({ user, onFindTeacher, onSignOut, onTabChange }) {
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [answer, setAnswer] = useState('');
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/materials', { credentials: 'include', signal: controller.signal })
      .then(async response => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || 'Could not load learning materials.');
        setMaterials(data.materials || []);
      })
      .catch(reason => { if (reason.name !== 'AbortError') setError(reason.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, []);
  const start = quiz => { setSelected(quiz); setAnswer(''); setResult(null); setError(''); };
  const submit = async event => {
    event.preventDefault(); setBusy(true); setError('');
    try {
      const response = await fetch('/api/materials/' + selected._id + '/attempt', {
        method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answer }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Could not save your answer.');
      setResult(data.correct);
    } catch (reason) { setError(reason.message); }
    finally { setBusy(false); }
  };
  return <main className="st-page">
    <StudentHeader user={user} activeTab="quizzes" onTabChange={onTabChange} onSignOut={onSignOut}/>
    <div className="st-shell">
      <div className="st-results-header"><h1>Quizzes and resources</h1>
        <button className="st-btn-secondary" onClick={onFindTeacher}>Browse teachers</button>
      </div>
      {error && <p role="alert">{error}</p>}
      {selected ? <section className="st-card st-tab-card">
        <button className="back-link" onClick={() => setSelected(null)}>← All materials</button>
        <h2>{selected.title}</h2><p>{selected.question}</p>
        <form onSubmit={submit}>
          <label className="st-field"><span className="st-label">Your answer</span>
            <input required maxLength="500" value={answer} disabled={result !== null} onChange={event => setAnswer(event.target.value)}/>
          </label>
          {result === null && <button className="st-btn-primary" disabled={busy}>Submit answer</button>}
        </form>
        {result !== null && <p role="status">{result ? 'Correct! Your result was saved.' : 'Your answer was recorded. Try again to practice.'}</p>}
        {result !== null && <button className="st-btn-secondary" onClick={() => start(selected)}>Try again</button>}
      </section> : loading ? <p>Loading materials…</p> : materials.length === 0 ? <p>No teacher materials have been published yet.</p> :
        <div className="st-tab-grid">{materials.map(item => <article className="st-card st-tab-card" key={item._id}>
          <span className="st-resource-badge">{item.kind === 'quiz' ? 'Quiz' : 'Resource'}</span>
          <h2>{item.title}</h2><p>{item.topic}</p><small>Shared by {item.teacherName}</small>
          {item.kind === 'quiz' ? <button className="st-btn-primary small" onClick={() => start(item)}>Start quiz ↗</button> :
            <a className="st-btn-primary small" href={'/api/materials/' + item._id + '/file'}>Download resource ↗</a>}
        </article>)}</div>}
    </div>
  </main>;
}

export function StudentProgressTab({ user, needs, onFindTeacher, onSignOut, onTabChange }) {
  return (
    <main className="st-page">
      <StudentHeader user={user} activeTab="progress" onTabChange={onTabChange} onSignOut={onSignOut} />
      <div className="st-shell">
        <div className="st-results-header">
          <h1>Progress</h1>
          <button type="button" className="st-btn-primary" onClick={onFindTeacher}>
            Book a session
          </button>
        </div>
        <div className="st-tab-grid">
          <article className="st-card st-tab-card">
            <span className="st-step-kicker">Current focus</span>
            <h2>{needs.subject} — {needs.topic}</h2>
            <p>{needs.level} · Preferred mode: {needs.mode}</p>
            <small>Free slots: {formatSummarySlots(needs)}</small>
          </article>
          <article className="st-card st-tab-card">
            <span className="st-step-kicker">Learning milestones</span>
            <h2>Ready for your first session</h2>
            <p>Once your teacher accepts a session request, completed lessons and quiz scores will be tracked here.</p>
          </article>
        </div>
      </div>
    </main>
  );
}

export { teachers };
