import React, { useEffect, useState } from 'react';
import SubjectPicker, { selectionProblem, toSubjectsPayload } from './SubjectPicker.jsx';

function TeacherWorkspaceShell({ user, title, eyebrow, onBack, onSignOut, children }) {
  return <main className="teacher-dashboard"><header className="teacher-topbar"><a className="brand" href="/dashboard"><span className="brand-mark">m</span><span>Meet My Teacher<span className="brand-dot">.</span></span></a><nav aria-label="Teacher workspace navigation"><button onClick={onBack}>Dashboard</button><button className="active">{title}</button></nav><div className="teacher-account"><span className="teacher-account-avatar">{user.name.slice(0,1).toUpperCase()}</span><span>{user.name}</span><button onClick={onSignOut}>Sign out</button></div></header><div className="teacher-dashboard-shell teacher-subpage"><button className="back-link" onClick={onBack}>← Back to dashboard</button><div className="teacher-subpage-heading"><span className="teacher-section-kicker">{eyebrow}</span><h1>{title}</h1></div>{children}</div></main>;
}

export function TeacherProfileSetupPage({ user, onBack, onSignOut }) {
  const blank = { headline: '', experience: '', qualification: '', about: '', rate: '', slots: '' };
  const [form, setForm] = useState(blank);
  const [subjects, setSubjects] = useState([]);
  const [subjectsTaught, setSubjectsTaught] = useState([]);
  const [published, setPublished] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/teachers/me', { credentials: 'include', signal: controller.signal })
      .then(async response => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || 'Could not load your profile.');
        setForm({ ...blank, ...data.form });
        setSubjectsTaught(Array.isArray(data.form.subjectsTaught) ? data.form.subjectsTaught : []);
        setPublished(data.published);
      })
      .catch(reason => {
        if (reason.name !== 'AbortError') setError(reason instanceof TypeError ? 'Could not reach the server. Please reload and try again.' : reason.message);
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    // Load the subject list for the picker.
    fetch('/api/subjects', { credentials: 'include', signal: controller.signal })
      .then(async response => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || 'Could not load subjects.');
        return data.subjects || [];
      })
      .then(list => { if (!controller.signal.aborted) setSubjects(list); })
      .catch(reason => {
        if (reason.name !== 'AbortError') setError(reason instanceof TypeError ? 'Could not reach the server. Please reload and try again.' : reason.message);
      });
    return () => controller.abort();
  }, [user.id]);

  const update = event => {
    setForm(current => ({ ...current, [event.target.name]: event.target.value }));
    setNotice('');
    setError('');
  };
  const save = async draft => {
    setError('');
    setNotice('');
    if (!draft) {
      const problem = selectionProblem(subjectsTaught);
      if (problem) { setError(problem); return; }
    }
    setBusy(true);
    try {
      const payload = { ...form, subjectsTaught: toSubjectsPayload(subjectsTaught) };
      const response = await fetch('/api/teachers/me' + (draft ? '/draft' : ''), {
        method: 'PUT', credentials: 'include', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Could not save your profile.');
      if (!draft) setPublished(true);
      setNotice(draft ? 'Draft saved to your account.' : 'Profile published and saved to your account.');
    } catch (reason) {
      setError(reason instanceof TypeError ? 'Could not reach the server. Please try again.' : reason.message);
    } finally { setBusy(false); }
  };
  const profileFields = ['headline', 'experience', 'qualification', 'rate', 'about'];
  const filledFields = profileFields.filter(key => String(form[key] || '').trim()).length;
  const subjectsReady = subjectsTaught.length > 0 && !selectionProblem(subjectsTaught);
  const percent = Math.round((filledFields + (subjectsReady ? 1 : 0)) / 6 * 100);

  return <TeacherWorkspaceShell user={user} title="Set up your teaching profile" eyebrow="YOUR PUBLIC PROFILE · STEP 1 OF 1" onBack={onBack} onSignOut={onSignOut}>
    <div className="teacher-profile-setup-grid">
      <form className="teacher-panel teacher-setup-form" onSubmit={event => { event.preventDefault(); save(false); }}>
        <div className="teacher-setup-intro"><span className="teacher-mini-avatar">{user.name.slice(0, 1).toUpperCase()}</span><div><b>{user.name}</b><small>{user.email}</small></div><span className="teacher-profile-status">{published ? 'Published' : 'Draft'}</span></div>
        <p className="teacher-setup-hint">Help students understand what you teach and how you can help them.</p>
        {loading && <p role="status">Loading your profile…</p>}
        <fieldset disabled={loading || busy}>
          <label>Profile headline<input name="headline" value={form.headline} onChange={update} placeholder="e.g. Grade 10 maths tutor" required maxLength="100"/></label>
          <div className="teacher-setup-subjects">
            <span className="teacher-inline-label">Subjects, topics and teaching levels</span>
            <SubjectPicker subjects={subjects} value={subjectsTaught} onChange={setSubjectsTaught} disabled={loading || busy} idPrefix="profile" />
          </div>
          <div className="teacher-form-columns">
            <label>Years of experience<input name="experience" type="number" min="0" max="60" value={form.experience} onChange={update} placeholder="6" required/></label>
            <label>Highest qualification<input name="qualification" value={form.qualification} onChange={update} placeholder="B.Sc. Mathematics" required maxLength="160"/></label>
            <label>Session fee (NPR)<input name="rate" type="number" min="0" max="100000" value={form.rate} onChange={update} placeholder="700" required/></label>
          </div>
          <label>Available session times<input name="slots" value={form.slots} onChange={update} placeholder="Mon 4–5 PM, Wed 5–6 PM" maxLength="2000"/></label>
          <label>About your teaching<textarea name="about" rows="5" value={form.about} onChange={update} placeholder="Share your teaching approach…" required maxLength="1200"/></label>
          <div className="teacher-setup-actions">
            <button type="button" className="teacher-secondary-button" onClick={() => save(true)}>Save draft</button>
            <button type="submit" className="teacher-save-availability">Publish profile ↗</button>
          </div>
        </fieldset>
        {notice && <div className="teacher-save-success" role="status">{notice}</div>}
        {error && <div className="teacher-error" role="alert">{error}</div>}
      </form>
      <aside className="teacher-setup-aside"><section className="teacher-panel"><span className="teacher-section-kicker">PROFILE CHECKLIST</span><h2>Make a good first impression</h2>
        {[['Headline', form.headline], ['Subjects, topics and levels', subjectsReady], ['Levels and experience', form.levels && form.experience], ['Qualification and fee', form.qualification && form.rate], ['About your teaching', form.about]].map(([label, done]) => <div className="teacher-check-row" key={label}><span>{done ? '✓' : '○'}</span>{label}</div>)}
        <div className="teacher-profile-progress-track"><i style={{ width: percent + '%' }}/></div><small>{percent}% complete</small>
      </section></aside>
    </div>
  </TeacherWorkspaceShell>;
}

export function TeacherResourcesPage({ user, onBack, onSignOut }) {
  const [materials, setMaterials] = useState([]);
  const [file, setFile] = useState(null);
  const [resourceTitle, setResourceTitle] = useState('');
  const [resourceTopic, setResourceTopic] = useState('');
  const [title, setTitle] = useState('');
  const [topic, setTopic] = useState('');
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    const response = await fetch('/api/materials', { credentials: 'include' });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Could not load materials.');
    setMaterials(data.materials || []);
  };
  useEffect(() => { load().catch(reason => setError(reason.message)); }, []);

  const change = async action => {
    setBusy(true); setError(''); setNotice('');
    try { await action(); await load(); }
    catch (reason) { setError(reason instanceof TypeError ? 'Could not reach the server. Please try again.' : reason.message); }
    finally { setBusy(false); }
  };
  const request = async (url, options) => {
    const response = await fetch(url, { credentials: 'include', ...options });
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(data.message || 'Could not save this material.');
    }
  };
  const addResource = event => {
    event.preventDefault();
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) { setError('Choose a file up to 10 MB.'); return; }
    const form = event.currentTarget;
    change(async () => {
      const params = new URLSearchParams({ fileName: file.name, title: resourceTitle || file.name, topic: resourceTopic });
      await request('/api/materials/documents?' + params, { method: 'POST', headers: { 'Content-Type': 'application/octet-stream' }, body: file });
      setFile(null); setResourceTitle(''); setResourceTopic(''); form.reset(); setNotice('Resource published for students.');
    });
  };
  const addQuiz = event => {
    event.preventDefault();
    change(async () => {
      await request('/api/materials/quizzes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title, topic, question, answer }) });
      setTitle(''); setTopic(''); setQuestion(''); setAnswer(''); setNotice('Quiz published for students.');
    });
  };
  const remove = id => {
    if (!window.confirm('Remove this published material?')) return;
    change(async () => { await request('/api/materials/' + id, { method: 'DELETE' }); setNotice('Material removed.'); });
  };
  return <TeacherWorkspaceShell user={user} title="Resources and quizzes" eyebrow="TEACHING MATERIALS" onBack={onBack} onSignOut={onSignOut}>
    <p className="teacher-subpage-copy">Publish materials and quick quizzes for students.</p>
    {notice && <div className="teacher-save-success" role="status">{notice}</div>}
    {error && <div className="teacher-error" role="alert">{error}</div>}
    <div className="teacher-resource-grid">
      <section className="teacher-panel teacher-resource-form">
        <span className="teacher-section-kicker">BUILD YOUR LIBRARY</span><h2>Upload a resource</h2>
        <form onSubmit={addResource}>
          <label className={'teacher-file-drop ' + (file ? 'has-file' : '')}><input type="file" accept=".pdf,.doc,.docx,.ppt,.pptx,.png,.jpg,.jpeg" onChange={e => setFile(e.target.files?.[0] || null)}/><span className="teacher-file-icon">↥</span><b>{file ? file.name : 'Choose a file to upload'}</b><small>PDF, Word, PowerPoint or image · up to 10 MB</small></label>
          <label className="teacher-inline-label">Resource title<input value={resourceTitle} maxLength="160" onChange={e => setResourceTitle(e.target.value)}/></label>
          <label className="teacher-inline-label">Topic<input value={resourceTopic} maxLength="100" onChange={e => setResourceTopic(e.target.value)}/></label>
          <button className="teacher-save-availability" disabled={!file || busy}>Publish resource ↗</button>
        </form>
      </section>
      <section className="teacher-panel teacher-library"><span className="teacher-section-kicker">YOUR MATERIALS</span><h2>Library · {materials.length}</h2>
        {materials.length ? materials.map(item => <article className="teacher-library-item" key={item._id}><span className="teacher-library-icon">{item.kind === 'quiz' ? '✓' : '▤'}</span><div><b>{item.title}</b><small>{item.topic} · {item.kind === 'quiz' ? 'Quiz' : 'Resource'}</small></div><button disabled={busy} onClick={() => remove(item._id)}>Remove</button></article>) : <p>Your published materials will appear here.</p>}
      </section>
    </div>
    <section className="teacher-panel teacher-quiz-builder"><span className="teacher-section-kicker">CHECK UNDERSTANDING</span><h2>Create a quick quiz</h2>
      <form onSubmit={addQuiz}>
        <label className="teacher-inline-label">Quiz title<input required maxLength="160" value={title} onChange={e => setTitle(e.target.value)}/></label>
        <label className="teacher-inline-label">Topic<input maxLength="100" value={topic} onChange={e => setTopic(e.target.value)}/></label>
        <label className="teacher-inline-label">Question<textarea required maxLength="1000" rows="3" value={question} onChange={e => setQuestion(e.target.value)}/></label>
        <label className="teacher-inline-label">Correct answer<input required maxLength="500" value={answer} onChange={e => setAnswer(e.target.value)}/></label>
        <button className="teacher-save-availability" disabled={busy}>Publish quiz ↗</button>
      </form>
    </section>
  </TeacherWorkspaceShell>;
}
