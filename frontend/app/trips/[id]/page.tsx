"use client";
import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Archive,
  ArrowLeft,
  CalendarDays,
  Check,
  ChevronDown,
  Compass,
  Copy,
  Download,
  ExternalLink,
  FileDown,
  ListChecks,
  Loader2,
  Map,
  MessageCircle,
  MoreHorizontal,
  Pencil,
  Plus,
  RefreshCw,
  Share2,
  StickyNote,
  Trash2,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { Activity, Plan, Trip, Workspace, downloadTrip, money, niceDate, parsePlan, request, titleOf } from '@/lib/api';
import { ConfirmModal, Empty, Modal, notify, Spinner } from '@/components/ui';
import ItineraryPanel from '@/components/trip/ItineraryPanel';
import BudgetPanel from '@/components/trip/BudgetPanel';
import { ChatPanel, NotesPanel, PackingPanel } from '@/components/trip/WorkspacePanels';
import MapPanel from '@/components/trip/MapPanel';
import TravelPanel from '@/components/trip/TravelPanel';
import BudgetVerdict from '@/components/trip/BudgetVerdict';
import JourneyPanel from '@/components/trip/JourneyPanel';
import TripCover from '@/components/trip/TripCover';
import { AssistantDesk, ReadinessPanel } from '@/components/trip/AssistantDesk';

type ConfirmState =
  | { kind: 'remove'; day: number; activity: number; name: string }
  | { kind: 'regenerate' }
  | { kind: 'delete' }
  | null;

