import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { hasSupabaseConfig } from '../supabaseClient';

/**
 * Auth — login / signup / forgot-password gate.
 *
 * Rendered by App.jsx when there is no active session. View state toggles
 * between three forms. Uses Propel's themed styles inline (this page renders
 * BEFORE ThemeProvider has applied, so we use safe defaults that read in
 * both light/dark OS preferences).
 */

const VIEW = { LOGIN: 'login', SIGNUP: 'signup', RESET: 'reset', CHECK_EMAIL: 'check_email' };

function Auth() {
  const { signIn, signUp, resetPassword } = useAuth();
  const [view, setView] = useState(VIEW.LOGIN);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);   // { type: 'error'|'info', text }

  const setError = (text) => setMessage({ type: 'error', text });
  const setInfo = (text) => setMessage({ type: 'info', text });
  const clearMessage = () => setMessage(null);

  const switchView = (next) => {
    setView(next);
    clearMessage();
    setPassword('');
    setConfirm('');
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    clearMessage();
    if (!email || !password) return setError('Enter your email and password.');
    setBusy(true);
    const { error } = await signIn(email, password);
    setBusy(false);
    if (error) setError(error.message);
    // On success, AuthProvider's listener updates session and App.jsx swaps in the main app.
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    clearMessage();
    if (!email || !password) return setError('Enter your email and password.');
    if (password.length < 8) return setError('Password must be at least 8 characters.');
    if (password !== confirm) return setError('Passwords do not match.');
    setBusy(true);
    const { data, error } = await signUp(email, password);
    setBusy(false);
    if (error) return setError(error.message);
    // If email confirmation is required (default), session will be null until verified
    if (!data.session) {
      setView(VIEW.CHECK_EMAIL);
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    clearMessage();
    if (!email) return setError('Enter your email.');
    setBusy(true);
    const { error } = await resetPassword(email);
    setBusy(false);
    if (error) return setError(error.message);
    setInfo('Reset link sent. Check your email.');
  };

  // ----- Styles (inline so this page works before ThemeProvider mounts) -----
  const pageStyle = {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '24px',
    background: 'linear-gradient(180deg, #0a1736 0%, #050a1c 18%, #000000 50%)',
    fontFamily: "'Inter', system-ui, sans-serif",
    color: '#ffffff'
  };
  const cardStyle = {
    width: '100%',
    maxWidth: '400px',
    padding: '32px',
    background: 'rgba(255, 255, 255, 0.06)',
    backdropFilter: 'blur(20px) saturate(1.3)',
    WebkitBackdropFilter: 'blur(20px) saturate(1.3)',
    border: '1px solid rgba(255, 255, 255, 0.14)',
    borderRadius: '14px',
    boxShadow: '0 24px 60px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.12)'
  };
  const labelStyle = {
    display: 'block',
    fontSize: '12px',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
    marginBottom: '6px',
    color: 'rgba(255, 255, 255, 0.68)'
  };
  const inputStyle = {
    width: '100%',
    padding: '10px 12px',
    fontSize: '14px',
    fontFamily: 'inherit',
    background: 'rgba(255, 255, 255, 0.08)',
    border: '1px solid rgba(255, 255, 255, 0.16)',
    borderRadius: '8px',
    color: '#ffffff',
    marginBottom: '16px',
    boxSizing: 'border-box'
  };
  const primaryBtn = {
    width: '100%',
    padding: '12px 16px',
    fontSize: '14px',
    fontWeight: '600',
    fontFamily: 'inherit',
    background: '#6088fb',
    color: '#ffffff',
    border: 'none',
    borderRadius: '8px',
    cursor: busy ? 'not-allowed' : 'pointer',
    opacity: busy ? 0.6 : 1,
    transition: 'background 0.15s ease'
  };
  const linkBtn = {
    background: 'transparent',
    border: 'none',
    color: '#6088fb',
    fontSize: '13px',
    fontWeight: '500',
    cursor: 'pointer',
    padding: 0,
    fontFamily: 'inherit'
  };

  const propellerLogo = (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '24px' }}>
      <svg viewBox="0 0 32 32" width="44" height="44" aria-label="Propel">
        <circle cx="16" cy="16" r="13.8" fill="none" stroke="#6088fb" strokeWidth="4.2" />
        <g fill="#6088fb">
          <path d="M 16 14.5 C 14.2 12.6 13.5 8 14.2 5 C 14.8 3 17.2 3 17.8 5 C 18.5 8 17.8 12.6 16 14.5 Z" />
          <path d="M 16 14.5 C 14.2 12.6 13.5 8 14.2 5 C 14.8 3 17.2 3 17.8 5 C 18.5 8 17.8 12.6 16 14.5 Z" transform="rotate(120 16 16)" />
          <path d="M 16 14.5 C 14.2 12.6 13.5 8 14.2 5 C 14.8 3 17.2 3 17.8 5 C 18.5 8 17.8 12.6 16 14.5 Z" transform="rotate(240 16 16)" />
        </g>
        <circle cx="16" cy="16" r="1.9" fill="#6088fb" />
      </svg>
      <h1 style={{ fontFamily: "'Inter', system-ui, sans-serif", fontSize: '30px', fontWeight: '700', margin: '0 0 0 10px', letterSpacing: '-1px' }}>
        <span style={{ color: '#6088fb' }}>prop</span>el<span style={{ color: '#6088fb' }}>.</span>
      </h1>
    </div>
  );

  const messageBanner = message ? (
    <div style={{
      padding: '10px 12px',
      marginBottom: '16px',
      borderRadius: '8px',
      fontSize: '13px',
      background: message.type === 'error' ? 'rgba(251, 113, 133, 0.15)' : 'rgba(96, 136, 251, 0.15)',
      border: `1px solid ${message.type === 'error' ? 'rgba(251, 113, 133, 0.35)' : 'rgba(96, 136, 251, 0.35)'}`,
      color: message.type === 'error' ? '#fb7185' : '#6088fb'
    }}>{message.text}</div>
  ) : null;

  if (!hasSupabaseConfig) {
    return (
      <div style={pageStyle}>
        <div style={cardStyle}>
          {propellerLogo}
          <div style={{ fontSize: '14px', textAlign: 'center', color: '#fb7185' }}>
            Supabase credentials are missing. Add <code style={{ background: 'rgba(255,255,255,0.1)', padding: '2px 6px', borderRadius: '4px' }}>REACT_APP_SUPABASE_URL</code> and{' '}
            <code style={{ background: 'rgba(255,255,255,0.1)', padding: '2px 6px', borderRadius: '4px' }}>REACT_APP_SUPABASE_ANON_KEY</code> to <code>.env.local</code> and restart.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={pageStyle}>
      <div style={cardStyle}>
        {propellerLogo}

        {view === VIEW.LOGIN && (
          <form onSubmit={handleLogin}>
            <h2 style={{ fontSize: '18px', fontWeight: '600', margin: '0 0 20px 0', textAlign: 'center' }}>Sign in to your account</h2>
            {messageBanner}
            <label style={labelStyle}>Email</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} style={inputStyle} autoComplete="email" required />
            <label style={labelStyle}>Password</label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} style={inputStyle} autoComplete="current-password" required />
            <button type="submit" style={primaryBtn} disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '18px', fontSize: '13px' }}>
              <button type="button" style={linkBtn} onClick={() => switchView(VIEW.RESET)}>Forgot password?</button>
              <button type="button" style={linkBtn} onClick={() => switchView(VIEW.SIGNUP)}>Create account</button>
            </div>
          </form>
        )}

        {view === VIEW.SIGNUP && (
          <form onSubmit={handleSignup}>
            <h2 style={{ fontSize: '18px', fontWeight: '600', margin: '0 0 20px 0', textAlign: 'center' }}>Create your account</h2>
            {messageBanner}
            <label style={labelStyle}>Email</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} style={inputStyle} autoComplete="email" required />
            <label style={labelStyle}>Password</label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} style={inputStyle} autoComplete="new-password" required minLength={8} />
            <label style={labelStyle}>Confirm password</label>
            <input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} style={inputStyle} autoComplete="new-password" required />
            <button type="submit" style={primaryBtn} disabled={busy}>{busy ? 'Creating…' : 'Create account'}</button>
            <div style={{ textAlign: 'center', marginTop: '18px', fontSize: '13px' }}>
              <button type="button" style={linkBtn} onClick={() => switchView(VIEW.LOGIN)}>Already have an account? Sign in</button>
            </div>
          </form>
        )}

        {view === VIEW.RESET && (
          <form onSubmit={handleReset}>
            <h2 style={{ fontSize: '18px', fontWeight: '600', margin: '0 0 8px 0', textAlign: 'center' }}>Reset your password</h2>
            <p style={{ fontSize: '13px', color: 'rgba(255,255,255,0.68)', textAlign: 'center', margin: '0 0 20px 0' }}>
              We'll email you a link to set a new password.
            </p>
            {messageBanner}
            <label style={labelStyle}>Email</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} style={inputStyle} autoComplete="email" required />
            <button type="submit" style={primaryBtn} disabled={busy}>{busy ? 'Sending…' : 'Send reset link'}</button>
            <div style={{ textAlign: 'center', marginTop: '18px', fontSize: '13px' }}>
              <button type="button" style={linkBtn} onClick={() => switchView(VIEW.LOGIN)}>Back to sign in</button>
            </div>
          </form>
        )}

        {view === VIEW.CHECK_EMAIL && (
          <div style={{ textAlign: 'center' }}>
            <h2 style={{ fontSize: '18px', fontWeight: '600', margin: '0 0 12px 0' }}>Check your inbox</h2>
            <p style={{ fontSize: '14px', color: 'rgba(255,255,255,0.68)', lineHeight: 1.5, margin: '0 0 20px 0' }}>
              We sent a confirmation link to <strong style={{ color: '#ffffff' }}>{email}</strong>. Click it to activate your account, then come back here to sign in.
            </p>
            <button type="button" style={primaryBtn} onClick={() => switchView(VIEW.LOGIN)}>Back to sign in</button>
          </div>
        )}
      </div>
    </div>
  );
}

export default Auth;
