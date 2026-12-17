import React, { useState } from 'react';

const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const teachers = [
  { id: 'prakash-thapa', name: 'Prakash Thapa', initials: 'PT', subject: 'Mathematics', detail: 'Grade 9 to 12 · 6 years experience', topics: ['Trigonometry', 'Algebra', 'Coordinate geometry'], rate: 700, rating: '4.9', score: 98, availability: 'Mon, Wed · 4–7 PM', mode: 'Online' },
  { id: 'sita-rai', name: 'Sita Rai', initials: 'SR', subject: 'Mathematics', detail: 'Grade 8 to 12 · 4 years experience', topics: ['Trigonometry', 'Algebra', 'Statistics'], rate: 850, rating: '4.8', score: 95, availability: 'Tue, Thu · 5–8 PM', mode: 'Online' },
  { id: 'anita-gurung', name: 'Anita Gurung', initials: 'AG', subject: 'Mathematics', detail: 'Grade 9 to 10 · 5 years experience', topics: ['Trigonometry', 'Geometry', 'Arithmetic'], rate: 600, rating: '4.9', score: 84, availability: 'Wed, Fri · 3–6 PM', mode: 'Physical' },
  { id: 'rohan-karki', name: 'Rohan Karki', initials: 'RK', subject: 'Mathematics · Physics', detail: 'Grade 9 to 12 · 3 years experience', topics: ['Trigonometry', 'Algebra', 'Physics'], rate: 550, rating: '4.7', score: 81, availability: 'Sat, Sun · 10 AM–1 PM', mode: 'Online' },
];

function AppBrand() {
  return <a className="brand" href="/" onClick={event => { event.preventDefault(); window.location.assign('/'); }}><span className="brand-mark">m</span><span>Meet My Teacher<span className="brand-dot">.</span></span></a>;
}

function AppHeader({ user, active, onSignOut }) {
  return <header className="product-nav"><AppBrand/><nav aria-label="Main navigation">
    <a className={active === 'find' ? 'active' : ''} href="/requirements">Find a teacher</a><a href="/dashboard#sessions">My sessions</a><a href="/dashboard#quizzes">Quizzes</a><a href="/dashboard#progress">Progress</a>
  </nav><div className="product-user"><span className="product-avatar">{user?.name?.slice(0, 1).toUpperCase() || 'A'}</span><span>{user?.name || 'Aarav Sharma'}</span><button onClick={onSignOut}>Sign out</button></div></header>;
}

function StepHeader({ step, title, description }) {
  return <div className="flow-heading"><span className="flow-kicker">STEP {step} OF 2 · YOUR REQUIREMENT</span><h1>{title}</h1>{description && <p>{description}</p>}</div>;
}

function RequirementAside({ needs }) {
  return <aside className="requirement-aside"><section className="flow-card requirement-summary"><span className="aside-kicker">YOUR REQUIREMENT</span><h2>{needs.level || 'Choose a level'}</h2><dl><div><dt>Subject</dt><dd>{needs.subject || 'Not selected'}</dd></div><div><dt>Specific topic</dt><dd>{needs.topic || 'Not selected'}</dd></div><div><dt>Mode</dt><dd>{needs.mode}</dd></div><div><dt>Free slots</dt><dd>{needs.days?.length ? `${needs.days.join(', ')} · ${needs.startTime || 'Choose a time'}` : 'Choose your availability'}</dd></div></dl></section><section className="flow-card how-match"><h2>✳ &nbsp;How we match you</h2><p>Every teacher is ranked for your needs, not just their subject.</p><div><span>Subject match</span><b>30 pts</b></div><div><span>Topic expertise</span><b>30 pts</b></div><div><span>Education level</span><b>20 pts</b></div><div><span>Availability overlap</span><b>10 pts</b></div><div><span>Student ratings</span><b>10 pts</b></div></section></aside>;
}

