"use client";
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Plus, Search, SlidersHorizontal } from 'lucide-react';
import { request, Trip } from '@/lib/api';
import TripCard from '@/components/TripCard';
import { Empty, Spinner } from '@/components/ui';

export default function Trips() {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState('All trips');
  const [sort, setSort] = useState('newest');

  useEffect(() => {
    request<Trip[]>('/api/trips')
      .then(setTrips)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const today = new Date().toLocaleDateString('en-CA');
  const filtered = trips
    .filter(
      (t) =>
        (tab === 'Archived' ? t.status === 'archived' : t.status !== 'archived') &&
        (tab !== 'Upcoming' || t.end_date >= today) &&
        (tab !== 'Past trips' || t.end_date < today) &&
        ((t.workspace.title || '') + ' ' + t.destination + ' ' + (t.origin || '') + ' ' + t.interests)
          .toLowerCase()
          .includes(query.toLowerCase())
    )
    .sort((a, b) =>
      sort === 'destination'
        ? a.destination.localeCompare(b.destination)
        : sort === 'soonest'
        ? a.start_date.localeCompare(b.start_date)
        : b.id - a.id
    );

  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">TRIP ARCHIVE</span>
          <h1>My trips</h1>
          <p>Every route, draft, and past journey saved in one workspace.</p>
        </div>
        <Link className="btn primary" href="/trips/new">
          <Plus size={16} />
          New trip
        </Link>
      </div>

      <div className="trip-toolbar">
        <div className="tabs" role="tablist" aria-label="Filter trips">
          {['All trips', 'Upcoming', 'Past trips', 'Archived'].map((t) => (
            <button
              type="button"
              role="tab"
              aria-selected={tab === t}
              key={t}
              className={tab === t ? 'active' : ''}
              onClick={() => setTab(t)}
            >
              {t}
            </button>
          ))}
        </div>
        <div className="filters">
          <label className="search-input">
            <Search size={15} />
            <input
              placeholder="Search destination or tag…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search trips"
            />
          </label>
          <label className="sort-control">
            <SlidersHorizontal size={15} />
            <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort trips">
              <option value="newest">Newest first</option>
              <option value="soonest">Soonest first</option>
              <option value="destination">Destination</option>
            </select>
          </label>
        </div>
      </div>

      {error && <div className="alert error">{error}</div>}

      {loading ? (
        <Spinner label="Opening your trips…" />
      ) : filtered.length ? (
        <>
          <p className="results-count">
            {filtered.length} trip{filtered.length !== 1 ? 's' : ''}
          </p>
          <div className="trip-grid">
            {filtered.map((t) => (
              <TripCard key={t.id} trip={t} />
            ))}
          </div>
        </>
      ) : (
        <Empty
          title={query ? 'No matching trips' : tab === 'Archived' ? 'No archived trips' : 'No trips in this view'}
          text={
            query
              ? 'Try another keyword or clear the search filter.'
              : 'Create a new trip to start building your itinerary and budget.'
          }
          href={!query && tab !== 'Archived' ? '/trips/new' : undefined}
        />
      )}
    </>
  );
}
