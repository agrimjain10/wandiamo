"use client";
import { FormEvent, useEffect, useState } from 'react';
import { Download, Lock, Save, ShieldCheck, Trash2, UserRound } from 'lucide-react';
import { useUser } from '@/components/AppShell';
import { request, Trip, User } from '@/lib/api';
import { Modal, notify } from '@/components/ui';

export default function Settings() {
  const { user, setUser } = useUser();
  const [tab, setTab] = useState<'Profile' | 'Security & data'>('Profile');
  const [name, setName] = useState('');
  const [pace, setPace] = useState('Balanced');
  const [diet, setDiet] = useState('No preference');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name);
      setPace(user.preferences?.pace || 'Balanced');
      setDiet(user.preferences?.diet || 'No preference');
    }
  }, [user]);

  async function profile(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please enter your name.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const value = await request<User>('/api/me', {
        method: 'PATCH',
        body: JSON.stringify({ name: name.trim(), preferences: { pace, diet } }),
      });
      setUser(value);
      notify('Profile saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save profile');
    } finally {
      setBusy(false);
    }
  }

  async function password(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const nextPassword = String(data.get('password') || '');
    if (nextPassword !== String(data.get('confirm') || '')) {
      setError('Your new passwords do not match.');
      return;
    }
    if (nextPassword.trim().length < 8) {
      setError('Password must contain at least 8 non-space characters.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await request('/api/me/password', {
        method: 'POST',
        body: JSON.stringify({ current_password: data.get('current_password'), password: nextPassword }),
      });
      form.reset();
      notify('Password updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update password');
    } finally {
      setBusy(false);
    }
  }

  async function exportData() {
    try {
      const trips = await request<Trip[]>('/api/trips');
      const blob = new Blob([JSON.stringify({ profile: user, trips }, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'wandiamo-workspace.json';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      notify('Workspace exported.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Export failed', 'error');
    }
  }

  async function confirmDeleteAccount(e: FormEvent) {
    e.preventDefault();
    setDeleting(true);
    setError('');
    try {
      await request('/api/me', {
        method: 'DELETE',
        body: JSON.stringify({ current_password: deletePassword }),
      });
      localStorage.removeItem('token');
      window.location.href = '/register';
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete account');
      setDeleting(false);
    }
  }

  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">ACCOUNT PREFERENCES</span>
          <h1>Settings</h1>
          <p>Update your travel defaults, security, and workspace exports.</p>
        </div>
      </div>

      <div className="segmented-tabs" role="tablist" aria-label="Settings sections">
        {[
          { label: 'Profile' as const, icon: UserRound },
          { label: 'Security & data' as const, icon: ShieldCheck },
        ].map((t) => (
          <button
            type="button"
            role="tab"
            aria-selected={tab === t.label}
            key={t.label}
            className={tab === t.label ? 'active' : ''}
            onClick={() => {
              setTab(t.label);
              setError('');
            }}
          >
            <t.icon size={15} />
            {t.label}
          </button>
        ))}
      </div>

      <div className="settings-content">
        {error && (
          <div className="alert error" role="alert">
            {error}
          </div>
        )}

        {tab === 'Profile' ? (
          <form className="panel settings-card" onSubmit={profile}>
            <div className="profile-heading">
              <span className="avatar big">{user?.name?.slice(0, 1).toUpperCase() || 'W'}</span>
              <div>
                <h2>Profile & defaults</h2>
                <p>Default pace and food preferences automatically pre-fill new trip drafts.</p>
              </div>
            </div>

            <div className="field-grid">
              <label className="field">
                Full name
                <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={100} />
              </label>
              <label className="field">
                Email address
                <input value={user?.email || ''} readOnly />
                <small>Linked to sign-in credentials.</small>
              </label>
            </div>

            <hr />
            <h3>Default trip preferences</h3>
            <div className="field-grid">
              <label className="field">
                Preferred pace
                <select value={pace} onChange={(e) => setPace(e.target.value)}>
                  {['Easygoing', 'Balanced', 'Full of adventure'].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
              <label className="field">
                Food preference
                <select value={diet} onChange={(e) => setDiet(e.target.value)}>
                  {['No preference', 'Vegetarian', 'Vegan', 'Halal', 'Gluten-free'].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
            </div>

            <footer>
              <button className="btn primary" disabled={busy}>
                <Save size={15} />
                {busy ? 'Saving…' : 'Save changes'}
              </button>
            </footer>
          </form>
        ) : (
          <div className="settings-stack">
            <form className="panel settings-card" onSubmit={password}>
              <div className="section-heading">
                <div>
                  <h2>Change password</h2>
                  <p>Use a unique passphrase of at least 8 characters.</p>
                </div>
                <Lock size={20} />
              </div>
              <label className="field">
                Current password
                <input name="current_password" type="password" autoComplete="current-password" required />
              </label>
              <div className="field-grid">
                <label className="field">
                  New password
                  <input name="password" type="password" minLength={8} maxLength={128} autoComplete="new-password" required />
                </label>
                <label className="field">
                  Confirm new password
                  <input name="confirm" type="password" minLength={8} maxLength={128} autoComplete="new-password" required />
                </label>
              </div>
              <button className="btn primary" disabled={busy}>
                {busy ? 'Updating…' : 'Update password'}
              </button>
            </form>

            <section className="panel settings-card">
              <h2>Export workspace</h2>
              <p>Download your profile, trips, notes, conversations, and expenses as a portable JSON backup.</p>
              <button type="button" className="btn secondary" onClick={exportData}>
                <Download size={15} />
                Export JSON backup
              </button>
            </section>

            <section className="panel settings-card danger-zone">
              <h2>Delete account</h2>
              <p>Permanently erase your account and every trip, checklist, note, and expense in your workspace.</p>
              <button type="button" className="btn danger-solid" onClick={() => setDeleteOpen(true)}>
                <Trash2 size={15} />
                Delete my account
              </button>
            </section>
          </div>
        )}
      </div>

      <Modal
        title="Delete your account?"
        open={deleteOpen}
        onClose={() => {
          setDeleteOpen(false);
          setDeletePassword('');
        }}
      >
        <p className="modal-copy">
          This permanently deletes your profile and all saved trips. Enter your current password to confirm.
        </p>
        <form onSubmit={confirmDeleteAccount}>
          <label className="field">
            Current password
            <input
              type="password"
              value={deletePassword}
              onChange={(e) => setDeletePassword(e.target.value)}
              required
              autoComplete="current-password"
            />
          </label>
          <footer className="modal-actions">
            <button
              type="button"
              className="btn secondary"
              onClick={() => {
                setDeleteOpen(false);
                setDeletePassword('');
              }}
            >
              Cancel
            </button>
            <button type="submit" className="btn danger-solid" disabled={deleting || !deletePassword}>
              {deleting ? 'Deleting…' : 'Permanently delete'}
            </button>
          </footer>
        </form>
      </Modal>
    </>
  );
}
