import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';

const API_URL = import.meta.env.VITE_API_URL || '';

const NAV_TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'verification', label: 'Teacher verification' },
  { id: 'users', label: 'Users' },
  { id: 'subjects', label: 'Subjects and topics' },
  { id: 'reports', label: 'Reports' },
  { id: 'content', label: 'Reported content' },
];

const sampleContentReports = [
  { id: 'report-1', content: 'Grade 10 Trigonometry formula guide', kind: 'Learning resource', reason: 'The file appears to contain unrelated promotional material.', reporter: 'Aarav Sharma', owner: 'Prakash Thapa', age: 'Today', status: 'open' },
  { id: 'report-2', content: 'Teacher profile: Mina Shrestha', kind: 'Teacher profile', reason: 'Subject and qualification details may be inaccurate.', reporter: 'Nisha Adhikari', owner: 'Mina Shrestha', age: 'Yesterday', status: 'open' },
  { id: 'report-3', content: 'Height and distance quiz', kind: 'Quiz', reason: 'One question has an unclear answer key.', reporter: 'Sita Rai', owner: 'Kabita Poudel', age: '2 days ago', status: 'reviewed' },
];

function getInitials(name = 'Administrator') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  if (parts.length === 1 && parts[0].length >= 2) return parts[0].slice(0, 2).toUpperCase();
  return 'AD';
}

function formatRole(role) {
  if (!role) return '';
  return role.charAt(0).toUpperCase() + role.slice(1);
}