export default function TripPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [trip, setTrip] = useState<Trip | null>(null);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('Itinerary');
  const [edit, setEdit] = useState<{ day: number; activity: number | null } | null>(null);
  const [titleOpen, setTitleOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<'export' | 'more' | null>(null);
  const [confirmState, setConfirmState] = useState<ConfirmState>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [action, setAction] = useState('');
  const menuWrapRef = useRef<HTMLDivElement>(null);

  const plan = trip ? parsePlan(trip) : null;
  const working = trip?.status === 'generating' || trip?.status === 'updating';

  const load = useCallback(async () => {
    const result = await request<Trip>('/api/trips/' + id);
    setTrip(result);
    return result;
  }, [id]);

  useEffect(() => {
    load().catch((e) => setError(e.message));
  }, [load]);

  useEffect(() => {
    if (!openMenu) return;
    const onPointerDown = (e: MouseEvent) => {
      if (menuWrapRef.current && !menuWrapRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenu(null);
    };
    window.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [openMenu]);

  useEffect(() => {
    if (!working) return;
    let active = true;
    let inFlight = false;
    const timer = setInterval(() => {
      if (inFlight) return;
      inFlight = true;
      request<Trip>('/api/trips/' + id)
        .then((result) => {
          if (active) {
            setTrip(result);
            setError('');
          }
        })
        .catch((e) => {
          if (active) setError(e.message);
        })
        .finally(() => {
          inFlight = false;
        });
    }, 1800);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [working, id]);

  async function run(path: string, method = 'POST', body?: unknown) {
    setError('');
    try {
      const result = await request<Trip>('/api/trips/' + id + path, {
        method,
        ...(body ? { body: JSON.stringify(body) } : {}),
      });
      setTrip(result);
      return result;
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Please try again';
      setError(message);
      throw e;
    }
  }

  async function saveWorkspace(value: Partial<Workspace>) {
    try {
      await run('/workspace', 'PATCH', value);
      if ('notes' in value) notify('Notes saved.');
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Could not save', 'error');
      throw e;
    }
  }

  async function savePlan(next: Plan) {
    setSaving(true);
    try {
      await run('', 'PATCH', { plan: next });
      notify('Itinerary saved.');
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Could not save', 'error');
    } finally {
      setSaving(false);
    }
  }

  function toggle(key: string) {
    if (!trip) return;
    const checked = trip.workspace.checked || [];
    saveWorkspace({ checked: checked.includes(key) ? checked.filter((x) => x !== key) : [...checked, key] }).catch(
      () => {}
    );
  }

  async function move(day: number, index: number, offset: number) {
    if (!plan) return;
    const next = structuredClone(plan);
    const rows = next.days[day].activities;
    [rows[index], rows[index + offset]] = [rows[index + offset], rows[index]];
    await savePlan(next);
  }

  async function handleConfirmAction() {
    if (!confirmState) return;
    setConfirmBusy(true);
    try {
      if (confirmState.kind === 'remove' && plan) {
        const next = structuredClone(plan);
        next.days[confirmState.day].activities.splice(confirmState.activity, 1);
        next.days[confirmState.day].day_cost = next.days[confirmState.day].activities.reduce((n, a) => n + a.cost, 0);
        await savePlan(next);
      } else if (confirmState.kind === 'regenerate') {
        await run('/generate');
        notify('Regenerating itinerary…');
      } else if (confirmState.kind === 'delete') {
        await request('/api/trips/' + id, { method: 'DELETE' });
        notify('Trip deleted.');
        router.push('/trips');
        return;
      }
      setConfirmState(null);
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Action failed', 'error');
    } finally {
      setConfirmBusy(false);
    }
  }

  async function saveActivity(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!plan || !edit) return;
    const data = new FormData(event.currentTarget);
    const next = structuredClone(plan);
    const item: Activity = {
      time: String(data.get('time')).trim(),
      activity: String(data.get('activity')).trim(),
      location: String(data.get('location')).trim(),
      cost: Number(data.get('cost')),
      description: String(data.get('description') || '').trim(),
      travel_tip: String(data.get('travel_tip') || '').trim(),
    };
    if (edit.activity === null) next.days[edit.day].activities.push(item);
    else next.days[edit.day].activities[edit.activity] = item;
    next.days[edit.day].day_cost = next.days[edit.day].activities.reduce((n, a) => n + a.cost, 0);
    setSaving(true);
    try {
      await run('', 'PATCH', { plan: next });
      setEdit(null);
      notify('Stop saved.');
    } catch {
    } finally {
      setSaving(false);
    }
  }

  async function exportFile(format: 'pdf' | 'ics') {
    setAction(format);
    setOpenMenu(null);
    try {
      await downloadTrip(Number(id), format);
      notify(format === 'pdf' ? 'Itinerary PDF downloaded.' : 'Calendar (.ics) downloaded.');
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Download failed', 'error');
    } finally {
      setAction('');
    }
  }

  if (!trip) {
    return error ? (
      <Empty title="We couldn’t open this trip" text={error} href="/trips" label="Back to trips" />
    ) : (
      <Spinner label="Opening your travel workspace…" />
    );
  }

  const selected = edit && plan && edit.activity !== null ? plan.days[edit.day].activities[edit.activity] : null;
  const statusText = working
    ? 'Updating plan…'
    : trip.status === 'archived'
    ? 'Archived'
    : plan
    ? 'Ready'
    : 'Draft';

  return (
    <>
      <div className="trip-topbar">
        <Link className="back-link" href="/trips">
          <ArrowLeft size={14} />
          All trips
        </Link>

        <div className="trip-hero-actions" ref={menuWrapRef}>
          <button type="button" className="btn secondary small" disabled={!plan} onClick={() => setShareOpen(true)}>
            <Share2 size={14} />
            Share
          </button>

          <div className="action-menu">
            <button
              type="button"
              className="btn secondary small"
              aria-expanded={openMenu === 'export'}
              aria-haspopup="menu"
              onClick={() => setOpenMenu((m) => (m === 'export' ? null : 'export'))}
            >
              <Download size={14} />
              Export
              <ChevronDown size={13} />
            </button>
            {openMenu === 'export' && (
              <div className="action-menu-panel panel" role="menu">
                <button type="button" role="menuitem" disabled={!plan || !!action} onClick={() => exportFile('pdf')}>
                  <FileDown size={15} />
                  Download PDF guide
                </button>
                <button type="button" role="menuitem" disabled={!plan || !!action} onClick={() => exportFile('ics')}>
                  <CalendarDays size={15} />
                  Add to calendar (.ics)
                </button>
              </div>
            )}
          </div>

          <div className="action-menu">
            <button
              type="button"
              className="icon-btn menu-dot-btn"
              aria-label="More trip actions"
              aria-expanded={openMenu === 'more'}
              aria-haspopup="menu"
              onClick={() => setOpenMenu((m) => (m === 'more' ? null : 'more'))}
            >
              <MoreHorizontal size={19} />
            </button>
            {openMenu === 'more' && (
              <div className="action-menu-panel panel" role="menu">
                <button
                  type="button"
                  role="menuitem"
                  disabled={working}
                  onClick={() => {
                    setOpenMenu(null);
                    setConfirmState({ kind: 'regenerate' });
                  }}
                >
                  <RefreshCw size={14} />
                  Regenerate itinerary
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={async () => {
                    setOpenMenu(null);
                    try {
                      const copy = await request<Trip>('/api/trips/' + id + '/duplicate', { method: 'POST' });
                      router.push('/trips/' + copy.id);
                      notify('Trip duplicated.');
                    } catch (e) {
                      notify(e instanceof Error ? e.message : 'Could not duplicate', 'error');
                    }
                  }}
                >
                  <Copy size={14} />
                  Duplicate trip
                </button>
                <button
                  type="button"
                  role="menuitem"
                  disabled={working}
                  onClick={() => {
                    setOpenMenu(null);
                    run('', 'PATCH', { status: trip.status === 'archived' ? 'planned' : 'archived' })
                      .then(() => notify(trip.status === 'archived' ? 'Trip restored.' : 'Trip archived.'))
                      .catch(() => {});
                  }}
                >
                  <Archive size={14} />
                  {trip.status === 'archived' ? 'Restore trip' : 'Archive trip'}
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="danger"
                  onClick={() => {
                    setOpenMenu(null);
                    setConfirmState({ kind: 'delete' });
                  }}
                >
                  <Trash2 size={14} />
                  Delete trip
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <section className="trip-hero panel">
        <div className="trip-hero-content">
          <span className={'hero-status-pill ' + trip.status}>{statusText}</span>
          <div className="trip-title-row">
            <h1>{titleOf(trip)}</h1>
            <button type="button" className="icon-btn" onClick={() => setTitleOpen(true)} aria-label="Rename trip">
              <Pencil size={15} />
            </button>
          </div>
          <p className="trip-route-line">
            {trip.origin ? `${trip.origin} → ${trip.destination}` : trip.destination} · {trip.travel_mode || 'Flexible'}
          </p>
          <div className="trip-meta">
            <span>
              <CalendarDays size={13} />
              {niceDate(trip.start_date)} – {niceDate(trip.end_date)}
            </span>
            <span>
              <Users size={13} />
              {trip.travelers} traveler{trip.travelers === 1 ? '' : 's'}
            </span>
            <span className="mono">
              <Wallet size={13} />
              {money(trip.budget)}
            </span>
          </div>
        </div>

        <div className="trip-hero-media">
          <TripCover trip={trip} />
        </div>
      </section>

      {error && (
        <div className="alert error" role="alert">
          <span>{error}</span>
          <button type="button" className="icon-btn" onClick={() => setError('')} aria-label="Dismiss error">
            <X size={14} />
          </button>
        </div>
      )}

      {working && (
        <div className="planning-banner">
          <span className="planning-orbit">
            <Loader2 className="spin" size={19} />
          </span>
          <div>
            <strong>{trip.status === 'updating' ? 'Updating your itinerary…' : 'Building your itinerary…'}</strong>
            <p>Your saved trip stays accessible — explore other tabs while planning finishes.</p>
          </div>
          <button type="button" className="btn secondary small" onClick={() => run('/cancel').catch(() => {})}>
            Stop
            <X size={13} />
          </button>
        </div>
      )}

      {plan ? (
        <>
          <nav className="workspace-tabs" aria-label="Trip sections">
            {[
              { label: 'Itinerary', icon: ListChecks },
              { label: 'Map & weather', icon: Map },
              { label: 'Rail & stays', icon: Compass },
              { label: 'Budget', icon: Wallet },
              { label: 'Checklist', icon: ListChecks },
              { label: 'Packing', icon: Check },
              { label: 'Notes', icon: StickyNote },
              { label: 'Assistant', icon: MessageCircle },
            ].map((t) => (
              <button
                type="button"
                key={t.label}
                onClick={() => setTab(t.label)}
                className={tab === t.label ? 'active' : ''}
              >
                <t.icon size={14} />
                {t.label}
                {t.label === 'Assistant' && working && <i />}
              </button>
            ))}
          </nav>

          <div className="tab-content page-enter" key={tab}>
            {tab === 'Itinerary' && (
              <>
                <BudgetVerdict trip={trip} plan={plan} />
                <JourneyPanel trip={trip} plan={plan} />
                <ItineraryPanel
                  trip={trip}
                  plan={plan}
                  busy={working || saving}
                  edit={(d, a) => setEdit({ day: d, activity: a })}
                  move={move}
                  remove={(d, a) =>
                    setConfirmState({
                      kind: 'remove',
                      day: d,
                      activity: a,
                      name: plan.days[d]?.activities[a]?.activity || 'this stop',
                    })
                  }
                  toggle={toggle}
                />
              </>
            )}
            {tab === 'Map & weather' && <MapPanel trip={trip} plan={plan} />}
            {tab === 'Rail & stays' && <TravelPanel trip={trip} />}
            {tab === 'Budget' && <BudgetPanel trip={trip} plan={plan} save={saveWorkspace} />}
            {tab === 'Checklist' && <ReadinessPanel trip={trip} plan={plan} save={saveWorkspace} openTab={setTab} />}
            {tab === 'Packing' && <PackingPanel trip={trip} plan={plan} save={saveWorkspace} />}
            {tab === 'Notes' && <NotesPanel trip={trip} save={saveWorkspace} />}
            {tab === 'Assistant' && (
              <AssistantDesk
                trip={trip}
                refresh={load}
                busy={working}
                send={async (message) => {
                  await run('/chat', 'POST', { message });
                }}
              />
            )}
          </div>
        </>
      ) : (
        <div className="panel no-plan">
          <Empty
            title="Ready to build your itinerary"
            text="Generate a structured day-by-day route and itemized budget, then adjust every stop."
          />
          <button type="button" className="btn primary" onClick={() => run('/generate').catch(() => {})} disabled={working}>
            <Plus size={16} />
            Build itinerary
          </button>
        </div>
      )}

      <Modal title={edit?.activity === null ? 'Add a stop' : 'Edit stop'} open={!!edit} onClose={() => setEdit(null)}>
        {edit && (
          <form key={edit.day + '-' + edit.activity} onSubmit={saveActivity}>
            <label className="field">
              Activity
              <input
                name="activity"
                defaultValue={selected?.activity || ''}
                required
                maxLength={500}
                placeholder="Morning walk through Old Manali"
              />
            </label>
            <div className="field-grid">
              <label className="field">
                Time
                <input name="time" defaultValue={selected?.time || '10:00 AM'} required placeholder="10:00 AM" />
              </label>
              <label className="field">
                Estimated cost (INR)
                <input name="cost" type="number" min="0" step="0.01" defaultValue={selected?.cost || 0} required />
              </label>
            </div>
            <label className="field">
              Location
              <input name="location" defaultValue={selected?.location || trip.destination} required maxLength={300} />
            </label>
            <label className="field">
              Details & tips
              <textarea name="description" defaultValue={selected?.description || ''} maxLength={3000} />
            </label>
            <label className="field">
              Transit note
              <input name="travel_tip" defaultValue={selected?.travel_tip || ''} maxLength={1000} />
            </label>
            <footer className="modal-actions">
              <button type="button" className="btn secondary" onClick={() => setEdit(null)}>
                Cancel
              </button>
              <button type="submit" className="btn primary" disabled={saving}>
                {saving ? 'Saving…' : 'Save stop'}
              </button>
            </footer>
          </form>
        )}
      </Modal>

      <Modal title="Rename trip" open={titleOpen} onClose={() => setTitleOpen(false)}>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const title = String(new FormData(e.currentTarget).get('title') || '').trim();
            if (!title) return;
            try {
              await run('', 'PATCH', { title });
              setTitleOpen(false);
              notify('Trip renamed.');
            } catch {}
          }}
        >
          <label className="field">
            Trip name
            <input name="title" defaultValue={titleOf(trip)} required maxLength={150} />
          </label>
          <footer className="modal-actions">
            <button type="button" className="btn secondary" onClick={() => setTitleOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn primary" disabled={working}>
              Save name
            </button>
          </footer>
        </form>
      </Modal>

      <Modal title="Share read-only itinerary" open={shareOpen} onClose={() => setShareOpen(false)}>
        <p className="modal-copy">
          Anyone with this link can view the day-by-day itinerary and estimated budget. Your private notes, logged
          expenses, and assistant messages remain private.
        </p>
        {trip.public_slug ? (
          <>
            <label className="field">
              Shareable URL
              <input
                readOnly
                value={typeof window !== 'undefined' ? window.location.origin + '/share/' + trip.public_slug : ''}
              />
            </label>
            <div className="share-actions">
              <button
                type="button"
                className="btn primary"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(window.location.origin + '/share/' + trip.public_slug);
                    notify('Share link copied.');
                  } catch {
                    notify('Copy the URL from the box above.', 'error');
                  }
                }}
              >
                <Copy size={15} />
                Copy link
              </button>
              <a className="btn secondary" href={'/share/' + trip.public_slug} target="_blank" rel="noreferrer">
                Preview
                <ExternalLink size={14} />
              </a>
              <button
                type="button"
                className="text-link danger"
                onClick={async () => {
                  await request('/api/trips/' + id + '/share', { method: 'DELETE' });
                  await load();
                  notify('Sharing turned off.');
                }}
              >
                Disable link
              </button>
            </div>
          </>
        ) : (
          <button
            type="button"
            className="btn primary"
            onClick={async () => {
              try {
                await request('/api/trips/' + id + '/share', { method: 'POST' });
                await load();
                notify('Share link created.');
              } catch (e) {
                notify(e instanceof Error ? e.message : 'Sharing failed', 'error');
              }
            }}
          >
            <Share2 size={15} />
            Create share link
          </button>
        )}
        <p className="field-note">You can revoke access anytime from this dialog.</p>
      </Modal>

      <ConfirmModal
        open={!!confirmState}
        title={
          confirmState?.kind === 'delete'
            ? 'Delete this trip?'
            : confirmState?.kind === 'regenerate'
            ? 'Regenerate itinerary?'
            : 'Remove this stop?'
        }
        message={
          confirmState?.kind === 'delete'
            ? 'This removes the trip, itinerary, notes, expenses, and chat history permanently.'
            : confirmState?.kind === 'regenerate'
            ? 'This replaces your current itinerary days with a newly generated plan. Logged expenses and notes stay intact.'
            : `Remove "${confirmState?.name || 'this stop'}" from your itinerary?`
        }
        confirmLabel={
          confirmState?.kind === 'delete'
            ? 'Delete trip'
            : confirmState?.kind === 'regenerate'
            ? 'Regenerate'
            : 'Remove stop'
        }
        danger={confirmState?.kind !== 'regenerate'}
        busy={confirmBusy}
        onConfirm={handleConfirmAction}
        onClose={() => setConfirmState(null)}
      />
    </>
  );
}
