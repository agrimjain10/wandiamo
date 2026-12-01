"use client";
import { FormEvent, useEffect, useRef, useState } from 'react';
import { ArrowUp, Check, CheckCheck, FileText, Loader2, Plus, Save } from 'lucide-react';
import { Plan, Trip, Workspace } from '@/lib/api';

const ESSENTIALS = [
  'Government ID and booking copies',
  'Phone charger and power bank',
  'Personal medication',
  'Comfortable walking shoes',
  'Reusable water bottle',
];

function mergePacking(list: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of [...ESSENTIALS, ...list]) {
    const item = raw.trim();
    if (!item) continue;
    const norm = item.toLowerCase();
    // Avoid near-duplicate essentials from starter/route output
    if (
      seen.has(norm) ||
      (norm.includes('government id') && Array.from(seen).some((s) => s.includes('government id'))) ||
      (norm.includes('medication') && Array.from(seen).some((s) => s.includes('medication'))) ||
      (norm.includes('power') && norm.includes('charg') && Array.from(seen).some((s) => s.includes('charger')))
    ) {
      continue;
    }
    seen.add(norm);
    out.push(item);
  }
  return out;
}

export function PackingPanel({
  trip,
  plan,
  save,
}: {
  trip: Trip;
  plan: Plan;
  save: (value: Partial<Workspace>) => Promise<void>;
}) {
  const checked = trip.workspace.checked || [];
  const items = mergePacking(plan.packing_list);
  const done = items.filter((i) => checked.includes('pack::' + i)).length;

  return (
    <section className="panel packing-panel">
      <div className="section-heading">
        <div>
          <span className="eyebrow">PACKING CHECKLIST</span>
          <h2>Pack what matters</h2>
          <p>
            {done} of {items.length} items packed
          </p>
        </div>
        <span className="packing-percent mono">{items.length ? Math.round((done / items.length) * 100) : 0}%</span>
      </div>
      <div className="packing-progress">
        <span style={{ width: (items.length ? (done / items.length) * 100 : 0) + '%' }} />
      </div>
      <div className="packing-grid">
        {items.map((item) => {
          const key = 'pack::' + item;
          const complete = checked.includes(key);
          return (
            <button
              type="button"
              className={'packing-item ' + (complete ? 'checked' : '')}
              key={item}
              onClick={() =>
                save({ checked: complete ? checked.filter((x) => x !== key) : [...checked, key] }).catch(() => {})
              }
            >
              <span>{complete && <Check size={14} />}</span>
              {item}
            </button>
          );
        })}
      </div>
      <div className="small-notice">
        <CheckCheck size={18} />
        Your packing progress saves automatically with this trip.
      </div>
    </section>
  );
}

export function NotesPanel({
  trip,
  save,
}: {
  trip: Trip;
  save: (value: Partial<Workspace>) => Promise<void>;
}) {
  const [notes, setNotes] = useState(trip.workspace.notes || '');
  const [busy, setBusy] = useState(false);

  return (
    <section className="panel notes-panel">
      <div className="section-heading">
        <div>
          <span className="eyebrow">PRIVATE FIELD NOTES</span>
          <h2>Booking codes, cafes & ideas</h2>
          <p>Only visible to your account — excluded from public shared links.</p>
        </div>
        <FileText size={22} />
      </div>
      <textarea
        value={notes}
        maxLength={20000}
        onChange={(e) => setNotes(e.target.value)}
        placeholder="PNR numbers, homestay contact, friend recommendations…"
        aria-label="Private trip notes"
      />
      <footer>
        <span className="mono">{notes.length.toLocaleString()} / 20,000 characters</span>
        <button
          type="button"
          className="btn primary"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              await save({ notes });
            } catch {
            } finally {
              setBusy(false);
            }
          }}
        >
          <Save size={15} />
          {busy ? 'Saving…' : 'Save notes'}
        </button>
      </footer>
    </section>
  );
}

export function ChatPanel({
  trip,
  busy,
  send,
}: {
  trip: Trip;
  busy: boolean;
  send: (message: string) => Promise<void>;
}) {
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const end = useRef<HTMLDivElement>(null);
  const messages = trip.workspace.chat || [];

  useEffect(() => {
    end.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages.length, busy]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!message.trim()) return;
    setError('');
    try {
      await send(message);
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Please try again');
    }
  }

  return (
    <section className="panel chat-workspace">
      <header>
        <span className="assistant-avatar">W</span>
        <div>
          <h2>Edit my itinerary</h2>
          <p>Request route edits, slower mornings, or budget adjustments.</p>
        </div>
        <span className="assistant-status">
          <i />
          {busy ? 'Updating' : 'Ready'}
        </span>
      </header>
      <div className="chat-messages">
        {!messages.length && (
          <div className="chat-welcome">
            <span className="assistant-avatar large">W</span>
            <h3>Adjust the plan naturally</h3>
            <p>Ask for slower pacing, vegetarian dining spots, or lower daily spend.</p>
            <div>
              {['Make day two more relaxed', 'Add vegetarian food options', 'Reduce the overall budget'].map((prompt) => (
                <button type="button" key={prompt} onClick={() => setMessage(prompt)}>
                  {prompt}
                  <Plus size={13} />
                </button>
              ))}
            </div>
          </div>
        )}
        {messages.map((m, i) => (
          <article key={i} className={'chat-message ' + m.role}>
            <span>{m.role === 'user' ? 'You' : 'Wandiamo'}</span>
            <p>{m.content}</p>
            <time>
              {new Date(m.at + (m.at.endsWith('Z') ? '' : 'Z')).toLocaleTimeString('en-IN', {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </time>
          </article>
        ))}
        {busy && (
          <div className="chat-thinking">
            <Loader2 className="spin" size={15} />
            Updating your saved itinerary…
          </div>
        )}
        <div ref={end} />
      </div>
      {error && (
        <div className="alert error" role="alert">
          {error}
        </div>
      )}
      <form className="chat-composer" onSubmit={submit}>
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              submit(e);
            }
          }}
          maxLength={1000}
          placeholder="What would you like to change?"
          aria-label="Message to travel assistant"
        />
        <button type="submit" className="btn primary" disabled={busy || !message.trim()} aria-label="Send message">
          <ArrowUp size={19} />
        </button>
      </form>
      <p className="chat-footnote">Enter to send · Shift + Enter for new line.</p>
    </section>
  );
}
