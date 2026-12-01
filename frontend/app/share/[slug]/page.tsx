"use client";
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { CalendarDays, MapPin, Printer, Users } from 'lucide-react';
import { parsePlan, request, niceDate, money } from '@/lib/api';
import { photoFor } from '@/lib/destinations';
import { Empty, Spinner } from '@/components/ui';

type Shared = {
  destination: string;
  start_date: string;
  end_date: string;
  travelers: number;
  title: string;
  plan_json: string | null;
};

export default function SharedPage() {
  const { slug } = useParams<{ slug: string }>();
  const [trip, setTrip] = useState<Shared | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    request<Shared>('/api/public/trips/' + slug)
      .then(setTrip)
      .catch((e) => setError(e.message));
  }, [slug]);

  if (error) {
    return <Empty title="This itinerary isn’t available" text={error} href="/" label="Explore Wandiamo" />;
  }
  if (!trip) return <Spinner label="Opening shared itinerary…" />;

  const plan = parsePlan(trip);
  if (!plan) {
    return (
      <Empty
        title="Itinerary details unavailable"
        text="This shared trip does not have a readable itinerary yet."
        href="/"
        label="Back to home"
      />
    );
  }

  return (
    <div className="shared-page">
      <section className="shared-hero panel">
        <div className="shared-hero-copy">
          <span className="eyebrow">SHARED ITINERARY</span>
          <h1>{trip.title}</h1>
          <p className="shared-place">
            <MapPin size={15} />
            {trip.destination}
          </p>
          <div className="trip-meta">
            <span>
              <CalendarDays size={14} />
              {niceDate(trip.start_date)} – {niceDate(trip.end_date)}
            </span>
            <span>
              <Users size={14} />
              {trip.travelers} traveler{trip.travelers === 1 ? '' : 's'}
            </span>
          </div>
        </div>
        <div className="shared-hero-media">
          <img src={photoFor(trip.destination)} alt={trip.destination} />
        </div>
      </section>

      <div className="shared-toolbar">
        <p>Read-only shared trip — private expenses, notes, and messages stay hidden.</p>
        <button type="button" className="btn secondary" onClick={() => window.print()}>
          <Printer size={15} />
          Print itinerary
        </button>
      </div>

      <section className="trip-summary panel">
        <span className="eyebrow">TRIP OVERVIEW</span>
        <p>{plan.summary}</p>
        {plan.timing_notes && <p className="shared-timing">{plan.timing_notes}</p>}
      </section>

      {plan.days.map((day) => (
        <section className="day-section panel" key={day.day}>
          <header>
            <span className="day-num mono">{String(day.day).padStart(2, '0')}</span>
            <div>
              <span className="eyebrow">
                DAY {day.day} · {niceDate(day.date)}
              </span>
              <h2>{day.title}</h2>
            </div>
            <span className="day-estimate mono">{money(day.day_cost)}</span>
          </header>
          <div className="timeline">
            {day.activities.map((a, i) => (
              <div className="shared-activity" key={i}>
                <time className="mono">{a.time}</time>
                <div>
                  <h3>{a.activity}</h3>
                  {a.description && <p className="activity-description">{a.description}</p>}
                  {a.travel_tip && <p className="activity-travel-tip">{a.travel_tip}</p>}
                  <p className="shared-location">
                    <MapPin size={12} />
                    {a.location}
                  </p>
                </div>
                <strong className="mono">{money(a.cost)}</strong>
              </div>
            ))}
          </div>
          {day.notes && <p className="day-practical-notes">{day.notes}</p>}
          {day.overnight && <p className="overnight-note">Overnight: {day.overnight}</p>}
        </section>
      ))}

      <section className="panel budget-breakdown">
        <h2>Estimated group budget</h2>
        {Object.entries(plan.budget_breakdown).map(([key, value]) => (
          <div className="shared-budget" key={key}>
            <span>{key}</span>
            <strong className="mono">{money(value)}</strong>
          </div>
        ))}
      </section>

      {plan.booking_guidance && <p className="provider-note">{plan.booking_guidance}</p>}
    </div>
  );
}
