import React, { useEffect, useState } from 'react';
import AdminDashboard from './AdminDashboard.jsx';
import TeacherDashboard from './TeacherDashboard.jsx';
import SubjectPicker, { selectionProblem, toSubjectsPayload } from './SubjectPicker.jsx';
import { VerifyEmailPage, ForgotPasswordPage, ResetPasswordPage } from './EmailAuthPages.jsx';
import { StudentHomePage, QuizAttemptPage, QuizResultPage, PaymentCheckoutPage, PaymentReceiptPage } from './LearningFlowPages.jsx';
import { AssessmentPassedPage, CertificatePage, NotificationsPage, RateSessionPage, SessionManagePage } from './StudentMorePages.jsx';
import {
  LearningRequirementPage,
  RecommendedTeachersPage,
  StudentProgressTab,
  StudentQuizzesTab,
  StudentSessionsTab,
  TeacherProfilePage,
  teachers,
} from './DiscoveryPages.jsx';

const API_URL = import.meta.env.VITE_API_URL || '';

function pageFromPath(path) {
  if (path === '/signin') return 'signin';
  if (path === '/signup') return 'signup';
  if (path === '/verify-email') return 'verifyEmail';
  if (path === '/forgot-password') return 'forgotPassword';
  if (path === '/reset-password') return 'resetPassword';
  if (path === '/admin/login') return 'adminSignin';
  if (path === '/dashboard') return 'dashboard';
  if (path === '/admin') return 'admin';
  if (path === '/requirements') return 'requirements';
  if (path === '/teachers') return 'teachers';
  if (path === '/teacher-profile') return 'teacherProfile';
  if (path === '/quiz/attempt') return 'quizAttempt';
  if (path === '/quiz/result') return 'quizResult';
  if (path === '/payment/checkout') return 'checkout';
  if (path === '/payment/receipt') return 'receipt';
  if (path === '/sessions/manage') return 'manageSession';
  if (path === '/notifications') return 'notifications';
  if (path === '/sessions/rate') return 'rateSession';
  if (path === '/assessment/passed') return 'assessmentPassed';
  if (path === '/certificate/verify') return 'certificate';
  return 'home';
}

function pathForPage(page) {
  return ({ signin: '/signin', signup: '/signup', verifyEmail: '/verify-email', forgotPassword: '/forgot-password', resetPassword: '/reset-password', adminSignin: '/admin/login', dashboard: '/dashboard', admin: '/admin', requirements: '/requirements', teachers: '/teachers', teacherProfile: '/teacher-profile', quizAttempt: '/quiz/attempt', quizResult: '/quiz/result', checkout: '/payment/checkout', receipt: '/payment/receipt', manageSession: '/sessions/manage', notifications: '/notifications', rateSession: '/sessions/rate', assessmentPassed: '/assessment/passed', certificate: '/certificate/verify' })[page] || '/';
}

const protectedPages = ['dashboard', 'admin', 'requirements', 'teachers', 'teacherProfile', 'quizAttempt', 'quizResult', 'checkout', 'receipt', 'manageSession', 'notifications', 'rateSession', 'assessmentPassed', 'certificate'];

function Brand({ light = false }) {
  return <a className={`brand ${light ? 'brand-light' : ''}`} href="#home" onClick={e => e.preventDefault()}><span className="brand-mark">m</span><span>meet my teacher<span className="brand-dot">.</span></span></a>;
}

function Button({ children, onClick, variant = 'primary', type = 'button' }) {
  return <button className={`btn ${variant}`} type={type} onClick={onClick}>{children}</button>;
}

