"use client";
import { FormEvent, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, CalendarDays, Check, Compass, Loader2, MapPin, Users, Wallet } from 'lucide-react';
import { request, Trip, money, niceDate } from '@/lib/api';
import { photoFor } from '@/lib/destinations';
import { useUser } from '@/components/AppShell';
import AIBrief, { Draft } from '@/components/AIBrief';

const interests = ['Nature', 'Local food', 'History', 'Adventure', 'Markets', 'Beaches', 'Culture', 'Photography', 'Wellness', 'Nightlife'];

export default function NewTrip() {
  const router = useRouter();
  const { user } = useUser();
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    origin: '',
    destination: '',
    start_date: '',
    end_date: '',
    travelers: '2',
    budget: '',
    trip_brief: '',
    pace: 'Balanced',
    language: 'English',
    travel_mode: 'Flexible',
  });
  const [selected, setSelected] = useState<string[]>(['Nature', 'Local food']);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setForm((previous) => {
      const next = { ...previous };
      (['origin', 'destination', 'start_date', 'end_date', 'travelers', 'budget', 'trip_brief', 'pace', 'language', 'travel_mode'] as const).forEach(
        (key) => {
          const value = params.get(key);
          if (value) next[key] = value;
        }
      );
      return next;
    });
    const preferred = params.get('interests');
    if (preferred) setSelected(preferred.split(',').map((value) => value.trim()).filter(Boolean));
  }, []);

  useEffect(() => {
    if (user?.preferences) {
      setForm((p) => ({
        ...p,
        pace: new URLSearchParams(window.location.search).has('pace') ? p.pace : user.preferences.pace || p.pace,
        trip_brief:
          p.trip_brief ||
          (user.preferences.diet && user.preferences.diet !== 'No preference' ? 'Food preference: ' + user.preferences.diet : ''),
      }));
    }
  }, [user]);

  function change(key: keyof typeof form, value: string) {
    setForm((p) => ({ ...p, [key]: value }));
    setError('');
  }

  function applyDraft(draft: Draft, brief: string) {
    setForm((previous) => ({
      ...previous,
      origin: draft.origin || previous.origin,
      destination: draft.destination || previous.destination,
      start_date: draft.start_date || previous.start_date,
      end_date: draft.end_date || previous.end_date,
      travelers: draft.travelers ? String(draft.travelers) : previous.travelers,
      budget: draft.budget !== null ? String(draft.budget) : previous.budget,
      travel_mode: draft.travel_mode,
      pace: draft.pace,
      language: draft.language,
      trip_brief: brief + (draft.days ? '\nTotal travel window: ' + draft.days + ' days, including getting there and returning.' : ''),
    }));
    if (draft.interests.length) setSelected(draft.interests);
    setStep(0);
    setError('');
  }

  const duration =
    form.start_date && form.end_date
      ? Math.floor((new Date(form.end_date + 'T12:00:00').getTime() - new Date(form.start_date + 'T12:00:00').getTime()) / 86400000) + 1
      : 0;

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    if (step === 0) {
      if (form.destination.trim().length < 2) {
        setError('Please enter a valid destination name.');
        return;
      }
      if (!form.start_date || !form.end_date || duration < 1) {
        setError('Return date must be on or after the departure date.');
        return;
      }
      if (duration > 21) {
        setError('Choose up to 21 days so the itinerary stays practical.');
        return;
      }
    }
    if (step < 2) {
      setStep(step + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setBusy(true);
    try {
      const trip = await request<Trip>('/api/trips', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          origin: form.origin.trim() || null,
          destination: form.destination.trim(),
          travelers: Number(form.travelers),
          budget: form.budget !== '' ? Number(form.budget) : null,
          interests: selected.join(', '),
          trip_brief: form.trip_brief + '\nPreferred pace: ' + form.pace + '\nResponse language: ' + form.language,
        }),
      });
      try {
        await request('/api/trips/' + trip.id + '/generate', { method: 'POST' });
      } catch {
        /* Saved trip can still be opened and planned from its workspace. */
      }
      router.push('/trips/' + trip.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save this trip');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="create-page">
      <div className="wizard-topbar">
        <Link href="/trips" className="back-link">
          <ArrowLeft size={15} />
          Back to trips
        </Link>
        <Link className="text-link" href="/explore">
          Not sure where? Find an escape
          <ArrowRight size={15} />
        </Link>
      </div>

      <div className="create-heading">
        <span className="eyebrow">NEW TRIP WORKSPACE</span>
        <h1>Plan your journey</h1>
        <p>Set your dates, group size, and budget — you can customize every stop afterward.</p>
      </div>

      <AIBrief apply={applyDraft} />

      <div className="wizard-progress">
        {['The essentials', 'Pace & interests', 'Review & create'].map((s, i) => (
          <button
            type="button"
            key={s}
            onClick={() => {
              if (i < step) setStep(i);
            }}
            disabled={i > step}
          >
            <span className={step >= i ? 'active' : ''}>{step > i ? <Check size={14} /> : i + 1}</span>
            <strong>{s}</strong>
            {i < 2 && <i />}
          </button>
        ))}
      </div>

      <div className="create-layout">
        <form className="create-form panel" onSubmit={submit}>
          <div className="form-section-title">
            <span className="mono">0{step + 1}</span>
            <div>
              <h2>{['Where and when?', 'What makes this trip yours?', 'Ready to open your workspace?'][step]}</h2>
              <p>
                {
                  [
                    'Origin, destination, travel dates, and group budget.',
                    'Pace, travel style, and special notes.',
                    'Your workspace opens right away while the itinerary is assembled.',
                  ][step]
                }
              </p>
            </div>
          </div>

          {step === 0 && (
            <>
              <div className="field-grid">
                <label className="field">
                  Starting city <small>Optional</small>
                  <input placeholder="e.g. Delhi or Jalandhar" value={form.origin} onChange={(e) => change('origin', e.target.value)} maxLength={120} />
                </label>
                <label className="field">
                  Destination
                  <input
                    placeholder="e.g. Manali, Goa, Udaipur"
                    value={form.destination}
                    onChange={(e) => change('destination', e.target.value)}
                    maxLength={120}
                    minLength={2}
                    required
                  />
                </label>
              </div>
              <div className="field-grid">
                <label className="field">
                  Departure date
                  <input type="date" value={form.start_date} onChange={(e) => change('start_date', e.target.value)} required />
                </label>
                <label className="field">
                  Return date
                  <input
                    type="date"
                    value={form.end_date}
                    min={form.start_date || undefined}
                    onChange={(e) => change('end_date', e.target.value)}
                    required
                  />
                </label>
              </div>
              <div className="field-grid">
                <label className="field">
                  Travelers
                  <input
                    type="number"
                    min="1"
                    max="20"
                    value={form.travelers}
                    onChange={(e) => change('travelers', e.target.value)}
                    required
                  />
                </label>
                <label className="field">
                  Total group budget (INR)
                  <input
                    type="number"
                    min="0"
                    placeholder="e.g. 25000"
                    value={form.budget}
                    onChange={(e) => change('budget', e.target.value)}
                  />
                </label>
              </div>
              <label className="field">
                Preferred travel mode
                <select value={form.travel_mode} onChange={(e) => change('travel_mode', e.target.value)}>
                  {['Flexible', 'Train', 'Bus', 'Car', 'Bike', 'Flight'].map((mode) => (
                    <option key={mode}>{mode}</option>
                  ))}
                </select>
              </label>
              <p className="field-note">
                Dates include leaving home and arriving back. Budget is for the whole group (leave blank if undecided).
              </p>
            </>
          )}

          {step === 1 && (
            <>
              <label className="field">Ideal pace</label>
              <div className="pace-options">
                {[
                  { name: 'Easygoing', text: 'Slow mornings and unhurried evenings.' },
                  { name: 'Balanced', text: 'A mix of sightseeing and open rest time.' },
                  { name: 'Full of adventure', text: 'Packed days making the most of every stop.' },
                ].map((p) => (
                  <button
                    type="button"
                    key={p.name}
                    className={form.pace === p.name ? 'selected' : ''}
                    onClick={() => change('pace', p.name)}
                  >
                    <strong>{p.name}</strong>
                    <span>{p.text}</span>
                    {form.pace === p.name && <Check size={15} />}
                  </button>
                ))}
              </div>

              <label className="field">What do you enjoy?</label>
              <div className="interest-options">
                {interests.map((i) => (
                  <button
                    type="button"
                    key={i}
                    className={selected.includes(i) ? 'selected' : ''}
                    onClick={() => setSelected((s) => (s.includes(i) ? s.filter((x) => x !== i) : [...s, i]))}
                  >
                    {selected.includes(i) && <Check size={12} />} {i}
                  </button>
                ))}
              </div>

              <label className="field">
                Itinerary language
                <select value={form.language} onChange={(e) => change('language', e.target.value)}>
                  <option>English</option>
                  <option>Hinglish (Roman Hindi)</option>
                </select>
              </label>

              <label className="field">
                Additional notes
                <textarea
                  value={form.trip_brief}
                  onChange={(e) => change('trip_brief', e.target.value)}
                  placeholder="Dietary preferences, must-visit spots, or accessibility needs…"
                  maxLength={1500}
                />
              </label>
            </>
          )}

          {step === 2 && (
            <div className="review">
              <div>
                <MapPin size={18} />
                <span>Destination</span>
                <strong>{form.origin ? `${form.origin} → ${form.destination}` : form.destination}</strong>
              </div>
              <div>
                <CalendarDays size={18} />
                <span>Dates</span>
                <strong>
                  {niceDate(form.start_date)} — {niceDate(form.end_date)} ({duration > 0 ? `${duration} days` : 'check dates'})
                </strong>
              </div>
              <div>
                <Users size={18} />
                <span>Group & mode</span>
                <strong>
                  {form.travelers} traveler{Number(form.travelers) === 1 ? '' : 's'} · {form.travel_mode} · {form.pace}
                </strong>
              </div>
              <div>
                <Wallet size={18} />
                <span>Budget</span>
                <strong className="mono">{form.budget !== '' ? money(Number(form.budget)) : 'Open budget'}</strong>
              </div>
              <div className="review-interests">
                <span>Interests</span>
                <p>{selected.join(' · ') || 'General sightseeing'}</p>
              </div>
              {form.trip_brief && <p className="review-brief">“{form.trip_brief}”</p>}
              <div className="small-notice">
                <Compass size={17} />
                <span>Your trip saves right away and builds your itinerary in the background.</span>
              </div>
            </div>
          )}

          {error && (
            <div className="alert error" role="alert">
              {error}
            </div>
          )}

          <div className="wizard-actions">
            {step > 0 ? (
              <button className="btn secondary" type="button" onClick={() => setStep(step - 1)}>
                <ArrowLeft size={15} />
                Back
              </button>
            ) : (
              <Link className="text-link muted" href="/trips">
                Cancel
              </Link>
            )}
            <button className="btn primary" disabled={busy}>
              {busy ? (
                <>
                  <Loader2 className="spin" size={16} />
                  Saving trip…
                </>
              ) : (
                <>
                  {step === 2 ? 'Create trip workspace' : 'Continue'}
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </div>
        </form>

        <aside className="create-preview">
          <div className="preview-photo">
            <img src={photoFor(form.destination || 'Manali')} alt="Destination inspiration" />
            <div />
            <span>
              <small>TRIP PREVIEW</small>
              <h2>{form.destination || 'Somewhere new.'}</h2>
              {duration > 0 && (
                <p>
                  {duration} day{duration === 1 ? '' : 's'} · {form.travelers} traveler{Number(form.travelers) === 1 ? '' : 's'}
                </p>
              )}
            </span>
          </div>
          <div className="preview-promise panel">
            <Compass size={22} />
            <h3>Editable down to every stop</h3>
            <p>Reorder activities, log group expenses, and export a printable PDF or calendar file anytime.</p>
            <span>
              <Check size={13} /> Day-by-day route timeline
            </span>
            <span>
              <Check size={13} /> Expense tracker & split settlement
            </span>
            <span>
              <Check size={13} /> Railheads, map & 7-day weather
            </span>
          </div>
        </aside>
      </div>
    </div>
  );
}
