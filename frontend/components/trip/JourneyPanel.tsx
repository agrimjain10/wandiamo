"use client";
import { ArrowRight, Bus, Clock, ExternalLink, Info, MapPin } from 'lucide-react';
import { Plan, Trip, money } from '@/lib/api';

export default function JourneyPanel({ trip, plan }: { trip: Trip; plan: Plan }) {
  if (!plan.route_summary && !plan.journey?.length) return null;
  return (
    <section className="journey-section">
      <div className="route-overview panel">
        <span className="eyebrow">ROUTE & NIGHT ACCOUNTING</span>
        <h2>
          <MapPin size={18} />
          {plan.route_summary || trip.destination}
        </h2>
        {plan.timing_notes && (
          <p>
            <Info size={16} />
            {plan.timing_notes}
          </p>
        )}
      </div>
      {!!plan.journey?.length && (
        <div className="journey-grid">
          {plan.journey.map((leg, index) => (
            <article className="panel journey-card" key={index}>
              <span className="journey-icon">
                <Bus size={18} />
              </span>
              <div>
                <span className="eyebrow">{leg.mode}</span>
                <h3>{leg.title}</h3>
                <p className="journey-route">{leg.route}</p>
                <div className="journey-logistics">
                  <p>
                    <Clock size={13} />
                    <span>{leg.departure_window}</span>
                  </p>
                  <p>
                    <ArrowRight size={13} />
                    <span>{leg.duration}</span>
                  </p>
                </div>
                <strong className="mono">
                  {money(leg.estimated_cost)}
                  <small> group est. (one way)</small>
                </strong>
                <p className="journey-tip">{leg.booking_tip}</p>
                <a
                  className="text-link"
                  href={'https://www.google.com/search?q=' + encodeURIComponent(leg.mode + ' ' + leg.route + ' booking')}
                  target="_blank"
                  rel="noreferrer"
                >
                  Check live fares & timings
                  <ExternalLink size={12} />
                </a>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