export default function App() {
  const [page, setPage] = useState(() => pageFromPath(window.location.pathname));
  const [authMode, setAuthMode] = useState('student');
  const [message, setMessage] = useState('');
  const [currentUser, setCurrentUser] = useState(null);
  const [checkingSession, setCheckingSession] = useState(protectedPages.includes(page));
  const [learningNeeds, setLearningNeeds] = useState({ level: 'Grade 10', subject: 'Mathematics', topic: 'Trigonometry', subjectId: '', topicId: '', goal: '', mode: 'Online', days: ['Mon', 'Wed'], startTime: '16:00', endTime: '19:00' });
  const [selectedTeacher, setSelectedTeacher] = useState(teachers[0]);
  const [teacherProfiles, setTeacherProfiles] = useState(teachers);
  const [studentTab, setStudentTab] = useState('home');
  const [quizScore, setQuizScore] = useState(null);
  const [quizAnswers, setQuizAnswers] = useState({});
  const [selectedSession, setSelectedSession] = useState(null);
  const [pendingEmail, setPendingEmail] = useState(() => sessionStorage.getItem('mmt_pending_email') || '');
  const [pendingRole, setPendingRole] = useState(() => sessionStorage.getItem('mmt_pending_role') || 'student');
  const [pendingRetryAt, setPendingRetryAt] = useState(() => Number(sessionStorage.getItem('mmt_pending_retry') || 0));

  const go = (next, mode = 'student', replace = false) => {
    setMessage('');
    setAuthMode(mode);
    setPage(next);
    const path = pathForPage(next);
    if (window.location.pathname !== path) {
      window.history[replace ? 'replaceState' : 'pushState']({}, '', path);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Keeps the email while the user verifies it or resets the password, even after a page refresh.
  const rememberEmail = (email, role, retrySeconds = 0) => {
    setPendingEmail(email);
    setPendingRole(role);
    sessionStorage.setItem('mmt_pending_email', email);
    sessionStorage.setItem('mmt_pending_role', role);
    const at = retrySeconds > 0 ? Date.now() + retrySeconds * 1000 : 0;
    setPendingRetryAt(at);
    sessionStorage.setItem('mmt_pending_retry', String(at));
  };
  const startVerification = (email, role, retrySeconds = 60) => {
    rememberEmail(email, role, retrySeconds);
    go('verifyEmail', role, true);
  };

  useEffect(() => {
    const handlePopState = () => setPage(pageFromPath(window.location.pathname));
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    if (!protectedPages.includes(page)) return;
    if (currentUser) {
      if (page === 'admin' && currentUser.role !== 'admin') go('dashboard', 'student', true);
      if (page === 'dashboard' && currentUser.role === 'admin') go('admin', 'student', true);
      if (['requirements', 'teachers', 'teacherProfile', 'quizAttempt', 'quizResult', 'checkout', 'receipt', 'manageSession', 'notifications', 'rateSession', 'assessmentPassed', 'certificate'].includes(page) && currentUser.role !== 'student') go('dashboard', 'teacher', true);
      return;
    }
    let active = true;
    setCheckingSession(true);
    fetch(`${API_URL}/api/auth/me`, { credentials: 'include' })
      .then(async response => {
        if (!response.ok) throw new Error('not signed in');
        return response.json();
      })
      .then(data => {
        if (!active) return;
        setCurrentUser(data.user);
        if (page === 'admin' && data.user.role !== 'admin') go('dashboard', 'student', true);
        if (page === 'dashboard' && data.user.role === 'admin') go('admin', 'student', true);
      })
      .catch(() => { if (active) go(page === 'admin' ? 'adminSignin' : 'signin', 'student', true); })
      .finally(() => { if (active) setCheckingSession(false); });
    return () => { active = false; };
  }, [page, currentUser]);

  useEffect(() => {
    if (currentUser?.role !== 'student') return undefined;
    let active = true;
    fetch(`${API_URL}/api/teachers`, { credentials: 'include' })
      .then(async response => {
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.message || 'Could not load teacher profiles.');
        return payload.teachers || [];
      })
      .then(profiles => {
        if (!active || !profiles.length) return;
        setTeacherProfiles(profiles);
        setSelectedTeacher(previous => profiles.find(item => item.id === previous.id) || profiles[0]);
      })
      .catch(error => { if (active) console.warn('Teacher profiles unavailable; using the built-in preview list.', error.message); });
    return () => { active = false; };
  }, [currentUser]);

  const signOut = async () => {
    try { await fetch(`${API_URL}/api/auth/signout`, { method: 'POST', credentials: 'include' }); } finally {
      setCurrentUser(null);
      go('home', 'student', true);
    }
  };

  const handleStudentTab = tab => {
    setStudentTab(tab);
    if (tab === 'notifications') { go('notifications'); return; }
    if (tab === 'find') {
      go('requirements');
    } else {
      go('dashboard');
    }
  };

  if (page === 'verifyEmail') {
    return <VerifyEmailPage email={pendingEmail} role={pendingRole} retryAt={pendingRetryAt} go={go} onVerified={(email, role) => go('signin', role, true)} onResend={seconds => {
      const at = Date.now() + seconds * 1000;
      setPendingRetryAt(at);
      sessionStorage.setItem('mmt_pending_retry', String(at));
    }} />;
  }
  if (page === 'forgotPassword') {
    return <ForgotPasswordPage mode={authMode} go={go} defaultEmail={pendingEmail} onCodeSent={email => { rememberEmail(email, authMode, 0); go('resetPassword', authMode, true); }} />;
  }
  if (page === 'resetPassword') {
    return <ResetPasswordPage email={pendingEmail} mode={authMode} go={go} onDone={() => go('signin', authMode, true)} />;
  }
  if (page === 'signin' || page === 'signup' || page === 'adminSignin') {
    return <AuthPage page={page} mode={authMode} setMode={setAuthMode} go={go} message={message} setMessage={setMessage} onAuthenticated={user => { setCurrentUser(user); go(user.role === 'admin' ? 'admin' : 'dashboard'); }} onNeedsVerification={startVerification} />;
  }
  if (page === 'admin') {
    if (checkingSession || !currentUser) return <main className="dashboard-loading" aria-live="polite">Opening the admin dashboard…</main>;
    return <AdminDashboard user={currentUser} onSignOut={signOut} />;
  }
  if (page === 'dashboard') {
    if (checkingSession || !currentUser) return <main className="dashboard-loading" aria-live="polite">Opening your dashboard…</main>;
    if (currentUser.role === 'student') {
      if (studentTab === 'sessions') {
        return <StudentSessionsTab user={currentUser} onManage={request => { setSelectedSession(request); go('manageSession'); }} onRate={request => { setSelectedSession(request); go('rateSession'); }} onCheckout={request => { const matched = teacherProfiles.find(item => item.name === request.teacherName); if (matched) setSelectedTeacher(matched); go('checkout'); }} onFindTeacher={() => { setStudentTab('find'); go('requirements'); }} onTabChange={handleStudentTab} onSignOut={signOut} />;
      }
      if (studentTab === 'quizzes') {
        return <StudentQuizzesTab user={currentUser} needs={learningNeeds} onStartQuiz={() => go('quizAttempt')} onFindTeacher={() => { setStudentTab('find'); go('requirements'); }} onTabChange={handleStudentTab} onSignOut={signOut} />;
      }
      if (studentTab === 'progress') {
        return <StudentProgressTab user={currentUser} needs={learningNeeds} onFindTeacher={() => { setStudentTab('find'); go('requirements'); }} onTabChange={handleStudentTab} onSignOut={signOut} />;
      }
      if (studentTab === 'home') return <StudentHomePage user={currentUser} needs={learningNeeds} onTabChange={handleStudentTab} onFindTeacher={() => go('requirements')} onQuiz={() => go('quizAttempt')} onCheckout={() => go('checkout')} onSignOut={signOut} />;
      return <LearningRequirementPage user={currentUser} needs={learningNeeds} setNeeds={setLearningNeeds} onContinue={() => go('teachers')} onCancel={() => setStudentTab('sessions')} onTabChange={handleStudentTab} onSignOut={signOut} />;
    }
    if (currentUser.role === 'teacher') return <TeacherDashboard user={currentUser} onSignOut={signOut} />;
    return <Dashboard user={currentUser} onSignOut={signOut} onFindTeacher={() => go('requirements')} onOpenMatches={() => go('teachers')} onOpenProfile={() => { setSelectedTeacher(teacherProfiles[0]); go('teacherProfile'); }} />;
  }
  if (['quizAttempt', 'quizResult', 'checkout', 'receipt', 'manageSession', 'notifications', 'rateSession', 'assessmentPassed', 'certificate'].includes(page)) {
    if (checkingSession || !currentUser) return <main className="dashboard-loading">Opening your learning space…</main>;
    if (page === 'quizAttempt') return <QuizAttemptPage user={currentUser} onTabChange={handleStudentTab} onSignOut={signOut} onSubmit={(score, answers) => { setQuizScore(score); setQuizAnswers(answers || {}); go('quizResult'); }} onBack={() => { setStudentTab('quizzes'); go('dashboard'); }} />;
    if (page === 'quizResult') return <QuizResultPage user={currentUser} onTabChange={handleStudentTab} onSignOut={signOut} score={quizScore} answers={quizAnswers} onRetry={() => go('quizAttempt')} onAssessment={() => go('assessmentPassed')} onQuizzes={() => { setStudentTab('quizzes'); go('dashboard'); }} />;
    if (page === 'checkout') return <PaymentCheckoutPage user={currentUser} onTabChange={handleStudentTab} onSignOut={signOut} teacher={selectedTeacher} onBack={() => go('teacherProfile')} onComplete={() => go('receipt')} />;
    if (page === 'receipt') return <PaymentReceiptPage user={currentUser} onTabChange={handleStudentTab} onSignOut={signOut} teacher={selectedTeacher} onDashboard={() => { setStudentTab('sessions'); go('dashboard'); }} />;
    if (page === 'manageSession') return <SessionManagePage user={currentUser} session={selectedSession} onBack={() => { setStudentTab('sessions'); go('dashboard'); }} onTabChange={handleStudentTab} onSignOut={signOut} />;
    if (page === 'notifications') return <NotificationsPage user={currentUser} onTabChange={handleStudentTab} onSignOut={signOut} />;
    if (page === 'rateSession') return <RateSessionPage user={currentUser} teacherName={selectedSession?.teacherName} onDone={() => { setStudentTab('sessions'); go('dashboard'); }} onTabChange={handleStudentTab} onSignOut={signOut} />;
    if (page === 'assessmentPassed') return <AssessmentPassedPage user={currentUser} score={quizScore ?? 8} onCertificate={() => go('certificate')} onTabChange={handleStudentTab} onSignOut={signOut} />;
    return <CertificatePage user={currentUser} onTabChange={handleStudentTab} onSignOut={signOut} />;
  }
  if (['requirements', 'teachers', 'teacherProfile'].includes(page)) {
    if (checkingSession || !currentUser) return <main className="dashboard-loading" aria-live="polite">Opening your learning space…</main>;
    if (page === 'requirements') return <LearningRequirementPage user={currentUser} needs={learningNeeds} setNeeds={setLearningNeeds} onContinue={() => go('teachers')} onCancel={() => handleStudentTab('sessions')} onTabChange={handleStudentTab} onSignOut={signOut}/>;
    if (page === 'teachers') return <RecommendedTeachersPage user={currentUser} needs={learningNeeds} teacherProfiles={teacherProfiles} onBack={() => go('requirements')} onProfile={teacher => { setSelectedTeacher(teacher); go('teacherProfile'); }} onTabChange={handleStudentTab} onSignOut={signOut}/>;
    return <TeacherProfilePage user={currentUser} teacher={selectedTeacher} teacherProfiles={teacherProfiles} needs={learningNeeds} onBack={() => go('teachers')} onTabChange={handleStudentTab} onSignOut={signOut}/>;
  }
  return <Landing go={go} />;
}

function Landing({ go }) {
  return <div className="marketing" id="home">
    <header className="marketing-nav"><Brand/><nav><a href="#how">How it works</a><a href="#teachers">For teachers</a><a href="#about">About</a></nav><div className="nav-actions"><button className="text-btn" onClick={() => go('signin')}>Log in</button><Button onClick={() => go('signup')}>Get started <span>↗</span></Button></div></header>
    <section className="hero"><div className="hero-copy"><div className="eyebrow"><span className="eyebrow-dot"/> A better way to learn</div><h1>Find the teacher who<br/>knows your <em>exact topic.</em></h1><p className="hero-lede">Tell us what you’re working on. We’ll connect you with a teacher who’s right for <em>you.</em></p><div className="hero-actions"><Button onClick={() => go('signup')}>Find my teacher <span>↗</span></Button><a className="play-link" href="#how"><span className="play">▷</span> See how it works</a></div><div className="hero-proof"><div className="proof-avatars"><span className="tiny-avatar coral">AS</span><span className="tiny-avatar blue">RK</span><span className="tiny-avatar lavender">MA</span></div><span><strong>2,400+</strong> students found their fit</span><span className="proof-star">★★★★★ <small>4.9/5</small></span></div></div>
      <div className="hero-visual"><div className="visual-orbit orbit-one"/><div className="visual-orbit orbit-two"/><div className="visual-sun">✳</div><div className="hero-card"><div className="hero-card-head"><span className="live-dot"/> your learning match <span className="hero-card-dots">···</span></div><div className="mini-label">I need help with</div><div className="topic-pill">📐 &nbsp; Grade 10 · Trigonometry <span>⌄</span></div><div className="match-person"><span className="teacher-avatar">AS</span><div><strong>Anisha Shrestha</strong><span>Maths · 8 yrs experience</span></div><span className="match-star">★ 4.9</span></div><div className="match-score-row"><div><strong>98%</strong><span>your match</span></div><div className="score-bars"><i/><i/><i/><i/></div></div><Button variant="wide" onClick={() => go('signup')}>Meet your teacher <span>↗</span></Button></div><div className="floating-note"><span className="note-icon">✓</span><span><b>Matched for you</b><small>Topic expertise · Grade 10</small></span></div><div className="floating-spark">✳</div></div></section>
    <section className="ticker"><span>✳ &nbsp; BUILT AROUND YOU</span><i/><span>LESS GUESSING, MORE LEARNING</span><i/><span>GOOD TEACHING STARTS WITH A GOOD MATCH</span><i/><span>✳ &nbsp; BUILT AROUND YOU</span></section>
    <section className="how-section" id="how"><div className="section-kicker">A little less searching. A lot more learning.</div><h2>Learning that starts<br/>with <em>what you need.</em></h2><div className="feature-grid"><article><span className="feature-number">01</span><div className="feature-icon mint-icon">⌕</div><h3>Tell us what’s tricky</h3><p>Choose your level, subject and the exact topic you want to feel more confident about.</p><span className="feature-underline"/></article><article><span className="feature-number">02</span><div className="feature-icon peach-icon">✳</div><h3>Meet your kind of teacher</h3><p>See teachers ranked by fit, with clear reasons for every recommendation.</p><span className="feature-underline"/></article><article><span className="feature-number">03</span><div className="feature-icon blue-icon">↗</div><h3>Keep the progress going</h3><p>Book a session, pick up helpful resources, and see how far you’ve come.</p><span className="feature-underline"/></article></div></section>
    <section className="match-banner" id="teachers"><div><div className="eyebrow light"><span className="eyebrow-dot"/> NOT JUST ANOTHER DIRECTORY</div><h2>A match should<br/>mean <em>something.</em></h2><p>We look beyond a subject name. Your teacher match considers your topic, level, schedule and the experience of other learners.</p><Button variant="light" onClick={() => go('signup')}>Find your match <span>↗</span></Button></div><div className="banner-score"><div className="banner-score-head">How your match adds up <span>ⓘ</span></div><MatchBar label="Subject match" score="30%" width="88%"/><MatchBar label="Topic expertise" score="30%" width="96%"/><MatchBar label="Your level" score="20%" width="76%"/><MatchBar label="Availability" score="10%" width="68%"/><div className="banner-total"><span>YOUR MATCH SCORE</span><b>98<span>%</span></b></div></div></section>
    <section className="bottom-cta" id="about"><p>YOUR NEXT “OH, I GET IT” MOMENT IS OUT THERE.</p><h2>Let’s find the right<br/><em>person for it.</em></h2><Button onClick={() => go('signup')}>Get started — it’s free <span>↗</span></Button></section>
    <footer className="marketing-footer"><Brand/><span>For the moments you need a little help.</span><button className="text-btn" onClick={() => go('adminSignin')}>Admin sign in</button><span>© 2026 Meet My Teacher</span></footer>
  </div>;
}
function MatchBar({ label, score, width }) { return <div className="match-bar"><div><span>{label}</span><b>{score}</b></div><div className="bar-track"><i style={{ width }}/></div></div>; }

function AuthPage({ page, mode, setMode, go, message, setMessage, onAuthenticated, onNeedsVerification }) {
  const signup = page === 'signup';
  const adminPortal = page === 'adminSignin';
  const [submitting, setSubmitting] = useState(false);
  const [subjects, setSubjects] = useState([]);
  const [subjectsTaught, setSubjectsTaught] = useState([]);
  const [unverifiedEmail, setUnverifiedEmail] = useState('');

  // Load the subject list when the teacher sign-up form is open.
  useEffect(() => {
    if (!(signup && mode === 'teacher')) return undefined;
    let active = true;
    fetch(`${API_URL}/api/subjects`)
      .then(async response => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || 'Could not load subjects.');
        return data.subjects || [];
      })
      .then(list => { if (active) setSubjects(list); })
      .catch(() => { if (active) setMessage('Could not load subjects. Check that the API is running and reload.'); });
    return () => { active = false; };
  }, [signup, mode, setMessage]);

  const submit = async e => {
    e.preventDefault();
    if (submitting) return;
    setMessage('');
    if (signup && mode === 'teacher') {
      const problem = selectionProblem(subjectsTaught);
      if (problem) { setMessage(problem); return; }
    }
    setSubmitting(true);
    const form = new FormData(e.currentTarget);
    const payload = { email: form.get('email'), password: form.get('password') };
    if (signup) {
      Object.assign(payload, { name: form.get('name'), role: mode });
      if (mode === 'teacher') {
        Object.assign(payload, {
          qualification: form.get('qualification'),
          yearsExperience: Number(form.get('yearsExperience')),
          subjectsTaught: toSubjectsPayload(subjectsTaught),
          rate: Number(form.get('rate')),
          phone: form.get('phone'),
          about: form.get('about'),
        });
      }
    } else {
      payload.remember = form.get('remember') === 'on';
      // Send the chosen role so the backend can reject the wrong portal.
      if (adminPortal) payload.adminPortal = true;
      else payload.role = mode;
    }
    try {
      const response = await fetch(`${API_URL}/api/auth/${signup ? 'signup' : 'signin'}`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok) {
        // Password was correct but the email is not verified yet. Offer the verify page.
        if (!signup && data.code === 'EMAIL_NOT_VERIFIED') setUnverifiedEmail(String(payload.email || '').trim().toLowerCase());
        throw new Error(data.message || 'Could not authenticate. Please try again.');
      }
      // New accounts must verify the email before any session is created.
      if (data.requiresVerification) {
        onNeedsVerification(data.email, mode, data.retryAfter || 60);
        return;
      }
      onAuthenticated(data.user);
    } catch (error) {
      setMessage(error instanceof TypeError ? 'Could not reach the server. Start the API and try again.' : error.message);
    } finally {
      setSubmitting(false);
    }
  };
  return <main className="auth-layout"><section className="auth-story"><Brand light/><button className="auth-home" onClick={() => go('home')}>← Back to home</button><div className="story-copy"><span className="eyebrow light"><span className="eyebrow-dot"/> {adminPortal ? 'PLATFORM ADMINISTRATION' : 'A BETTER WAY TO LEARN'}</span><h1>{adminPortal ? <>Manage<br/>learning<br/>that moves<br/><em>everyone.</em></> : <>Good things<br/>happen when<br/>learning feels<br/><em>like you.</em></>}</h1><p>{adminPortal ? 'Secure access for Meet My Teacher platform administrators.' : 'Find the right person for the thing you’re ready to understand.'}</p><div className="story-decoration"><span className="deco-star">✳</span><span className="deco-orbit"/></div></div><div className="auth-story-foot"><span>✳</span> LEARNING, MADE PERSONAL</div></section><section className="auth-main"><div className="auth-switch">{adminPortal ? <>Platform admin? <button onClick={() => go('signin')}>Use regular sign-in</button></> : <>{signup ? 'Already have an account?' : 'New around here?'} <button onClick={() => go(signup ? 'signin' : 'signup', mode)}>{signup ? 'Sign in' : 'Create an account'}</button></>}</div><div className="auth-content"><div className="auth-intro"><span className="eyebrow"><span className="eyebrow-dot"/> {adminPortal ? 'ADMIN ACCESS' : signup ? 'YOUR NEXT CHAPTER STARTS HERE' : 'WELCOME BACK'}</span><h2>{adminPortal ? <>Admin <em>sign in.</em></> : signup ? <>Let’s get you <em>started.</em></> : <>Good to have<br/><em>you back.</em></>}</h2><p>{adminPortal ? 'Sign in with an account that has administrator access.' : signup ? 'Create your free account. The right teacher is closer than you think.' : 'Sign in to pick up right where your learning left off.'}</p></div>{!adminPortal && <div className="auth-role"><span>I'M HERE AS A</span><div><button className={mode === 'student' ? 'active' : ''} onClick={() => setMode('student')}><span>✎</span> Student</button><button className={mode === 'teacher' ? 'active' : ''} onClick={() => setMode('teacher')}><span>✳</span> Teacher</button></div></div>}<form className="auth-form" onSubmit={submit}>
      {signup && <label className="auth-field"><span>Full name</span><input name="name" required autoComplete="name" maxLength="100" placeholder="Your name"/></label>}
      <label className="auth-field"><span>Email</span><input name="email" required type="email" autoComplete="email" placeholder={mode === 'student' ? 'you@example.com' : 'you@school.edu.np'}/></label>
      <label className="auth-field"><span>Password</span><input name="password" required type="password" minLength="8" maxLength="128" autoComplete={signup ? 'new-password' : 'current-password'} placeholder={signup ? 'At least 8 characters' : 'Enter your password'}/></label>
      {signup && mode === 'teacher' && <>
        <p className="auth-help">Teacher accounts are reviewed by an administrator before teaching features are enabled.</p>
        <label className="auth-field"><span>Highest qualification</span><input name="qualification" required maxLength="160" placeholder="e.g. M.Sc. Mathematics"/></label>
        <label className="auth-field"><span>Teaching experience (years)</span><input name="yearsExperience" required type="number" min="0" max="60" step="1" placeholder="e.g. 4"/></label>
        <div className="auth-field"><span>Subjects, topics and levels you teach</span>
          <SubjectPicker subjects={subjects} value={subjectsTaught} onChange={setSubjectsTaught} idPrefix="signup" />
        </div>
        <label className="auth-field"><span>Session fee (NPR)</span><input name="rate" required type="number" min="0" max="100000" step="1" placeholder="e.g. 700"/></label>
        <label className="auth-field"><span>Contact number</span><input name="phone" required type="tel" maxLength="30" placeholder="+977 98XXXXXXXX"/></label>
        <label className="auth-field"><span>Short biography</span><textarea name="about" required maxLength="1200" rows="3" placeholder="What and how do you teach?"></textarea></label>
      </>}
      {!signup && <div className="auth-options"><label className="remember"><input name="remember" type="checkbox" defaultChecked/> <span>Keep me signed in</span></label><button type="button" className="forgot" onClick={() => go('forgotPassword', mode)}>Forgot password?</button></div>}
      {signup && <label className="remember terms"><input required type="checkbox"/> <span>I agree to the <a href="#terms" onClick={e => { e.preventDefault(); setMessage('Terms and privacy details will be added before launch.'); }}>Terms of Service</a> and <a href="#privacy" onClick={e => { e.preventDefault(); setMessage('Terms and privacy details will be added before launch.'); }}>Privacy Policy</a>.</span></label>}
      <button className="auth-submit" type="submit" disabled={submitting}>{submitting ? 'Please wait…' : signup ? 'Create account' : adminPortal ? 'Sign in to admin' : 'Sign in'} <span>↗</span></button>
      {message && <div className="auth-message" role="status">{message}</div>}
      {unverifiedEmail && <button type="button" className="auth-link-btn" onClick={() => onNeedsVerification(unverifiedEmail, mode, 0)}>Verify email / send a new code</button>}
    </form>{!adminPortal && <><div className="auth-divider"><span>OR CONTINUE WITH</span></div><button className="google-button" type="button" onClick={() => setMessage('Google sign-in is not configured yet.')}><span className="google-g">G</span> Continue with Google</button></>}<div className="auth-help">Having trouble {signup ? 'creating an account' : 'signing in'}? Contact your school coordinator or <a href="mailto:hello@meetmyteacher.com">platform support</a>.</div></div><footer className="auth-footer"><span>© 2026 Meet My Teacher</span><span><i/> Your details stay yours.</span></footer></section></main>;
}

