import React, { useEffect, useRef, useState } from 'react';

const API_URL = import.meta.env.VITE_API_URL || '';

function AuthShell({ go, eyebrow, title, text, children }) {
  return <main className="auth-layout">
    <section className="auth-story">
      <a className="brand brand-light" href="#home" onClick={e => { e.preventDefault(); go('home'); }}><span className="brand-mark">m</span><span>meet my teacher<span className="brand-dot">.</span></span></a>
      <button className="auth-home" onClick={() => go('home')}>← Back to home</button>
      <div className="story-copy">
        <span className="eyebrow light"><span className="eyebrow-dot" /> ACCOUNT SECURITY</span>
        <h1>One quick step<br />to keep your<br /><em>account safe.</em></h1>
        <p>We check that the email address belongs to you before you can sign in.</p>
        <div className="story-decoration"><span className="deco-star">✳</span><span className="deco-orbit" /></div>
      </div>
      <div className="auth-story-foot"><span>✳</span> LEARNING, MADE PERSONAL</div>
    </section>
    <section className="auth-main">
      <div className="auth-content">
        <div className="auth-intro">
          <span className="eyebrow"><span className="eyebrow-dot" /> {eyebrow}</span>
          <h2>{title}</h2>
          <p>{text}</p>
        </div>
        {children}
      </div>
      <footer className="auth-footer"><span>© 2026 Meet My Teacher</span><span><i /> Your details stay yours.</span></footer>
    </section>
  </main>;
}

// Six separate boxes. Typing moves to the next box; paste fills all boxes.
function OtpInput({ value, onChange, disabled }) {
  const refs = useRef([]);
  const digits = Array.from({ length: 6 }, (_, index) => value[index] || '');

  const setAt = (index, digit) => {
    const next = [...digits];
    next[index] = digit;
    onChange(next.join(''));
  };

  const handleChange = (index, raw) => {
    const digit = raw.replace(/\D/g, '').slice(-1);
    setAt(index, digit);
    if (digit && index < 5) refs.current[index + 1]?.focus();
  };

  const handleKeyDown = (index, event) => {
    if (event.key === 'Backspace' && !digits[index] && index > 0) {
      setAt(index - 1, '');
      refs.current[index - 1]?.focus();
    }
    if (event.key === 'ArrowLeft' && index > 0) refs.current[index - 1]?.focus();
    if (event.key === 'ArrowRight' && index < 5) refs.current[index + 1]?.focus();
  };

  const handlePaste = event => {
    const pasted = event.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    event.preventDefault();
    onChange(pasted);
    refs.current[Math.min(pasted.length, 6) - 1]?.focus();
  };

  return <div className="otp-inputs" onPaste={handlePaste}>
    {digits.map((digit, index) => (
      <input
        key={index}
        ref={element => { refs.current[index] = element; }}
        className="otp-input"
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        maxLength={1}
        value={digit}
        disabled={disabled}
        aria-label={`Digit ${index + 1}`}
        autoComplete={index === 0 ? 'one-time-code' : 'off'}
        autoFocus={index === 0}
        onChange={event => handleChange(index, event.target.value)}
        onKeyDown={event => handleKeyDown(index, event)}
      />
    ))}
  </div>;
}