export default function AdminDashboard({ user, onSignOut }) {
  const [activeTab, setActiveTab] = useState('overview');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busyId, setBusyId] = useState('');
  const [userSearch, setUserSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [newSubject, setNewSubject] = useState('');
  const [topicInputs, setTopicInputs] = useState({});
  const [editSubject, setEditSubject] = useState(null);
  const [editTopic, setEditTopic] = useState(null);
  const [commissionInput, setCommissionInput] = useState('10');
  const [savingCommission, setSavingCommission] = useState(false);
  const [selectedTeacher, setSelectedTeacher] = useState(null);
  const [contentReports, setContentReports] = useState(() => { try { return JSON.parse(localStorage.getItem('mmt-admin-content-reports')) || sampleContentReports; } catch { return sampleContentReports; } });
  const [reportFilter, setReportFilter] = useState('all');
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const menuRef = useRef(null);

  const loadOverview = useCallback(async () => {
    try {
      const response = await fetch(`${API_URL}/api/admin/overview`, { credentials: 'include' });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message || 'Could not load the admin console.');
      setData(payload);
      setCommissionInput(String(payload.commissionRate ?? 10));
      setError('');
    } catch (reason) {
      setError(reason instanceof TypeError ? 'Could not reach the server. Start the API and try again.' : reason.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    if (!accountMenuOpen) return undefined;
    const handleOutside = event => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setAccountMenuOpen(false);
      }
    };
    const handleEscape = event => {
      if (event.key === 'Escape') {
        setAccountMenuOpen(false);
        setSelectedTeacher(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [accountMenuOpen]);

  useEffect(() => {
    if (!selectedTeacher) return undefined;
    const handleEscape = event => {
      if (event.key === 'Escape') setSelectedTeacher(null);
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [selectedTeacher]);

  const showNotice = text => {
    setNotice(text);
    window.clearTimeout(showNotice.timer);
    showNotice.timer = window.setTimeout(() => setNotice(''), 3200);
  };

  const handleVerification = async (verificationId, status) => {
    setBusyId(verificationId);
    setError('');
    try {
      const response = await fetch(`${API_URL}/api/admin/teachers/${verificationId}/verification`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message || 'Could not update verification status.');
      setData(current => current ? {
        ...current,
        metrics: payload.metrics || current.metrics,
        teacherAccounts: (current.teacherAccounts || []).map(item => item._id === verificationId ? payload.teacher : item),
      } : current);
      if (selectedTeacher?._id === verificationId) {
        setSelectedTeacher(null);
      }
      showNotice(`${payload.teacher.name} marked as ${status}.`);
    } catch (reason) {
      setError(reason.message);
    } finally {
      setBusyId('');
    }
  };

  const handleToggleUserStatus = async targetUser => {
    const nextStatus = targetUser.status === 'deactivated' ? 'active' : 'deactivated';
    setBusyId(targetUser.id);
    setError('');
    try {
      const response = await fetch(`${API_URL}/api/admin/users/${targetUser.id}/status`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message || 'Could not update user status.');
      setData(current => current ? {
        ...current,
        metrics: payload.metrics || current.metrics,
        users: current.users.map(item => item.id === targetUser.id ? { ...item, status: payload.user.status } : item),
      } : current);
      showNotice(`${targetUser.name} ${nextStatus === 'active' ? 'reactivated' : 'deactivated'}.`);
    } catch (reason) {
      setError(reason.message);
    } finally {
      setBusyId('');
    }
  };

  const handleAddSubject = async event => {
    event.preventDefault();
    const trimmed = newSubject.trim();
    if (!trimmed) return;
    setBusyId('add-subject');
    setError('');
    try {
      const response = await fetch(`${API_URL}/api/admin/subjects`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: trimmed }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message || 'Could not add subject.');
      setData(current => current ? { ...current, subjects: [...current.subjects, payload.subject] } : current);
      setNewSubject('');
      showNotice(`Added subject "${payload.subject.name}".`);
    } catch (reason) {
      setError(reason.message);
    } finally {
      setBusyId('');
    }
  };

  const handleAddTopic = async (subjectId, event) => {
    event.preventDefault();
    const trimmed = (topicInputs[subjectId] || '').trim();
    if (!trimmed) return;
    setBusyId(`topic-${subjectId}`);
    setError('');
    try {
      const response = await fetch(`${API_URL}/api/admin/subjects/${subjectId}/topics`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: trimmed }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message || 'Could not add topic.');
      setData(current => current ? {
        ...current,
        subjects: current.subjects.map(item => item._id === subjectId ? payload.subject : item),
      } : current);
      setTopicInputs(prev => ({ ...prev, [subjectId]: '' }));
    } catch (reason) {
      setError(reason.message);
    } finally {
      setBusyId('');
    }
  };

  const handleToggleTopicHighlight = async (subjectId, topicId) => {
    try {
      const response = await fetch(`${API_URL}/api/admin/subjects/${subjectId}/topics/${topicId}`, {
        method: 'PATCH',
        credentials: 'include',
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message || 'Could not update topic.');
      setData(current => current ? {
        ...current,
        subjects: current.subjects.map(item => item._id === subjectId ? payload.subject : item),
      } : current);
    } catch (reason) {
      setError(reason.message);
    }
  };

  const handleDeleteTopic = async (subjectId, topicId) => {
    try {
      const response = await fetch(`${API_URL}/api/admin/subjects/${subjectId}/topics/${topicId}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message || 'Could not remove topic.');
      setData(current => current ? {
        ...current,
        subjects: current.subjects.map(item => item._id === subjectId ? payload.subject : item),
      } : current);
    } catch (reason) {
      setError(reason.message);
    }
  };

  const replaceSubject = subject => setData(current => current ? {
    ...current,
    subjects: current.subjects.map(item => item._id === subject._id ? subject : item),
  } : current);

  const handleRenameSubject = async (subjectId, name) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setBusyId(`subject-${subjectId}`);
    setError('');
    try {
      const response = await fetch(`${API_URL}/api/admin/subjects/${subjectId}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: trimmed }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message || 'Could not rename subject.');
      replaceSubject(payload.subject);
      setEditSubject(null);
      showNotice(`Subject renamed to "${payload.subject.name}".`);
    } catch (reason) {
      setError(reason.message);
    } finally {
      setBusyId('');
    }
  };

  const handleToggleSubjectActive = async subject => {
    setBusyId(`subject-${subject._id}`);
    setError('');
    try {
      const response = await fetch(`${API_URL}/api/admin/subjects/${subject._id}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active: subject.active === false }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message || 'Could not update subject.');
      replaceSubject(payload.subject);
      showNotice(`${payload.subject.name} ${payload.subject.active ? 'activated' : 'deactivated'}.`);
    } catch (reason) {
      setError(reason.message);
    } finally {
      setBusyId('');
    }
  };

  const handleDeleteSubject = async subject => {
    if (!window.confirm(`Delete ${subject.name} and its topics?`)) return;
    setBusyId(`subject-${subject._id}`);
    setError('');
    try {
      const response = await fetch(`${API_URL}/api/admin/subjects/${subject._id}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message || 'Could not delete subject.');
      setData(current => current ? { ...current, subjects: current.subjects.filter(item => item._id !== subject._id) } : current);
      showNotice(`Deleted subject "${subject.name}".`);
    } catch (reason) {
      setError(reason.message);
    } finally {
      setBusyId('');
    }
  };

  const handleRenameTopic = async (subjectId, topicId, name) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setBusyId(`topic-${subjectId}`);
    setError('');
    try {
      const response = await fetch(`${API_URL}/api/admin/subjects/${subjectId}/topics/${topicId}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: trimmed }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message || 'Could not rename topic.');
      replaceSubject(payload.subject);
      setEditTopic(null);
      showNotice(`Topic renamed to "${trimmed}".`);
    } catch (reason) {
      setError(reason.message);
    } finally {
      setBusyId('');
    }
  };

  const saveCommission = async () => {
    if (!data) return;
    const numeric = Number(commissionInput);
    if (!Number.isFinite(numeric) || numeric < 0 || numeric > 100) {
      setError('Commission rate must be between 0 and 100.');
      setCommissionInput(String(data.commissionRate ?? 10));
      return;
    }
    if (numeric === data.commissionRate) return;
    setSavingCommission(true);
    setError('');
    try {
      const response = await fetch(`${API_URL}/api/admin/settings/commission`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ commissionRate: numeric }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message || 'Could not update commission rate.');
      setData(current => current ? { ...current, commissionRate: payload.commissionRate } : current);
      setCommissionInput(String(payload.commissionRate));
      showNotice(`Commission rate updated to ${payload.commissionRate}%.`);
    } catch (reason) {
      setError(reason.message);
    } finally {
      setSavingCommission(false);
    }
  };

  const pendingVerifications = useMemo(
    () => (data?.teacherAccounts || []).filter(item => item.status === 'pending'),
    [data],
  );

  const reviewedVerifications = useMemo(
    () => (data?.teacherAccounts || []).filter(item => item.status !== 'pending'),
    [data],
  );

  const filteredUsers = useMemo(() => {
    const query = userSearch.trim().toLowerCase();
    return (data?.users || []).filter(item => {
      if (activeTab === 'users' && roleFilter !== 'all' && item.role !== roleFilter) return false;
      if (!query) return true;
      return (
        item.name.toLowerCase().includes(query) ||
        item.email.toLowerCase().includes(query) ||
        item.role.toLowerCase().includes(query)
      );
    });
  }, [data, userSearch, roleFilter, activeTab]);

  const metrics = data?.metrics || {
    awaitingVerification: 0,
    registeredStudents: 0,
    verifiedTeachers: 0,
    openSessionRequests: 0,
  };

  const updateContentReport = (id, status) => {
    const next = contentReports.map(item => item.id === id ? { ...item, status } : item);
    setContentReports(next);
    localStorage.setItem('mmt-admin-content-reports', JSON.stringify(next));
    showNotice(`Report marked ${status}.`);
  };

  const renderContentReports = () => {
    const visible = reportFilter === 'all' ? contentReports : contentReports.filter(item => item.status === reportFilter);
    const openCount = contentReports.filter(item => item.status === 'open').length;
    return <section className="ac-card ac-content-reports"><div className="ac-card-head"><div><span className="ac-modal-kicker">SAFETY AND QUALITY</span><h2>Reported content <span className="ac-report-count">{openCount} open</span></h2><p className="ac-report-intro">Review reports submitted about teacher profiles, quizzes, and learning resources.</p></div><div className="ac-report-filter" role="group" aria-label="Filter content reports">{[['all','All'],['open','Open'],['reviewed','Reviewed'],['dismissed','Dismissed']].map(([id,label])=><button key={id} className={reportFilter===id?'active':''} onClick={()=>setReportFilter(id)}>{label}</button>)}</div></div>{visible.length===0?<p className="ac-empty">No {reportFilter} reports.</p>:<div className="ac-report-list">{visible.map(item=><article className="ac-report-item" key={item.id}><div className="ac-report-item-main"><div className="ac-report-title"><span className="ac-report-kind">{item.kind}</span><span className={`ac-report-status ${item.status}`}>{item.status}</span></div><h3>{item.content}</h3><p>{item.reason}</p><small>Reported by {item.reporter} · Submitted {item.age} · Owner: {item.owner}</small></div><div className="ac-report-actions">{item.status==='open'?<><button className="ac-btn ac-btn-outline" onClick={()=>updateContentReport(item.id,'dismissed')}>Dismiss</button><button className="ac-btn ac-btn-approve" onClick={()=>updateContentReport(item.id,'reviewed')}>Mark reviewed</button></>:<button className="ac-btn ac-btn-outline" onClick={()=>updateContentReport(item.id,'open')}>Reopen</button>}</div></article>)}</div>}<p className="ac-report-demo-note">Prototype reports are sample items stored in this browser. User-submitted reports are not connected yet.</p></section>;
  };

  const adminInitials = getInitials(user?.name || 'Administrator');
  const displayAdminName = user?.name && user.name.toLowerCase() !== 'admin' ? user.name : 'Administrator';

  const renderVerificationCard = (fullView = false) => {
    const list = fullView ? (data?.teacherAccounts || []) : pendingVerifications;
    return (
      <section className="ac-card" aria-labelledby="ac-verification-heading">
        <div className="ac-card-head">
          <h2 id="ac-verification-heading">
            {fullView ? 'Teacher verification queue' : 'Teachers awaiting verification'}
          </h2>
          {fullView && reviewedVerifications.length > 0 && (
            <span className="ac-muted-meta">
              {pendingVerifications.length} pending · {reviewedVerifications.length} reviewed
            </span>
          )}
        </div>

        {loading ? (
          <p className="ac-empty">Loading teacher applications…</p>
        ) : list.length === 0 ? (
          <p className="ac-empty">No teachers are currently awaiting verification.</p>
        ) : (
          <div className="ac-verification-list">
            {list.map(teacher => (
              <article className="ac-verification-item" key={teacher._id}>
                <div className="ac-verification-top">
                  <h3>{teacher.name}</h3>
                  {fullView && teacher.status !== 'pending' && (
                    <span className={`ac-status-pill ${teacher.status === 'approved' ? 'active' : 'rejected'}`}>
                      {formatRole(teacher.status)}
                    </span>
                  )}
                </div>
                <p className="ac-verification-meta">
                  {teacher.subject}
                  {teacher.topics?.length ? ` · ${teacher.topics.join(', ')}` : ''}
                  {teacher.level ? ` · ${teacher.level}` : ''}
                  {teacher.email ? ` · ${teacher.email}` : ''}
                </p>
                <button
                  type="button"
                  className="ac-certificate-link"
                  onClick={() => setSelectedTeacher(teacher)}
                >
                  {teacher.certificateTitle || 'Qualification certificate uploaded'}
                </button>
                <div className="ac-verification-actions">
                  <button
                    type="button"
                    className="ac-btn ac-btn-outline"
                    onClick={() => setSelectedTeacher(teacher)}
                  >
                    Review profile
                  </button>
                  {teacher.status === 'pending' && (
                    <>
                      <button
                        type="button"
                        className="ac-btn ac-btn-approve"
                        disabled={busyId === teacher._id}
                        onClick={() => handleVerification(teacher._id, 'approved')}
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        className="ac-btn ac-btn-reject"
                        disabled={busyId === teacher._id}
                        onClick={() => handleVerification(teacher._id, 'rejected')}
                      >
                        Reject
                      </button>
                    </>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    );
  };

  const renderUsersCard = (fullView = false) => (
    <section className="ac-card" aria-labelledby="ac-users-heading">
      <div className="ac-users-head">
        <div className="ac-users-title-group">
          <h2 id="ac-users-heading">Users</h2>
          {fullView && (
            <div className="ac-role-filters" role="group" aria-label="Filter users by role">
              {['all', 'student', 'teacher'].map(role => (
                <button
                  key={role}
                  type="button"
                  className={roleFilter === role ? 'active' : ''}
                  onClick={() => setRoleFilter(role)}
                >
                  {role === 'all' ? 'All' : `${formatRole(role)}s`}
                </button>
              ))}
            </div>
          )}
        </div>
        <input
          type="search"
          className="ac-search-input"
          placeholder="Search users..."
          aria-label="Search users"
          value={userSearch}
          onChange={event => setUserSearch(event.target.value)}
        />
      </div>

      {loading ? (
        <p className="ac-empty">Loading users…</p>
      ) : filteredUsers.length === 0 ? (
        <p className="ac-empty">No matching users found.</p>
      ) : (
        <div className="ac-table-wrap">
          <table className="ac-users-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Role</th>
                <th>Status</th>
                <th className="ac-align-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map(item => {
                const isDeactivated = item.status === 'deactivated';
                return (
                  <tr key={item.id}>
                    <td className="ac-user-name">{item.name}</td>
                    <td className="ac-user-role">{formatRole(item.role)}{item.role === 'teacher' && item.verificationStatus ? ` · ${formatRole(item.verificationStatus)}` : ''}</td>
                    <td>
                      <span className={`ac-status-pill ${isDeactivated ? 'deactivated' : 'active'}`}>
                        {isDeactivated ? 'Deactivated' : 'Active'}
                      </span>
                    </td>
                    <td className="ac-align-right">
                      <button
                        type="button"
                        className={`ac-action-link ${isDeactivated ? 'reactivate' : 'deactivate'}`}
                        disabled={busyId === item.id}
                        onClick={() => handleToggleUserStatus(item)}
                      >
                        {isDeactivated ? 'Reactivate' : 'Deactivate'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );

  const renderSubjectsCard = (fullView = false) => (
    <section className="ac-card" aria-labelledby="ac-subjects-heading">
      <h2 id="ac-subjects-heading">Subjects and topics</h2>
      <div className="ac-subjects-list">
        {(data?.subjects || []).map(subject => (
          <div className="ac-subject-group" key={subject._id}>
            <div className="ac-subject-title-row">
              {editSubject?.id === subject._id ? (
                <form
                  className="ac-inline-add ac-edit-row"
                  onSubmit={event => { event.preventDefault(); handleRenameSubject(subject._id, editSubject.name); }}
                >
                  <input
                    type="text"
                    aria-label={`New name for ${subject.name}`}
                    value={editSubject.name}
                    onChange={event => setEditSubject({ id: subject._id, name: event.target.value })}
                    maxLength={80}
                  />
                  <button type="submit" disabled={busyId === `subject-${subject._id}`}>Save</button>
                  <button type="button" onClick={() => setEditSubject(null)}>Cancel</button>
                </form>
              ) : (
                <>
                  <h3>{subject.name}</h3>
                  {subject.active === false && <span className="ac-subject-inactive">Inactive</span>}
                  {fullView && (
                    <div className="ac-subject-actions">
                      <button type="button" onClick={() => setEditSubject({ id: subject._id, name: subject.name })}>Rename</button>
                      <button type="button" disabled={busyId === `subject-${subject._id}`} onClick={() => handleToggleSubjectActive(subject)}>
                        {subject.active === false ? 'Activate' : 'Deactivate'}
                      </button>
                      <button type="button" disabled={busyId === `subject-${subject._id}`} onClick={() => handleDeleteSubject(subject)}>Delete</button>
                    </div>
                  )}
                </>
              )}
            </div>
            <div className="ac-topic-pills">
              {subject.topics.map(topic => (
                <span
                  key={topic._id}
                  className={`ac-topic-pill ${topic.highlighted ? 'highlighted' : ''}`}
                >
                  <button
                    type="button"
                    className="ac-topic-toggle"
                    title="Toggle highlight"
                    onClick={() => handleToggleTopicHighlight(subject._id, topic._id)}
                  >
                    {topic.name}
                  </button>
                  {fullView && (
                    <button
                      type="button"
                      className="ac-topic-remove"
                      aria-label={`Rename ${topic.name}`}
                      onClick={() => setEditTopic({ subjectId: subject._id, topicId: topic._id, name: topic.name })}
                    >
                      ✎
                    </button>
                  )}
                  {fullView && (
                    <button
                      type="button"
                      className="ac-topic-remove"
                      aria-label={`Remove ${topic.name}`}
                      onClick={() => handleDeleteTopic(subject._id, topic._id)}
                    >
                      ×
                    </button>
                  )}
                </span>
              ))}
              {subject.topics.length === 0 && (
                <span className="ac-topic-empty">No topics yet</span>
              )}
            </div>
            {fullView && editTopic?.subjectId === subject._id && (
              <form
                className="ac-inline-add ac-edit-row ac-topic-add"
                onSubmit={event => { event.preventDefault(); handleRenameTopic(subject._id, editTopic.topicId, editTopic.name); }}
              >
                <input
                  type="text"
                  aria-label="New topic name"
                  value={editTopic.name}
                  onChange={event => setEditTopic({ ...editTopic, name: event.target.value })}
                  maxLength={80}
                />
                <button type="submit" disabled={busyId === `topic-${subject._id}`}>Save topic</button>
                <button type="button" onClick={() => setEditTopic(null)}>Cancel</button>
              </form>
            )}
            {fullView && (
              <form className="ac-inline-add ac-topic-add" onSubmit={event => handleAddTopic(subject._id, event)}>
                <input
                  type="text"
                  placeholder={`Add topic to ${subject.name}`}
                  value={topicInputs[subject._id] || ''}
                  onChange={event => setTopicInputs(prev => ({ ...prev, [subject._id]: event.target.value }))}
                  maxLength={80}
                />
                <button type="submit" disabled={busyId === `topic-${subject._id}`}>
                  Add topic
                </button>
              </form>
            )}
          </div>
        ))}
      </div>

      <form className="ac-inline-add" onSubmit={handleAddSubject}>
        <input
          type="text"
          placeholder="Add a subject"
          aria-label="Add a subject"
          value={newSubject}
          onChange={event => setNewSubject(event.target.value)}
          maxLength={80}
        />
        <button type="submit" disabled={busyId === 'add-subject'}>
          Add
        </button>
      </form>
    </section>
  );

  const renderCommissionCard = () => (
    <section className="ac-card" aria-labelledby="ac-commission-heading">
      <h2 id="ac-commission-heading">Platform commission</h2>
      <form
        className="ac-commission-form"
        onSubmit={event => {
          event.preventDefault();
          saveCommission();
        }}
      >
        <label className="ac-commission-field">
          <span>Commission rate (%)</span>
          <input
            type="number"
            min="0"
            max="100"
            step="0.5"
            value={commissionInput}
            onChange={event => setCommissionInput(event.target.value)}
            onBlur={saveCommission}
            disabled={savingCommission}
          />
        </label>
      </form>
      <p className="ac-helper-note">
        Illustrative only for receipts and reporting; no automated payouts run in this prototype.
      </p>
    </section>
  );

  const renderTransactionsCard = () => (
    <section className="ac-card" aria-labelledby="ac-transactions-heading">
      <h2 id="ac-transactions-heading">Recent test transactions</h2>
      <div className="ac-transactions-list">
        {(data?.transactions || []).map(tx => (
          <div className="ac-transaction-row" key={tx._id}>
            <div className="ac-transaction-parties">
              <strong>{tx.studentName} → {tx.teacherName}</strong>
              <span>Commission NPR {tx.commissionAmount} · {tx.provider}</span>
            </div>
            <div className="ac-transaction-amount">
              <strong>NPR {tx.amount}</strong>
              <span>{tx.status}</span>
            </div>
          </div>
        ))}
        {(!data?.transactions || data.transactions.length === 0) && (
          <p className="ac-empty">No test transactions recorded yet.</p>
        )}
      </div>
    </section>
  );

  const pageTitle = ({
    overview: 'Platform overview',
    verification: 'Teacher verification',
    users: 'Users',
    subjects: 'Subjects and topics',
    reports: 'Reports & commission',
    content: 'Reported content',
  })[activeTab];

  return (
    <main className="admin-console">
      <header className="ac-topbar">
        <div className="ac-topbar-inner">
          <a className="ac-brand" href="/admin" onClick={event => { event.preventDefault(); setActiveTab('overview'); }}>
            <span className="ac-brand-badge">M</span>
            <span>Meet My Teacher</span>
          </a>

          <nav className="ac-nav" aria-label="Admin console navigation">
            {NAV_TABS.map(tab => (
              <button
                key={tab.id}
                type="button"
                className={activeTab === tab.id ? 'active' : ''}
                onClick={() => setActiveTab(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </nav>

          <div className="ac-account-wrap" ref={menuRef}>
            <button
              type="button"
              className="ac-account-trigger"
              aria-expanded={accountMenuOpen}
              onClick={() => setAccountMenuOpen(open => !open)}
            >
              <span className="ac-account-avatar">{adminInitials}</span>
              <span className="ac-account-label">{displayAdminName}</span>
            </button>
            {accountMenuOpen && (
              <div className="ac-account-menu" role="menu">
                <div className="ac-account-info">
                  <strong>{user?.name || 'Administrator'}</strong>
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

      <div className="ac-shell">
        <h1 className="ac-page-title">{pageTitle}</h1>

        {error && <div className="ac-banner ac-banner-error" role="alert">{error}</div>}
        {notice && <div className="ac-banner ac-banner-notice" role="status">{notice}</div>}

        {activeTab === 'overview' && (
          <>
            <section className="ac-metrics" aria-label="Platform metrics">
              <article className="ac-metric-card">
                <span className="ac-metric-label">Awaiting verification</span>
                <strong className="ac-metric-value amber">{metrics.awaitingVerification}</strong>
              </article>
              <article className="ac-metric-card">
                <span className="ac-metric-label">Registered students</span>
                <strong className="ac-metric-value">{metrics.registeredStudents}</strong>
              </article>
              <article className="ac-metric-card">
                <span className="ac-metric-label">Verified teachers</span>
                <strong className="ac-metric-value teal">{metrics.verifiedTeachers}</strong>
              </article>
              <article className="ac-metric-card">
                <span className="ac-metric-label">Open session requests</span>
                <strong className="ac-metric-value">{metrics.openSessionRequests}</strong>
              </article>
            </section>

            <div className="ac-columns">
              <div className="ac-col-left">
                {renderVerificationCard(false)}
                {renderUsersCard(false)}
              </div>
              <div className="ac-col-right">
                {renderSubjectsCard(false)}
                {renderCommissionCard()}
                {renderTransactionsCard()}
              </div>
            </div>
          </>
        )}

        {activeTab === 'verification' && (
          <div className="ac-single-col">
            {renderVerificationCard(true)}
          </div>
        )}

        {activeTab === 'users' && (
          <div className="ac-single-col">
            {renderUsersCard(true)}
          </div>
        )}

        {activeTab === 'subjects' && (
          <div className="ac-single-col">
            {renderSubjectsCard(true)}
          </div>
        )}

        {activeTab === 'reports' && (
          <div className="ac-reports-grid">
            {renderTransactionsCard()}
            {renderCommissionCard()}
          </div>
        )}

        {activeTab === 'content' && <div className="ac-single-col">{renderContentReports()}</div>}
      </div>

      {selectedTeacher && (
        <div
          className="ac-modal-backdrop"
          role="presentation"
          onClick={() => setSelectedTeacher(null)}
        >
          <section
            className="ac-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ac-modal-title"
            onClick={event => event.stopPropagation()}
          >
            <div className="ac-modal-head">
              <div>
                <button type="button" className="ac-detail-back" onClick={() => setSelectedTeacher(null)}>← Back to verification queue</button>
                <span className="ac-modal-kicker">TEACHER VERIFICATION · APPLICATION DETAIL</span>
                <h2 id="ac-modal-title">{selectedTeacher.name}</h2>
                <p className="ac-detail-subtitle">Review this teacher’s profile and submitted qualification before making a decision.</p>
              </div>
              <button
                type="button"
                className="ac-modal-close"
                aria-label="Close profile"
                onClick={() => setSelectedTeacher(null)}
              >
                ×
              </button>
            </div>

            <div className="ac-detail-summary"><span className={`ac-status-pill ${selectedTeacher.status === 'approved' ? 'active' : selectedTeacher.status === 'rejected' ? 'rejected' : 'pending'}`}>{formatRole(selectedTeacher.status)}</span><span>Submitted {selectedTeacher.createdAt ? new Date(selectedTeacher.createdAt).toLocaleDateString() : 'Recently'}</span>{selectedTeacher.reviewedAt&&<span>Reviewed {new Date(selectedTeacher.reviewedAt).toLocaleDateString()}</span>}</div>

            <div className="ac-detail-grid"><div><dl className="ac-modal-details">
              <div>
                <dt>Subject & level</dt>
                <dd>{selectedTeacher.subject} · {selectedTeacher.level}</dd>
              </div>
              <div>
                <dt>Topics</dt>
                <dd>{selectedTeacher.topics?.join(', ') || '—'}</dd>
              </div>
              <div>
                <dt>Experience</dt>
                <dd>{selectedTeacher.experience}</dd>
              </div>
              {selectedTeacher.email && (
                <div>
                  <dt>Email</dt>
                  <dd>{selectedTeacher.email}</dd>
                </div>
              )}
            {selectedTeacher.phone && (
              <div>
                <dt>Contact number</dt>
                <dd>{selectedTeacher.phone}</dd>
              </div>
            )}
            {selectedTeacher.rate != null && (
              <div>
                <dt>Session fee</dt>
                <dd>NPR {selectedTeacher.rate}</dd>
              </div>
            )}
          </dl>

          {selectedTeacher.bio && <p className="ac-modal-bio">{selectedTeacher.bio}</p>}

            <section className="ac-detail-review-notes"><h3>Review checklist</h3><p>Confirm the teacher’s subject and grade level, experience, and attached qualification details before approving.</p><ul><li><span>✓</span> Profile information submitted</li><li><span>✓</span> Teaching subject and level listed</li><li><span>↗</span> Qualification evidence described below</li></ul></section></div>

            <aside className="ac-certificate-box ac-detail-evidence">
              <span className="ac-modal-kicker">SUBMITTED QUALIFICATION</span>
              <strong>{selectedTeacher.certificateTitle || 'Qualification certificate uploaded'}</strong>
              <p>{selectedTeacher.certificateSummary || 'Academic credentials uploaded for administrator verification.'}</p>
              <div className="ac-evidence-meta"><span>Document status</span><b>Ready for review</b></div><button type="button" className="ac-btn ac-btn-outline" onClick={() => showNotice('Document preview will open when certificate files are stored with teacher applications.')}>View submitted document ↗</button><small>Document preview is not connected yet.</small>
            </aside></div>

            <div className="ac-modal-actions">
              <button
                type="button"
                className="ac-btn ac-btn-outline"
                onClick={() => setSelectedTeacher(null)}
              >
                Close
              </button>
              {selectedTeacher.status === 'pending' && (
                <>
                  <button
                    type="button"
                    className="ac-btn ac-btn-reject"
                    disabled={busyId === selectedTeacher._id}
                    onClick={() => handleVerification(selectedTeacher._id, 'rejected')}
                  >
                    Reject
                  </button>
                  <button
                    type="button"
                    className="ac-btn ac-btn-approve"
                    disabled={busyId === selectedTeacher._id}
                    onClick={() => handleVerification(selectedTeacher._id, 'approved')}
                  >
                    Approve teacher
                  </button>
                </>
              )}
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