function Dashboard({ user, onSignOut, onFindTeacher, onOpenMatches, onOpenProfile }) {
  const isTeacher = user.role === 'teacher';
  return <main className="dashboard-page">
    <header className="dashboard-nav"><Brand/><div className="dashboard-account"><span className="dashboard-avatar">{user.name.slice(0, 1).toUpperCase()}</span><span>{user.name}</span><button onClick={onSignOut}>Sign out</button></div></header>
    <section className="dashboard-welcome"><span className="eyebrow"><span className="eyebrow-dot"/> {isTeacher ? 'TEACHER WORKSPACE' : 'STUDENT WORKSPACE'}</span><h1>Welcome back, <em>{user.name.split(' ')[0]}.</em></h1><p>{isTeacher ? 'Your teaching workspace is ready. New students and sessions will appear here.' : 'Your learning dashboard is ready. Find a teacher and keep your progress moving.'}</p></section>
    <section className="dashboard-grid">
      <article className="dashboard-card dashboard-card-feature"><span className="dashboard-icon">{isTeacher ? '✳' : '⌕'}</span><div><h2>{isTeacher ? 'Your teaching space' : 'Find your teacher'}</h2><p>{isTeacher ? 'Manage your profile and share the subjects you teach.' : 'Tell us what you’re working on and we’ll help you find the right match.'}</p>{!isTeacher && <button className="dashboard-action" onClick={onFindTeacher}>Start matching <span>↗</span></button>}</div><span className="dashboard-card-arrow">↗</span></article>
      <article className="dashboard-card"><span className="dashboard-stat">0</span><h2>{isTeacher ? 'New requests' : 'Your sessions'}</h2><p>Nothing here yet. Your activity will show up as you get started.</p></article>
      <article className="dashboard-card"><span className="dashboard-stat dashboard-stat-text">{user.role}</span><h2>Account type</h2><p>Signed in as {user.email}</p></article>
    </section>
    {!isTeacher && <section className="student-journey" aria-labelledby="student-journey-title">
      <div className="student-journey-heading"><div><span className="eyebrow"><span className="eyebrow-dot"/> YOUR LEARNING JOURNEY</span><h2 id="student-journey-title">Jump to any step</h2></div><p>Your learning details stay saved while you move between these pages.</p></div>
      <div className="student-journey-grid">
        <button className="journey-card" onClick={onFindTeacher}><span className="journey-step">PAGE 3</span><span className="journey-icon">⌕</span><strong>Learning requirement</strong><small>Choose your subject, topic, and availability.</small><span className="journey-arrow">↗</span></button>
        <button className="journey-card" onClick={onOpenMatches}><span className="journey-step">PAGE 4</span><span className="journey-icon">✳</span><strong>Recommended teachers</strong><small>Review matches and filter by your preferences.</small><span className="journey-arrow">↗</span></button>
        <button className="journey-card" onClick={onOpenProfile}><span className="journey-step">PAGE 5</span><span className="journey-icon">◉</span><strong>Teacher profile & booking</strong><small>View match details and request a session.</small><span className="journey-arrow">↗</span></button>
      </div>
    </section>}
  </main>;
}