export function LearningRequirementPage({ user, needs, setNeeds, onContinue, onCancel, onSignOut }) {
  const update = (key, value) => setNeeds(previous => ({ ...previous, [key]: value }));
  const toggleDay = day => update('days', needs.days.includes(day) ? needs.days.filter(item => item !== day) : [...needs.days, day]);
  const submit = event => { event.preventDefault(); onContinue(); };
  return <main className="product-page"><AppHeader user={user} active="find" onSignOut={onSignOut}/><div className="flow-shell"><StepHeader step="1" title="What do you need help with?" description="A few details help us find the teacher who fits your learning goals."/><div className="flow-columns"><form className="flow-card requirement-form" onSubmit={submit}>
      <label className="flow-field"><span>Education level</span><div className="choice-row levels">{['Grade 8', 'Grade 9', 'Grade 10', 'Grade 11', 'Grade 12', 'Bachelor'].map(level => <button type="button" className={needs.level === level ? 'selected' : ''} key={level} onClick={() => update('level', level)}>{level}</button>)}</div></label>
      <div className="flow-field-pair"><label className="flow-field"><span>Subject</span><select value={needs.subject} onChange={event => update('subject', event.target.value)}><option>Mathematics</option><option>Science</option><option>Physics</option><option>Chemistry</option><option>English</option><option>Computer science</option></select></label><label className="flow-field"><span>Specific topic</span><select value={needs.topic} onChange={event => update('topic', event.target.value)}><option>Trigonometry</option><option>Algebra</option><option>Geometry</option><option>Statistics</option><option>Calculus</option><option>Mechanics</option></select></label></div>
      <label className="flow-field"><span>What is the difficulty or your learning goal?</span><textarea value={needs.goal} onChange={event => update('goal', event.target.value)} placeholder="Tell us what feels tricky and what you want to understand better." rows="3"/></label>
      <fieldset className="flow-field"><legend>Preferred mode</legend><div className="mode-options"><button type="button" className={needs.mode === 'Online' ? 'selected' : ''} onClick={() => update('mode', 'Online')}><span>▣</span><span><b>Online</b><small>Live 1:1 video sessions with a teacher</small></span></button><button type="button" className={needs.mode === 'Physical' ? 'selected' : ''} onClick={() => update('mode', 'Physical')}><span>⌖</span><span><b>Physical</b><small>Meet in person at an agreed location</small></span></button></div></fieldset>
      <fieldset className="flow-field"><legend>When are you free?</legend><div className="choice-row days">{days.map(day => <button type="button" className={needs.days.includes(day) ? 'selected' : ''} key={day} onClick={() => toggleDay(day)}>{day}</button>)}</div><div className="flow-field-pair"><label className="flow-field"><span>From</span><input type="time" value={needs.startTime} onChange={event => update('startTime', event.target.value)}/></label><label className="flow-field"><span>Until</span><input type="time" value={needs.endTime} onChange={event => update('endTime', event.target.value)}/></label></div></fieldset>
      <div className="flow-actions"><button className="flow-primary" type="submit">Find matching teachers <span>↗</span></button><button className="flow-secondary" type="button" onClick={onCancel}>Cancel</button></div>
    </form><RequirementAside needs={needs}/></div></div></main>;
}

function TeacherAvatar({ teacher, large = false }) {
  return <span className={`teacher-photo ${large ? 'large' : ''} avatar-${teacher.initials.toLowerCase()}`}>{teacher.initials}</span>;
}

function TeacherCard({ teacher, onProfile }) {
  return <article className="teacher-result-card"><TeacherAvatar teacher={teacher}/><div className="teacher-summary"><div className="teacher-name-line"><h2>{teacher.name}</h2><span className="verified">✓ Verified</span></div><p>{teacher.subject} · {teacher.detail}</p><div className="topic-tags">{teacher.topics.map(topic => <span key={topic}>{topic}</span>)}</div><p className="teacher-reason"><b>Why this match:</b> {teacher.topics[0]} expertise · Grade 10 experience</p><div className="teacher-meta"><span>◷ {teacher.availability}</span><span>◉ {teacher.mode}</span><span>★ {teacher.rating} rating</span></div></div><div className="teacher-actions"><div className="match-badge"><b>{teacher.score}</b><span>/100</span></div><strong className="teacher-rate">NPR {teacher.rate}<small> / session</small></strong><button className="flow-primary small" onClick={() => onProfile(teacher)}>Request session</button><button className="flow-secondary small" onClick={() => onProfile(teacher)}>View profile</button></div></article>;
}

