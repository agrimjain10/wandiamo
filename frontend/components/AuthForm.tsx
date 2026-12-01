"use client";
import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, CalendarDays, Compass, Eye, EyeOff, Loader2, MapPin, ShieldCheck, X } from 'lucide-react';
import { request } from '@/lib/api';

export function AuthCard({
  initialRegister = false,
  redirectTo,
  modalMode = false,
  onClose,
}: {
  initialRegister?: boolean;
  redirectTo?: string;
  modalMode?: boolean;
  onClose?: () => void;
}) {
  const [register, setRegister] = useState(initialRegister);
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [password, setPassword] = useState('');
  const [query, setQuery] = useState('');

  useEffect(() => {
    setRegister(initialRegister);
  }, [initialRegister]);

  useEffect(() => {
    setQuery(window.location.search);
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    const data = new FormData(event.currentTarget);
    try {
      const result = await request<{ token: string }>('/api/' + (register ? 'register' : 'login'), {
        method: 'POST',
        body: JSON.stringify({
          email: data.get('email'),
          password: data.get('password'),
          ...(register ? { name: data.get('name') } : {}),
        }),
      });
      localStorage.setItem('token', result.token);
      if (redirectTo) {
        window.location.href = redirectTo;
        return;
      }
      const params = new URLSearchParams(window.location.search);
      const destination = params.get('destination');
      const next = params.get('next');
      window.location.href =
        next && ['/explore', '/trips/new', '/dashboard'].some((path) => next === path || next.startsWith(path + '?'))
          ? next
          : destination
          ? '/trips/new?destination=' + encodeURIComponent(destination)
          : '/dashboard';
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Please try again');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-card" style={{ position: 'relative' }}>
      {modalMode && onClose && (
        <button
          type="button"
          className="icon-btn"
          aria-label="Close sign in dialog"
          onClick={onClose}
          style={{ position: 'absolute', top: 14, right: 14, zIndex: 10, background: 'rgba(255,255,255,0.92)' }}
        >
          <X size={16} />
        </button>
      )}
      <section className="auth-form-side">
        <div className="auth-form-inner">
          <span className="arch-overview-tag" style={{ marginBottom: 12 }}>
            {register ? 'Start Your Workspace' : 'Welcome Back'}
          </span>
          <h1>{register ? 'Create your account.' : 'Sign in to Wandiamo.'}</h1>
          <p>
            {register
              ? 'Save routes, track group expenses, and keep every journey detail organized.'
              : 'Pick up your itineraries, checklists, and saved destinations right where you left off.'}
          </p>
          <form onSubmit={submit}>
            {register && (
              <label className="field">
                Full name
                <input name="name" autoComplete="name" placeholder="Agrim Jain" maxLength={100} required />
              </label>
            )}
            <label className="field">
              Email address
              <input name="email" autoComplete="email" type="email" placeholder="you@example.com" required />
            </label>
            <label className="field">
              Password
              <div className="password-input">
                <input
                  name="password"
                  type={show ? 'text' : 'password'}
                  autoComplete={register ? 'new-password' : 'current-password'}
                  minLength={register ? 8 : undefined}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={register ? 'At least 8 characters' : 'Your password'}
                  required
                />
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => setShow(!show)}
                  aria-label={show ? 'Hide password' : 'Show password'}
                >
                  {show ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </label>
            {register && password && (
              <div className="password-strength">
                <span style={{ width: Math.min(password.length / 12, 1) * 100 + '%' }} />
                <small>
                  {password.length < 8
                    ? 'At least 8 characters required'
                    : password.length < 12
                    ? 'Good length — a longer passphrase is stronger'
                    : 'Strong passphrase'}
                </small>
              </div>
            )}
            {error && (
              <div className="alert error" role="alert">
                {error}
              </div>
            )}
            <button className="btn primary full large" disabled={busy}>
              {busy ? (
                <>
                  <Loader2 className="spin" size={17} />
                  {register ? 'Creating account…' : 'Signing in…'}
                </>
              ) : (
                <>
                  {register ? 'Create account' : 'Sign in'}
                  <ArrowUpRight size={17} />
                </>
              )}
            </button>
          </form>
          <p className="auth-switch">
            {register ? 'Already have an account?' : 'New to Wandiamo?'}{' '}
            {modalMode ? (
              <button
                type="button"
                className="text-link"
                onClick={() => {
                  setRegister(!register);
                  setError('');
                }}
              >
                {register ? 'Sign in' : 'Create an account'}
              </button>
            ) : (
              <Link href={(register ? '/login' : '/register') + query}>
                {register ? 'Sign in' : 'Create an account'}
              </Link>
            )}
          </p>
          <span className="auth-security">
            <ShieldCheck size={14} />
            Private workspace — trips stay hidden unless you share a link.
          </span>
        </div>
      </section>

      <aside className="auth-photo">
        <img src="/images/spiti-valley.jpg" alt="Indigo twilight over Spiti Valley monastery and peaks" />
        <div className="auth-photo-overlay" />
        <div className="auth-photo-caption">
          <div className="auth-mini-preview">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                <img src="/images/pondicherry-coast.jpg" alt="Pondicherry courtyard" className="auth-mini-thumb" />
                <div style={{ minWidth: 0 }}>
                  <strong style={{ display: 'block', fontSize: 13, color: '#fff' }}>Bengaluru → Spiti &amp; Coast</strong>
                  <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.74)', display: 'flex', alignItems: 'center', gap: 4 }}>
                    <MapPin size={11} /> Seamless Workspace
                  </span>
                </div>
              </div>
              <span className="arch-story-anchor mono" style={{ padding: '4px 10px', fontSize: 11, flexShrink: 0 }}>
                ₹24,000
              </span>
            </div>
            <div style={{ display: 'flex', gap: 14, fontSize: 11, color: 'rgba(255,255,255,0.76)', borderTop: '1px solid rgba(255,255,255,0.14)', paddingTop: 8, marginTop: 10 }}>
              <span>
                <CalendarDays size={11} style={{ display: 'inline', marginRight: 4 }} />Day-by-day timing
              </span>
              <span>
                <Compass size={11} style={{ display: 'inline', marginRight: 4 }} />Live group splits
              </span>
            </div>
          </div>
          <h2>Stay Close to Nature. Plan Every Detail.</h2>
          <p>Transit timings, station guides, live weather, and shared budgets in one unified flow.</p>
        </div>
      </aside>
    </div>
  );
}

export default function AuthForm({ register = false }: { register?: boolean }) {
  return (
    <div className="auth-arch-stage arch-grid-lines">
      <div className="auth-arch-bg">
        <img src="/images/hero-sanctuary.jpg" alt="Architectural sanctuary overlooking misty valleys" />
      </div>
      <AuthCard initialRegister={register} />
    </div>
  );
}
