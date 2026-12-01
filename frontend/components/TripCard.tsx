"use client";
import Link from 'next/link';
import { ArrowUpRight, CalendarDays, MapPin, Users } from 'lucide-react';
import { Trip, niceDate, money, titleOf } from '@/lib/api';
import { photoFor } from '@/lib/destinations';

export default function TripCard({ trip }: { trip: Trip }) {
  const statusLabel =
    trip.status === 'generating'
      ? 'Planning'
      : trip.status === 'updating'
      ? 'Updating'
      : trip.status === 'planned'
      ? 'Planned'
      : trip.status === 'archived'
      ? 'Archived'
      : 'Draft';

  return (
    <Link className="trip-card panel" href={'/trips/' + trip.id}>
      <div className="trip-card-cover">
        <img src={photoFor(trip.destination)} alt={trip.destination} loading="lazy" />
        <span className={'status-badge ' + trip.status}>{statusLabel}</span>
        <span className="trip-arrow" aria-hidden="true">
          <ArrowUpRight size={16} />
        </span>
      </div>
      <div className="trip-card-body">
        <span className="trip-place">
          <MapPin size={12} />
          {trip.origin ? `${trip.origin} → ${trip.destination}` : trip.destination}
        </span>
        <h3>{titleOf(trip)}</h3>
        <p>
          <CalendarDays size={13} />
          {niceDate(trip.start_date)} – {niceDate(trip.end_date)}
        </p>
        <div className="trip-card-bottom">
          <span>
            <Users size={13} />
            {trip.travelers} traveler{trip.travelers !== 1 ? 's' : ''}
          </span>
          <strong className="mono">{money(trip.budget)}</strong>
        </div>
      </div>
    </Link>
  );
}
