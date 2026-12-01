"use client";
import { ArrowDown, ArrowUp, Check, Clock, ExternalLink, MapPin, Moon, Pencil, Plus, Trash2 } from 'lucide-react';
import { Plan, Trip, money, niceDate } from '@/lib/api';

export default function ItineraryPanel({
  trip,
  plan,
  busy,
  edit,
  move,
  remove,
  toggle,
}: {
  trip: Trip;
  plan: Plan;
  busy: boolean;
  edit: (d: number, a: number | null) => void;
  move: (d: number, a: number, offset: number) => void;
  remove: (d: number, a: number) => void;
  toggle: (key: string) => void;
}) {
  const checked = trip.workspace.checked || [];

  return (
    <div className="itinerary-layout">
      <div className="itinerary-days">
        <section className="trip-summary panel">
          <span className="eyebrow">ITINERARY OVERVIEW</span>
          <p>{plan.summary}</p>
          <span className="source-note">
            {plan._meta?.source === 'gemini' ? 'Personalized route plan' : 'Starter outline · Ready to customize'}
          </span>
        </section>

        {plan.days.map((day, di) => (
          <section className="day-section panel" key={day.day}>
            <header>
              <span className="day-num mono">{String(day.day).padStart(2, '0')}</span>
              <div>
                <span className="eyebrow">
                  DAY {day.day} · {niceDate(day.date)}
                </span>
                <h2>{day.title}</h2>
              </div>
              <span className="day-estimate mono">
                {money(day.day_cost)}
                <small>est. daily</small>
              </span>
            </header>

            <div className="timeline">
              {day.activities.map((a, ai) => {
                const key = `${day.day}::${ai}::${a.activity}`;
                const legacyKey = `${day.day}::${a.activity}`;
                const done = checked.includes(key) || checked.includes(legacyKey);
                return (
                  <article className={'timeline-item ' + (done ? 'done' : '')} key={ai}>
                    <button
                      type="button"
                      className={'check-circle ' + (done ? 'checked' : '')}
                      onClick={() => toggle(checked.includes(legacyKey) ? legacyKey : key)}
                      aria-label={done ? 'Mark stop incomplete' : 'Mark stop complete'}
                    >
                      {done && <Check size={12} />}
                    </button>
                    <span className="activity-time mono">
                      <Clock size={11} />
                      {a.time}
                    </span>
                    <div className="activity-content">
                      <h3>{a.activity}</h3>
                      {a.description && <p className="activity-description">{a.description}</p>}
                      {a.travel_tip && (
                        <p className="activity-travel-tip">
                          <Clock size={11} />
                          {a.travel_tip}
                        </p>
                      )}
                      <a
                        href={
                          'https://www.google.com/maps/search/?api=1&query=' +
                          encodeURIComponent(
                            trip.origin && a.location.toLowerCase().includes(trip.origin.toLowerCase())
                              ? a.location
                              : a.location + ', ' + trip.destination
                          )
                        }
                        target="_blank"
                        rel="noreferrer"
                      >
                        <MapPin size={12} />
                        {a.location}
                        <ExternalLink size={10} />
                      </a>
                    </div>
                    <span className="activity-price mono">{money(a.cost)}</span>
                    <div className="activity-tools">
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() => edit(di, ai)}
                        disabled={busy}
                        aria-label="Edit activity"
                      >
                        <Pencil size={13} />
                      </button>
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() => move(di, ai, -1)}
                        disabled={busy || ai === 0}
                        aria-label="Move activity up"
                      >
                        <ArrowUp size={13} />
                      </button>
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() => move(di, ai, 1)}
                        disabled={busy || ai === day.activities.length - 1}
                        aria-label="Move activity down"
                      >
                        <ArrowDown size={13} />
                      </button>
                      <button
                        type="button"
                        className="icon-btn danger"
                        onClick={() => remove(di, ai)}
                        disabled={busy}
                        aria-label="Delete activity"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>

            {day.notes && <p className="day-practical-notes">{day.notes}</p>}
            {day.overnight && (
              <div className="overnight-note">
                <Moon size={14} />
                <strong>Overnight</strong>
                <span>{day.overnight}</span>
              </div>
            )}
            <footer>
              <button type="button" className="text-link" disabled={busy} onClick={() => edit(di, null)}>
                <Plus size={14} />
                Add a stop
              </button>
              <span>{day.activities.length} stops</span>
            </footer>
          </section>
        ))}

        {(plan.alternatives?.length || 0) > 0 && (
          <section className="panel plan-backups">
            <span className="eyebrow">WEATHER & SCHEDULE BACKUPS</span>
            <h2>If plans shift</h2>
            {plan.alternatives!.map((item, index) => (
              <p key={index}>
                <Check size={14} />
                {item}
              </p>
            ))}
          </section>
        )}
      </div>

      <aside className="itinerary-aside">
        <div className="panel trip-side-card">
          <span className="eyebrow">TRIP BRIEF</span>
          <h3>Your preferences</h3>
          <p>{trip.trip_brief || 'A balanced route with time to explore.'}</p>
          <div className="tags">
            {trip.interests
              .split(',')
              .filter(Boolean)
              .map((t) => (
                <span key={t}>{t.trim()}</span>
              ))}
          </div>
          {trip.origin && (
            <div className="route-mini">
              <span>{trip.origin}</span>
              <i />
              <MapPin size={13} />
              <strong>{trip.destination}</strong>
            </div>
          )}
        </div>

        {plan.stay_recommendations.length > 0 && (
          <div className="panel trip-side-card">
            <span className="eyebrow">RECOMMENDED AREAS</span>
            {plan.stay_recommendations.map((s, i) => (
              <div className="stay-item" key={i}>
                <h3>{s.area}</h3>
                <span>{s.stay_type}</span>
                <p>{s.description}</p>
                <strong className="mono">
                  {money(s.estimated_cost_per_night)}
                  <small> / night est.</small>
                </strong>
                <a
                  className="text-link"
                  href={'https://www.google.com/search?q=' + encodeURIComponent(s.stay_type + ' ' + s.area + ' ' + trip.destination)}
                  target="_blank"
                  rel="noreferrer"
                >
                  Check live rates
                  <ExternalLink size={12} />
                </a>
              </div>
            ))}
          </div>
        )}

        {plan.transport_options.length > 0 && (
          <div className="panel trip-side-card">
            <span className="eyebrow">GETTING AROUND</span>
            {plan.transport_options.map((t, i) => (
              <div className="stay-item" key={i}>
                <h3>{t.mode}</h3>
                <p>{t.description}</p>
                <strong className="mono">
                  {money(t.estimated_cost)}
                  <small> est.</small>
                </strong>
              </div>
            ))}
          </div>
        )}

        <div className="trip-side-card gentle">
          <span className="eyebrow">LOCAL NOTES</span>
          {plan.tips.map((tip, i) => (
            <p className="tip-line" key={i}>
              <Check size={13} />
              {tip}
            </p>
          ))}
        </div>

        {(plan.booking_checklist?.length || 0) > 0 && (
          <div className="panel trip-side-card">
            <span className="eyebrow">BEFORE YOU BOOK</span>
            {plan.booking_checklist!.map((item, index) => (
              <p className="tip-line" key={index}>
                <Check size={13} />
                {item}
              </p>
            ))}
          </div>
        )}

        <p className="provider-note">Costs are planning estimates. Verify live fares, timings, and availability directly.</p>
      </aside>
    </div>
  );
}
