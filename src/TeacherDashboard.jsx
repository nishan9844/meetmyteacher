import React, { useCallback, useEffect, useState } from 'react';
import { TeacherProfileSetupPage, TeacherResourcesPage } from './TeacherWorkspacePages.jsx';

const teacherLinks = ['Dashboard', 'Requests', 'Availability', 'Resources and quizzes', 'My profile'];

function TeacherAccountStatus({ user, onSignOut }) {
  const rejected = user.verificationStatus === 'rejected';
  return <main className="teacher-dashboard"><header className="teacher-topbar"><a className="brand" href="/dashboard"><span className="brand-mark">m</span><span>Meet My Teacher<span className="brand-dot">.</span></span></a><div className="teacher-account"><span className="teacher-account-avatar">{user.name.slice(0, 1).toUpperCase()}</span><span>{user.name}</span><button onClick={onSignOut}>Sign out</button></div></header>
    <div className="teacher-dashboard-shell"><section className="teacher-welcome"><div><span className="eyebrow"><span className="eyebrow-dot"/> TEACHER ACCOUNT · {rejected ? 'NOT APPROVED' : 'PENDING REVIEW'}</span><h1>{rejected ? <>Your application was <em>not approved.</em></> : <>Your account is <em>pending review.</em></>}</h1><p>{rejected ? 'An administrator has reviewed your teacher application. Contact platform support if you need more details or want to ask for a new review.' : 'Thanks for registering as a teacher. An administrator will review your profile. Teaching features and your public profile become available after approval.'}</p></div></section>
      <section className="teacher-panel"><span className="teacher-section-kicker">WHAT HAPPENS NEXT</span><p>{rejected ? 'You can still sign in, but teaching tools are disabled. Contact platform support to request another review.' : 'Once an administrator approves your account, you can manage session requests, publish resources and quizzes, and appear in student search results.'}</p></section></div></main>;
}

export default function TeacherDashboard({ user, onSignOut }) {
  if (user.verificationStatus !== 'approved') return <TeacherAccountStatus user={user} onSignOut={onSignOut} />;
  return <ApprovedTeacherDashboard user={user} onSignOut={onSignOut} />;
}

