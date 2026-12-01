"use client";
import { FormEvent, useState } from 'react';
import { ArrowUp, Check, Compass, Loader2, MessageCircle, Route } from 'lucide-react';
import { ChatMessage, Plan, request, Trip, Workspace } from '@/lib/api';
import { ChatPanel } from '@/components/trip/WorkspacePanels';

export function AssistantDesk({
  trip,
  busy,
  send,
  refresh,
}: {
  trip: Trip;
  busy: boolean;
  refresh: () => Promise<Trip>;
  send: (message: string) => Promise<void>;
}) {
  const [mode, setMode] = useState<'ask' | 'edit'>('ask');
  return (
    <>
      <div className="assistant-modes" role="group" aria-label="Assistant mode">
        <button type="button" aria-pressed={mode === 'ask'} onClick={() => setMode('ask')}>
          <MessageCircle size={15} />
          Ask about my trip
        </button>
        <button type="button" aria-pressed={mode === 'edit'} onClick={() => setMode('edit')}>
          <Route size={15} />
          Edit my itinerary
        </button>
      </div>
      {mode === 'ask' ? (
        <AdvicePanel key={trip.id} trip={trip} refresh={refresh} />
      ) : (
        <ChatPanel trip={trip} busy={busy} send={send} />
      )}
    </>
  );
}

function AdvicePanel({ trip, refresh }: { trip: Trip; refresh: () => Promise<Trip> }) {
  const [messages, setMessages] = useState<ChatMessage[]>(trip.workspace.advice || []);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!message.trim() || busy) return;
    setBusy(true);
    setError('');
    try {
      const result = await request<{ messages: ChatMessage[] }>('/api/trips/' + trip.id + '/ask', {
        method: 'POST',
        body: JSON.stringify({ message }),
        signal: AbortSignal.timeout(22000),
      });
      setMessages(result.messages);
      setMessage('');
      refresh().catch(() => {});
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel chat-workspace advice-workspace">
      <header>
        <span className="assistant-avatar">
          <Compass size={18} />
        </span>
        <div>
          <h2>Travel adviser</h2>
          <p>Answers grounded in your saved route, dates, and group budget.</p>
        </div>
        <span className="assistant-status">
          <i />
          {busy ? 'Thinking' : 'Ready'}
        </span>
      </header>
      <div className="chat-messages">
        {!messages.length && (
          <div className="chat-welcome">
            <Compass size={32} />
            <h3>Ask before you book</h3>
            <p>Ask practical questions without altering your saved itinerary. Switch to “Edit my itinerary” to change stops.</p>
            <div>
              {[
                'Where can we reduce costs without rushing?',
                'What should we book first?',
                'What can we do if it rains?',
                'Suggest local food and etiquette tips',
              ].map((prompt) => (
                <button type="button" key={prompt} onClick={() => setMessage(prompt)}>
                  {prompt}
                  <ArrowUp size={13} />
                </button>
              ))}
            </div>
          </div>
        )}
        {messages.map((item, index) => (
          <article key={index} className={'chat-message ' + item.role}>
            <span>{item.role === 'user' ? 'You' : 'Wandiamo Adviser'}</span>
            <p>{item.content}</p>
          </article>
        ))}
        {busy && (
          <div className="chat-thinking" role="status">
            <Loader2 size={16} className="spin" />
            Checking your route and preferences…
          </div>
        )}
      </div>
      {error && (
        <div className="alert error" role="alert">
          {error}
        </div>
      )}
      <form className="chat-composer" onSubmit={submit}>
        <textarea
          aria-label="Question for travel adviser"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          maxLength={1000}
          placeholder="Ask about timing, costs, stays, or backups…"
        />
        <button type="submit" className="btn primary" disabled={busy || !message.trim()} aria-label="Ask travel adviser">
          <ArrowUp size={19} />
        </button>
      </form>
      <p className="chat-footnote">Private conversation saved with this trip. Confirm live prices with providers.</p>
    </section>
  );
}

export function ReadinessPanel({
  trip,
  plan,
  save,
  openTab,
}: {
  trip: Trip;
  plan: Plan;
  save: (value: Partial<Workspace>) => Promise<void>;
  openTab: (tab: string) => void;
}) {
  const [saving, setSaving] = useState(false);
  const rawItems = [
    ...(plan.booking_checklist || []),
    'Confirm outbound and return transport with the provider.',
    'Confirm stay dates, total price, and cancellation terms.',
    'Check current weather and local road access before departure.',
  ];
  const items = Array.from(new Set(rawItems.map((s) => s.trim()).filter(Boolean)));
  const checked = trip.workspace.checked || [];
  const done = items.filter((item) => checked.includes('book::' + item)).length;

  return (
    <section className="panel readiness-panel">
      <span className="eyebrow">DEPARTURE CHECKLIST</span>
      <h2>Before you head out</h2>
      <p>Track bookings and confirmations next to your plan. Checking items saves progress locally in your workspace.</p>
      <div className="readiness-progress">
        <strong className="mono">
          {done}/{items.length}
        </strong>
        <div>
          <span style={{ width: (items.length ? (done / items.length) * 100 : 0) + '%' }} />
        </div>
        <span>complete</span>
      </div>
      <div className="readiness-list">
        {items.map((item) => {
          const key = 'book::' + item;
          const complete = checked.includes(key);
          return (
            <button
              type="button"
              key={item}
              aria-pressed={complete}
              disabled={saving}
              onClick={async () => {
                setSaving(true);
                try {
                  await save({ checked: complete ? checked.filter((value) => value !== key) : [...checked, key] });
                } catch {
                } finally {
                  setSaving(false);
                }
              }}
            >
              <span>{complete && <Check size={14} />}</span>
              {item}
            </button>
          );
        })}
      </div>
      <div className="readiness-shortcuts">
        <button type="button" onClick={() => openTab('Rail & stays')}>
          <Route size={16} />
          Research rail & stays
        </button>
        <button type="button" onClick={() => openTab('Map & weather')}>
          <Compass size={16} />
          Check map & weather
        </button>
        <button type="button" onClick={() => openTab('Budget')}>
          <Check size={16} />
          Review expenses
        </button>
      </div>
    </section>
  );
}