export function RecommendedTeachersPage({ user, needs, onProfile, onBack, onSignOut }) {
  const [mode, setMode] = useState('Any mode');
  const [maxPrice, setMaxPrice] = useState(1500);
  const [minRating, setMinRating] = useState('Any rating');
  const [nextWeek, setNextWeek] = useState(true);
  const [sortBy, setSortBy] = useState('Best match');
  const filtered = teachers.filter(teacher => teacher.rate <= Number(maxPrice) && (mode === 'Any mode' || teacher.mode === mode) && (minRating === 'Any rating' || Number(teacher.rating) >= Number(minRating)) && (!nextWeek || teacher.availability));
  const ordered = [...filtered].sort((a, b) => sortBy === 'Price: low to high' ? a.rate - b.rate : sortBy === 'Highest rated' ? Number(b.rating) - Number(a.rating) : b.score - a.score);
  return <main className="product-page"><AppHeader user={user} active="find" onSignOut={onSignOut}/><div className="results-shell"><div className="results-topline"><button className="back-link" onClick={onBack}>← Edit requirement</button><label>Sort by <select value={sortBy} onChange={event => setSortBy(event.target.value)}><option>Best match</option><option>Price: low to high</option><option>Highest rated</option></select></label></div><StepHeader step="2" title={`${filtered.length} teachers match your requirement`} description={`${needs.level} · ${needs.subject} · ${needs.topic} · ${needs.mode}`}/><div className="results-layout"><aside className="flow-card filter-panel"><h2>Filters</h2><div className="filter-group"><b>Mode</b><label><input type="radio" name="mode" checked={mode === 'Any mode'} onChange={() => setMode('Any mode')}/> Any mode</label><label><input type="radio" name="mode" checked={mode === 'Online'} onChange={() => setMode('Online')}/> Online</label><label><input type="radio" name="mode" checked={mode === 'Physical'} onChange={() => setMode('Physical')}/> Physical</label></div><div className="filter-group"><label htmlFor="max-price"><b>Max price</b><span>NPR {maxPrice}</span></label><input id="max-price" type="range" min="300" max="1500" step="50" value={maxPrice} onChange={event => setMaxPrice(event.target.value)}/><div className="range-caption"><span>NPR 300</span><span>NPR 1,500</span></div></div><div className="filter-group"><b>Rating</b>{['Any rating', '4.5+', '4.0+'].map(value => <label key={value}><input type="radio" name="rating" checked={minRating === value} onChange={() => setMinRating(value)}/>{value === 'Any rating' ? value : `★ ${value}`}</label>)}</div><div className="filter-group"><label className="check-filter"><input type="checkbox" checked={nextWeek} onChange={event => setNextWeek(event.target.checked)}/> Has a slot in the next 7 days</label></div><button className="clear-filter" onClick={() => { setMode('Any mode'); setMaxPrice(1500); setMinRating('Any rating'); setNextWeek(false); }}>Clear filters</button></aside><section className="teacher-list" aria-label="Recommended teachers">{ordered.map(teacher => <TeacherCard key={teacher.id} teacher={teacher} onProfile={onProfile}/>)}{!filtered.length && <div className="flow-card empty-results"><h2>No teachers match these filters</h2><p>Try a higher price range or a different mode.</p></div>}</section></div></div></main>;
}