function ApprovedTeacherDashboard({ user, onSignOut }) {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyRequest, setBusyRequest] = useState('');
  const [days, setDays] = useState(() => {
    try { return JSON.parse(localStorage.getItem(`mmt-availability:${user.email}`)) || ['Mon', 'Wed', 'Fri']; } catch { return ['Mon', 'Wed', 'Fri']; }
  });
  const [availabilitySaved, setAvailabilitySaved] = useState(false);
  const [workspaceView, setWorkspaceView] = useState('dashboard');
  const firstName = user.name.trim().split(/\s+/)[0];

  const loadRequests = useCallback(async () => {
    try {
      const response = await fetch('/api/session-requests/inbox', { credentials: 'include' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Could not load your session requests.');
      setRequests(data.requests || []);
      setError('');
    } catch (reason) {
      setError(reason instanceof TypeError ? 'Could not reach the server. Start the API and try again.' : reason.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadRequests(); }, [loadRequests]);

  const updateRequest = async (requestId, status) => {
    setBusyRequest(requestId);
    setError('');
    try {
      const response = await fetch(`/api/session-requests/${requestId}`, {
        method: 'PATCH', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Could not update this request.');
      setRequests(current => current.map(item => item._id === requestId ? { ...item, status: data.request.status } : item));
    } catch (reason) {
      setError(reason instanceof TypeError ? 'Could not reach the server. Please try again.' : reason.message);
    } finally {
      setBusyRequest('');
    }
  };

  const pendingCount = requests.filter(item => item.status === 'pending').length;
  const confirmedCount = requests.filter(item => item.status === 'accepted').length;
  const studentsCount = new Set(requests.filter(item => item.status === 'accepted').map(item => item.student?._id).filter(Boolean)).size;
  const toggleDay = day => { setDays(current => current.includes(day) ? current.filter(value => value !== day) : [...current, day]); setAvailabilitySaved(false); };

  if (workspaceView === 'profile') return <TeacherProfileSetupPage user={user} onBack={() => setWorkspaceView('dashboard')} onSignOut={onSignOut}/>;
  if (workspaceView === 'resources') return <TeacherResourcesPage user={user} onBack={() => setWorkspaceView('dashboard')} onSignOut={onSignOut}/>;

  return <main className="teacher-dashboard" id="teacher-dashboard">
    <header className="teacher-topbar"><a className="brand" href="/dashboard"><span className="brand-mark">m</span><span>Meet My Teacher<span className="brand-dot">.</span></span></a><nav aria-label="Teacher dashboard navigation">{teacherLinks.map((label, index) => <button key={label} className={index === 0 ? 'active' : ''} onClick={() => { if (label === 'Resources and quizzes') setWorkspaceView('resources'); else if (label === 'My profile') setWorkspaceView('profile'); else document.getElementById(index === 1 ? 'teacher-requests' : index === 2 ? 'teacher-availability' : 'teacher-dashboard')?.scrollIntoView({ behavior: 'smooth' }); }}>{label}</button>)}</nav><div className="teacher-account"><span className="teacher-account-avatar">{user.name.slice(0, 1).toUpperCase()}</span><span>{user.name}</span><button onClick={onSignOut}>Sign out</button></div></header>
    <div className="teacher-dashboard-shell"><section className="teacher-welcome"><div><span className="eyebrow"><span className="eyebrow-dot"/> TEACHER WORKSPACE</span><h1>Good morning, <em>{firstName}.</em></h1><p>Here’s what’s happening in your teaching space today.</p></div><button className="teacher-profile-button" onClick={() => document.getElementById('teacher-my-profile')?.scrollIntoView({ behavior: 'smooth' })}>View my profile <span>↗</span></button></section>
      {error && <div className="teacher-error" role="alert">{error}</div>}
      <section className="teacher-stats" aria-label="Teaching overview"><article><span className="teacher-stat-icon">⌑</span><div><b>{pendingCount}</b><span>Pending requests</span></div></article><article><span className="teacher-stat-icon">◷</span><div><b>{confirmedCount}</b><span>Confirmed sessions</span></div></article><article><span className="teacher-stat-icon">♙</span><div><b>{studentsCount}</b><span>Active students</span></div></article><article><span className="teacher-stat-icon">★</span><div><b>{requests.length ? '5.0' : '—'}</b><span>Student rating</span></div></article></section>
      <div className="teacher-dashboard-grid"><section className="teacher-panel request-panel" id="teacher-requests"><div className="teacher-panel-heading"><div><span className="teacher-section-kicker">YOUR INBOX</span><h2>Session requests <span className="teacher-count">{pendingCount}</span></h2></div><button onClick={loadRequests} disabled={loading}>↻ Refresh</button></div>
        {loading ? <div className="teacher-empty">Loading your requests…</div> : requests.length === 0 ? <div className="teacher-empty"><span className="empty-illustration">✳</span><h3>No requests yet</h3><p>When a student requests a session with you, it will appear here for you to review.</p></div> : <div className="teacher-request-list">{requests.map(item => <article className="teacher-request" key={item._id}><div className="request-student-avatar">{item.student?.name?.slice(0, 1).toUpperCase() || 'S'}</div><div className="request-details"><div className="request-title"><h3>{item.student?.name || 'Student'}</h3><span className={`request-status status-${item.status}`}>{item.status}</span></div><p>{item.level} · {item.subject} · {item.topic}</p><div className="request-tags"><span>{item.mode}</span><span>{item.slot}</span></div>{item.note && <p className="student-note">“{item.note}”</p>}</div>{item.status === 'pending' && <div className="request-actions"><button disabled={busyRequest === item._id} onClick={() => updateRequest(item._id, 'accepted')}>Accept</button><button disabled={busyRequest === item._id} onClick={() => updateRequest(item._id, 'declined')}>Decline</button></div>}</article>)}</div>}
      </section>
      <aside className="teacher-side-column"><section className="teacher-panel teacher-availability" id="teacher-availability"><div className="teacher-panel-heading"><div><span className="teacher-section-kicker">KEEP YOUR CALENDAR CURRENT</span><h2>Availability</h2></div><span className="availability-dot">●</span></div><p>Choose the days students can request a session.</p><div className="teacher-day-picker">{['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => <button className={days.includes(day) ? 'selected' : ''} key={day} onClick={() => toggleDay(day)}>{day.slice(0, 1)}</button>)}</div><div className="availability-selected">Available {days.length ? days.join(', ') : 'days not selected'}</div><label className="teacher-time-field"><span>Typical hours</span><select defaultValue="4:00 PM – 8:00 PM"><option>8:00 AM – 12:00 PM</option><option>12:00 PM – 4:00 PM</option><option>4:00 PM – 8:00 PM</option><option>Flexible hours</option></select></label><button className="teacher-save-availability" onClick={() => { localStorage.setItem(`mmt-availability:${user.email}`, JSON.stringify(days)); setAvailabilitySaved(true); }}>{availabilitySaved ? 'Availability saved ✓' : 'Save availability'}</button><small>Saved on this device.</small></section>
        <section className="teacher-panel teacher-profile-mini" id="teacher-my-profile"><span className="teacher-section-kicker">YOUR PUBLIC PROFILE</span><div className="teacher-mini-person"><span className="teacher-mini-avatar">{user.name.slice(0, 1).toUpperCase()}</span><div><h2>{user.name}</h2><p>Teacher profile</p></div></div><div className="profile-setup-progress"><span><b>Profile setup</b><b>40%</b></span><i><em/></i></div><p>Add your subjects, experience, and qualifications so the right students can find you.</p><button onClick={() => setWorkspaceView('profile')}>Complete your profile <span>↗</span></button></section></aside>
      <section className="teacher-panel teacher-tools-panel" id="teacher-resources-and-quizzes"><div className="teacher-panel-heading"><div><span className="teacher-section-kicker">GIVE STUDENTS MORE TO WORK WITH</span><h2>Resources and quizzes</h2></div><span className="teacher-tools-spark">✳</span></div><div className="teacher-tool-cards"><article><span>↥</span><div><h3>Share a learning resource</h3><p>Upload notes, worksheets, and study guides for your students.</p></div><button onClick={() => setWorkspaceView('resources')}>Add resource ↗</button></article><article><span>✓</span><div><h3>Create a quick quiz</h3><p>Check understanding with a short topic quiz.</p></div><button onClick={() => setWorkspaceView('resources')}>Create quiz ↗</button></article></div></section>
    </div></div>
  </main>;
}