export function VerifyEmailPage({ email, role, retryAt, go, onVerified, onResend }) {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [resendBusy, setResendBusy] = useState(false);
  const [verified, setVerified] = useState(false);
  const [seconds, setSeconds] = useState(() => Math.max(0, Math.ceil(((retryAt || 0) - Date.now()) / 1000)));
  const redirectTimer = useRef(null);

  useEffect(() => {
    if (!retryAt) return undefined;
    const tick = () => setSeconds(Math.max(0, Math.ceil((retryAt - Date.now()) / 1000)));
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [retryAt]);

  useEffect(() => () => clearTimeout(redirectTimer.current), []);

  if (!email) {
    return <AuthShell go={go} eyebrow="EMAIL VERIFICATION" title={<>Verify <em>your email.</em></>} text="Start by creating an account, or sign in and request a new code.">
      <button className="auth-submit" type="button" onClick={() => go('signup', role)}>Go to sign up <span>↗</span></button>
    </AuthShell>;
  }

  const submit = async event => {
    event.preventDefault();
    if (busy || verified) return;
    setError(''); setNotice('');
    if (!/^\d{6}$/.test(code)) { setError('Enter all 6 digits of the code.'); return; }
    setBusy(true);
    try {
      const response = await fetch(`${API_URL}/api/auth/verify-email`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, otp: code }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Could not verify the code.');
      setVerified(true);
      setNotice(data.message || 'Email verified.');
      redirectTimer.current = setTimeout(() => onVerified(email, role), 2000);
    } catch (err) {
      setError(err instanceof TypeError ? 'Could not reach the server. Try again.' : err.message);
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    if (resendBusy || seconds > 0) return;
    setError(''); setNotice(''); setResendBusy(true);
    try {
      const response = await fetch(`${API_URL}/api/auth/resend-otp`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await response.json();
      if (data.retryAfter) onResend(data.retryAfter);
      if (!response.ok) throw new Error(data.message || 'Could not send a new code.');
      setCode('');
      setNotice(`${data.message} Check your inbox and spam folder.`);
    } catch (err) {
      setError(err instanceof TypeError ? 'Could not reach the server. Try again.' : err.message);
    } finally {
      setResendBusy(false);
    }
  };

  return <AuthShell go={go} eyebrow="EMAIL VERIFICATION" title={<>Verify <em>your email.</em></>} text="We have sent a 6-digit verification code to your email address.">
    <div className="otp-target">Code sent to <strong>{email}</strong></div>
    {verified ? <>
      <div className="otp-success" role="status">✓ {notice} Redirecting to sign in…</div>
      <button className="auth-submit" type="button" onClick={() => onVerified(email, role)}>Go to sign in <span>↗</span></button>
    </> : <form onSubmit={submit}>
      <label className="auth-field"><span>6-digit verification code</span>
        <OtpInput value={code} onChange={setCode} disabled={busy} />
      </label>
      <button className="auth-submit" type="submit" disabled={busy}>{busy ? 'Verifying…' : 'Verify Email'} <span>↗</span></button>
      <div className="otp-actions">
        <button type="button" className="auth-link-btn" onClick={resend} disabled={seconds > 0 || resendBusy}>
          {seconds > 0 ? `Resend OTP in ${seconds}s` : 'Resend OTP'}
        </button>
        <button type="button" className="auth-link-btn" onClick={() => go('signup', role)}>Change email</button>
      </div>
      <p className="auth-help">The code expires in 5 minutes. Check your spam folder if you cannot find the email.</p>
      {error && <div className="auth-message" role="alert">{error}</div>}
      {notice && <div className="auth-message success" role="status">{notice}</div>}
    </form>}
  </AuthShell>;
}

export function ForgotPasswordPage({ mode, go, onCodeSent, defaultEmail = '' }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async event => {
    event.preventDefault();
    if (busy) return;
    setError('');
    const email = new FormData(event.currentTarget).get('email').trim().toLowerCase();
    setBusy(true);
    try {
      const response = await fetch(`${API_URL}/api/auth/forgot-password`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Could not send the reset code.');
      onCodeSent(email);
    } catch (err) {
      setError(err instanceof TypeError ? 'Could not reach the server. Try again.' : err.message);
    } finally {
      setBusy(false);
    }
  };

  return <AuthShell go={go} eyebrow="PASSWORD RESET" title={<>Forgot your <em>password?</em></>} text="Enter the email address on your account. We will send a 6-digit reset code to that email.">
    <form onSubmit={submit}>
      <label className="auth-field"><span>Email</span><input name="email" required type="email" autoComplete="email" defaultValue={defaultEmail} placeholder="you@example.com" /></label>
      <button className="auth-submit" type="submit" disabled={busy}>{busy ? 'Sending…' : 'Send reset code'} <span>↗</span></button>
      <div className="otp-actions">
        <button type="button" className="auth-link-btn" onClick={() => go('signin', mode)}>← Back to sign in</button>
      </div>
      {error && <div className="auth-message" role="alert">{error}</div>}
    </form>
  </AuthShell>;
}

export function ResetPasswordPage({ email, mode, go, onDone }) {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState('');

  if (!email) {
    return <AuthShell go={go} eyebrow="PASSWORD RESET" title={<>Reset your <em>password.</em></>} text="Request a reset code with your email address first.">
      <button className="auth-submit" type="button" onClick={() => go('forgotPassword', mode)}>Enter your email <span>↗</span></button>
    </AuthShell>;
  }

  const submit = async event => {
    event.preventDefault();
    if (busy) return;
    setError('');
    const form = new FormData(event.currentTarget);
    const newPassword = form.get('newPassword');
    const confirmPassword = form.get('confirmPassword');
    if (!/^\d{6}$/.test(code)) { setError('Enter all 6 digits of the reset code.'); return; }
    if (newPassword.length < 8) { setError('New password must be at least 8 characters.'); return; }
    if (newPassword !== confirmPassword) { setError('The two passwords do not match.'); return; }
    setBusy(true);
    try {
      const response = await fetch(`${API_URL}/api/auth/reset-password`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, otp: code, newPassword }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Could not reset your password.');
      setDone(data.message || 'Password updated.');
    } catch (err) {
      setError(err instanceof TypeError ? 'Could not reach the server. Try again.' : err.message);
    } finally {
      setBusy(false);
    }
  };

  return <AuthShell go={go} eyebrow="PASSWORD RESET" title={<>Choose a <em>new password.</em></>} text="Enter the 6-digit reset code we sent to your email address, then choose a new password.">
    <div className="otp-target">Reset code sent to <strong>{email}</strong></div>
    {done ? <>
      <div className="otp-success" role="status">✓ {done}</div>
      <button className="auth-submit" type="button" onClick={() => onDone()}>Go to sign in <span>↗</span></button>
    </> : <form onSubmit={submit}>
      <label className="auth-field"><span>6-digit reset code</span>
        <OtpInput value={code} onChange={setCode} disabled={busy} />
      </label>
      <label className="auth-field"><span>New password</span><input name="newPassword" required type="password" minLength="8" maxLength="128" autoComplete="new-password" placeholder="At least 8 characters" /></label>
      <label className="auth-field"><span>Confirm new password</span><input name="confirmPassword" required type="password" minLength="8" maxLength="128" autoComplete="new-password" placeholder="Type it again" /></label>
      <button className="auth-submit" type="submit" disabled={busy}>{busy ? 'Updating…' : 'Reset password'} <span>↗</span></button>
      <div className="otp-actions">
        <button type="button" className="auth-link-btn" onClick={() => go('forgotPassword', mode)}>Send a new code</button>
        <button type="button" className="auth-link-btn" onClick={() => go('signin', mode)}>← Back to sign in</button>
      </div>
      <p className="auth-help">The reset code expires in 15 minutes and works only one time.</p>
      {error && <div className="auth-message" role="alert">{error}</div>}
    </form>}
  </AuthShell>;
}