export function TeacherProfilePage({ user, teacher, needs, onBack, onSignOut }) {
  const [slot, setSlot] = useState('Mon · 7 Dec · 5:00 PM');
  const [mode, setMode] = useState(needs.mode === 'Physical' ? 'Physical' : 'Online');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const activeTeacher = teacher || teachers[0];
  async function sendRequest(event) {
    event.preventDefault(); setMessage(''); setSubmitting(true);
    try {
      const response = await fetch('/api/session-requests', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ teacherSlug: activeTeacher.id, teacherName: activeTeacher.name, subject: needs.subject, topic: needs.topic, level: needs.level, mode, slot, note }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Could not send your session request.');
      setMessage('Your session request was saved as pending.');
    } catch (error) { setMessage(error instanceof TypeError ? 'Could not reach the server. Please try again.' : error.message); }
    finally { setSubmitting(false); }
  }
  return <main className="product-page"><AppHeader user={user} active="find" onSignOut={onSignOut}/><div className="profile-shell"><button className="back-link" onClick={onBack}>← Back to matches</button><div className="profile-grid"><section className="profile-main"><article className="flow-card profile-intro"><TeacherAvatar teacher={activeTeacher} large/><div className="profile-title"><h1>{activeTeacher.name} <span className="verified">✓ Verified</span></h1><p>{activeTeacher.subject} teacher · {activeTeacher.detail}</p><div className="topic-tags">{activeTeacher.topics.map(topic => <span key={topic}>{topic}</span>)}</div></div><div className="match-badge big"><b>{activeTeacher.score}</b><span>/100</span></div></article><article className="flow-card profile-section"><h2>About</h2><p>I am a dedicated mathematics teacher with experience helping students build strong foundations and confidence. I tailor each lesson to the learner’s goals, explain difficult ideas in clear steps, and use practice problems to make progress visible.</p><p className="profile-caption">✓ Verified teacher · Profile and qualifications reviewed</p></article><article className="flow-card profile-section"><h2>Why this match suits you</h2><p>Recommended for {needs.level} {needs.subject} and your focus on {needs.topic}.</p><div className="match-reasons"><MatchReason label="Topic expertise" score="30/30" width="100%"/><MatchReason label="Education level" score="20/20" width="100%"/><MatchReason label="Availability overlap" score="10/10" width="100%"/><MatchReason label="Student ratings" score="10/10" width="94%"/></div></article><article className="flow-card profile-section"><h2>Teaching expertise</h2><div className="expertise-line"><b>Topics</b><span className="topic-tags">{activeTeacher.topics.map(topic => <em key={topic}>{topic}</em>)}</span></div><div className="expertise-line"><b>Education levels</b><span className="topic-tags"><em>Grade 9</em><em>Grade 10</em><em>Grade 11</em><em>Grade 12</em></span></div></article><article className="flow-card profile-section"><h2>Shared resources and quizzes</h2><ResourceRow title="Trigonometric Ratios Formula Sheet (PDF)"/><ResourceRow title="Height and Distance Practice Quiz (10 questions)"/><ResourceRow title="SEE Past Paper Trigonometry Set (PDF)"/></article></section><aside className="flow-card booking-panel"><div className="booking-price"><b>NPR {activeTeacher.rate}</b><span>per session</span></div><form onSubmit={sendRequest}><fieldset className="flow-field"><legend>Choose a time</legend>{['Mon · 7 Dec · 5:00 PM', 'Wed · 9 Dec · 6:00 PM', 'Wed · 9 Dec · 7:00 PM'].map(value => <label className="slot-option" key={value}><input type="radio" name="slot" checked={slot === value} onChange={() => setSlot(value)}/>{value}</label>)}</fieldset><label className="flow-field"><span>Note for the teacher</span><textarea value={note} onChange={event => setNote(event.target.value)} maxLength="500" placeholder="Tell them what you would like to work on." rows="3"/></label><fieldset className="flow-field"><legend>Mode</legend><div className="booking-modes"><label><input type="radio" name="bookingMode" checked={mode === 'Online'} onChange={() => setMode('Online')}/> Online</label><label><input type="radio" name="bookingMode" checked={mode === 'Physical'} onChange={() => setMode('Physical')}/> Physical</label></div></fieldset><button className="flow-primary booking-submit" type="submit" disabled={submitting}>{submitting ? 'Sending request…' : 'Send session request'} <span>↗</span></button><small className="booking-footnote">This is a request; the teacher will confirm the session.</small>{message && <div className={`booking-message ${message.startsWith('Your session') ? 'success' : ''}`} role="status">{message}</div>}</form></aside></div></div></main>;
}

function MatchReason({ label, score, width }) { return <div className="reason-row"><div><span>{label}</span><b>{score}</b></div><span className="reason-track"><i style={{ width }}/></span></div>; }
function ResourceRow({ title }) { return <div className="resource-row"><span>♧ &nbsp;{title}</span><button>Available after booking</button></div>; }

export { teachers };
