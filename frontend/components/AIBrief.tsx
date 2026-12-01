"use client";
import { FormEvent, useState } from 'react';
import { ArrowUpRight, Check, FileText, Loader2 } from 'lucide-react';
import { request } from '@/lib/api';

export type Draft = {
  origin: string | null;
  destination: string | null;
  start_date: string | null;
  end_date: string | null;
  days: number | null;
  travelers: number | null;
  budget: number | null;
  travel_mode: string;
  pace: string;
  language: string;
  interests: string[];
  note: string;
};

export default function AIBrief({ apply }: { apply: (draft: Draft, brief: string) => void }) {
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');

  async function understand(event: FormEvent) {
    event.preventDefault();
    setError('');
    setDone('');
    setBusy(true);
    try {
      const result = await request<{ draft: Draft }>('/api/ai/understand-trip', {
        method: 'POST',
        body: JSON.stringify({ message }),
        signal: AbortSignal.timeout(22000),
      });
      apply(result.draft, message);
      setDone(result.draft.note || 'Details filled in below. Review dates and budget before creating.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not parse this brief.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="ai-brief panel">
      <div className="ai-brief-head">
        <span className="ai-tool-icon">
          <FileText size={19} />
        </span>
        <div>
          <span className="eyebrow">QUICK BRIEF PARSER</span>
          <h2>Describe your trip in plain words</h2>
          <p>Write naturally in English or Hinglish — we’ll extract fields below for you to review.</p>
        </div>
      </div>
      <form onSubmit={understand}>
        <textarea
          aria-label="Describe your trip"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          maxLength={1000}
          minLength={8}
          required
          placeholder="e.g. Delhi se Manali, 2 people, 5 days, total budget 18k. Bus se jana hai, local food aur nature pasand hai…"
        />
        <button className="btn primary" disabled={busy || message.trim().length < 8}>
          {busy ? (
            <>
              <Loader2 size={15} className="spin" />
              Reading…
            </>
          ) : (
            <>
              Fill form
              <ArrowUpRight size={15} />
            </>
          )}
        </button>
      </form>
      {error && (
        <p className="ai-tool-error" role="alert">
          {error}
        </p>
      )}
      {done && (
        <p className="ai-tool-success" role="status">
          <Check size={15} />
          {done}
        </p>
      )}
    </section>
  );
}
