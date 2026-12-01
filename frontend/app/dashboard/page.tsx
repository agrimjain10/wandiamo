"use client";
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Compass, Heart, MapPin, Plus, Users } from 'lucide-react';
import { Trip, User, money, request, titleOf } from '@/lib/api';
import { destinations, photoFor } from '@/lib/destinations';
import { useUser } from '@/components/AppShell';
import { Empty, Spinner } from '@/components/ui';

function dayBadge(startDate: string, endDate: string) {
  const s = new Date(startDate + 'T12:00:00');
  const e = new Date(endDate + 'T12:00:00');
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime())) {
    return { day: '—', month: 'Date', days: 1 };
  }
  const days = Math.max(1, Math.round((e.getTime() - s.getTime()) / 86400000) + 1);
  return {
    day: String(s.getDate()),
    month: s.toLocaleDateString('en-IN', { month: 'short' }),
    days,
  };
}

export default function Dashboard() {
  const { user, setUser } = useUser();
  const [trips, setTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [savedPlaces, setSavedPlaces] = useState<string[]>([]);

  useEffect(() => {
    if (user?.preferences?.saved_places) {
      try {
        const parsed = JSON.parse(user.preferences.saved_places);
        if (Array.isArray(parsed)) setSavedPlaces(parsed);
      } catch {}
    } else {
      try {
        const saved = JSON.parse(localStorage.getItem('wandiamo.saved_places') || '[]');
        if (Array.isArray(saved)) setSavedPlaces(saved);
      } catch {}
    }
  }, [user]);

  useEffect(() => {
    request<Trip[]>('/api/trips')
      .then(setTrips)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  async function toggleSavePlace(name: string) {
    const next = savedPlaces.includes(name)
      ? savedPlaces.filter((item) => item !== name)
      : [...savedPlaces, name];
    setSavedPlaces(next);
    try {
      localStorage.setItem('wandiamo.saved_places', JSON.stringify(next));
    } catch {}
    if (user) {
      try {
        const updated = await request<User>('/api/me', {
          method: 'PATCH',
          body: JSON.stringify({
            name: user.name || 'Traveler',
            preferences: { ...user.preferences, saved_places: JSON.stringify(next) },
          }),
        });
        setUser(updated);
      } catch {}
    }
  }

  const active = trips.filter((t) => t.status !== 'archived');
  const today = new Date().toLocaleDateString('en-CA');
  const upcoming = active.filter((t) => t.end_date >= today);
  const displayUpcoming = (upcoming.length ? upcoming : active).slice(0, 2);
  const totalBudget = active.reduce((n, t) => n + (t.budget || 0), 0);
  const spotlightTrip = displayUpcoming[0] || null;
  const spotlightBadge = spotlightTrip ? dayBadge(spotlightTrip.start_date, spotlightTrip.end_date) : null;

  const mapHubs = displayUpcoming.length
    ? active.slice(0, 4).map((t) => ({
        label: t.destination,
        sub: t.origin ? `From ${t.origin}` : `${dayBadge(t.start_date, t.end_date).days}d route`,
        href: '/trips/' + t.id,
      }))
    : destinations.slice(0, 4).map((d) => ({
        label: d.name,
        sub: d.region,
        href: '/trips/new?destination=' + encodeURIComponent(d.name),
      }));

  return (
    <>
      {error && <div className="alert error">{error}</div>}

      {/* Top Quick Escape Stories Strip (Fresh AI destinations) */}
      <section className="bento-stories" aria-label="Quick start destinations">
        {destinations.slice(0, 6).map((place, index) => (
          <Link
            key={place.name}
            href={'/trips/new?destination=' + encodeURIComponent(place.name)}
            className={'bento-story-card' + (index === 0 ? ' featured' : '')}
          >
            <img src={place.image} alt={place.name} loading="lazy" />
            <div className="bento-story-shade" />
            <div className="bento-story-label">
              <span>{place.name}</span>
              <span className="bento-story-pin" aria-hidden="true">
                <MapPin size={12} />
              </span>
            </div>
          </Link>
        ))}
      </section>

      {/* Upper Bento Grid: Upcoming Trips + Route Map Overview */}
      <section className="bento-row-top">
        <article className="bento-card">
          <div className="bento-card-head">
            <div>
              <h2>Upcoming Trip</h2>
              <p>Keep track of departures, routes, and group budget caps.</p>
            </div>
            <Link href="/trips" className="bento-pill-btn">
              Details
            </Link>
          </div>

          {loading ? (
            <Spinner label="Loading your travel plans…" />
          ) : displayUpcoming.length ? (
            <div className="upcoming-cards-grid">
              {displayUpcoming.map((trip, index) => {
                const badge = dayBadge(trip.start_date, trip.end_date);
                return (
                  <Link key={trip.id} href={'/trips/' + trip.id} className="upcoming-mini-card">
                    <div className="upcoming-mini-top">
                      <span className="upcoming-mini-thumb">
                        <img src={photoFor(trip.destination)} alt={trip.destination} />
                      </span>
                      <span className={'date-pill-badge' + (index === 0 ? ' highlight' : '')}>
                        <span className="mono">
                          {badge.day}
                          <small>{badge.month}</small>
                        </span>
                        <span className="mono">
                          {badge.days}
                          <small>Day{badge.days === 1 ? '' : 's'}</small>
                        </span>
                      </span>
                    </div>
                    <div className="upcoming-mini-title">
                      <strong>{titleOf(trip)}</strong>
                      <span>{trip.origin ? `${trip.origin} → ${trip.destination}` : trip.destination}</span>
                    </div>
                    <div className="upcoming-mini-foot">
                      <span>
                        Budget: <strong className="mono">{money(trip.budget)}</strong>
                      </span>
                      <span className="travelers-chip">
                        <Users size={11} />
                        {trip.travelers}
                      </span>
                    </div>
                  </Link>
                );
              })}

              {displayUpcoming.length === 1 && (
                <Link
                  href="/trips/new"
                  className="upcoming-mini-card"
                  style={{
                    borderStyle: 'dashed',
                    alignItems: 'center',
                    justifyContent: 'center',
                    textAlign: 'center',
                    background: 'var(--bg)',
                  }}
                >
                  <span style={{ background: 'var(--accent-soft)', color: 'var(--accent-text)', width: 38, height: 38, borderRadius: 12, display: 'grid', placeItems: 'center' }}>
                    <Plus size={18} />
                  </span>
                  <strong style={{ fontSize: 13.5 }}>Plan another route</strong>
                  <span style={{ fontSize: 12, color: 'var(--muted)' }}>Start a new itinerary &amp; expense desk</span>
                </Link>
              )}
            </div>
          ) : (
            <Empty
              title="No trips yet"
              text="Add a destination, dates, and group budget to build your first itinerary."
              href="/trips/new"
              label="Create your first trip"
            />
          )}
        </article>

        <article className="bento-card">
          <div className="bento-card-head">
            <div>
              <h2>Route Overview</h2>
              <p>{active.length ? 'Saved trip hubs & planned budget snapshot' : 'Popular India hubs ready to plan'}</p>
            </div>
            <Link href="/explore" className="bento-pill-btn">
              Explore
            </Link>
          </div>

          <div className="route-map-canvas">
            <div className="route-map-pins">
              {mapHubs.map((hub) => (
                <Link key={hub.label + hub.href} href={hub.href} className="route-map-pin">
                  <span className="route-map-pin-dot">
                    <Compass size={13} />
                  </span>
                  <span>
                    <strong>{hub.label}</strong>
                    <span>{hub.sub}</span>
                  </span>
                </Link>
              ))}
            </div>
          </div>

          <div className="bento-metrics-strip">
            <div className="bento-metric-box">
              <span>Upcoming</span>
              <strong className="mono">{upcoming.length}</strong>
            </div>
            <div className="bento-metric-box">
              <span>Active</span>
              <strong className="mono">{active.length}</strong>
            </div>
            <div className="bento-metric-box">
              <span>Planned Cap</span>
              <strong className="mono">{money(totalBudget)}</strong>
            </div>
          </div>
        </article>
      </section>

      {/* Lower Bento Grid: Recommended Places (DB Synced Wishlist) + Spotlight */}
      <section className="bento-row-bottom">
        <article className="bento-card">
          <div className="bento-card-head">
            <div>
              <h2>{spotlightTrip ? `More escapes like ${spotlightTrip.destination}` : 'Curated Indian escapes'}</h2>
              <p>Save favorites directly to your account and launch instant routes.</p>
            </div>
            <Link href="/explore" className="bento-pill-btn">
              Explore all
            </Link>
          </div>

          <div className="guide-places-list">
            {destinations.slice(0, 3).map((place) => {
              const saved = savedPlaces.includes(place.name);
              return (
                <article key={place.name} className="guide-place-row">
                  <div className="guide-place-thumb">
                    <img src={place.image} alt={`${place.name}, ${place.region}`} loading="lazy" />
                  </div>
                  <div className="guide-place-body">
                    <div className="guide-place-top">
                      <div>
                        <h3>
                          {place.name} — {place.region}
                        </h3>
                        <p>{place.description}</p>
                      </div>
                      <div className="guide-place-actions">
                        <button
                          type="button"
                          className="icon-btn"
                          aria-label={saved ? `Remove ${place.name} from saved` : `Save ${place.name}`}
                          aria-pressed={saved}
                          onClick={() => toggleSavePlace(place.name)}
                        >
                          <Heart
                            size={15}
                            fill={saved ? '#e11d48' : 'none'}
                            color={saved ? '#e11d48' : 'currentColor'}
                          />
                        </button>
                        <Link
                          href={'/trips/new?destination=' + encodeURIComponent(place.name)}
                          className="circle-arrow-btn"
                          aria-label={`Plan a trip to ${place.name}`}
                        >
                          <ArrowUpRight size={16} />
                        </Link>
                      </div>
                    </div>

                    <div className="guide-place-foot">
                      <span className="guide-place-region mono">{place.duration} · {place.idealBudget}</span>
                      <div className="guide-place-tags">
                        {place.tags.map((tag) => (
                          <span key={tag}>{tag}</span>
                        ))}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </article>

        <article className="bento-card">
          {spotlightTrip && spotlightBadge ? (
            <>
              <div className="bento-card-head">
                <div>
                  <h2>{titleOf(spotlightTrip)}</h2>
                  <p>{spotlightTrip.origin ? `${spotlightTrip.origin} → ${spotlightTrip.destination}` : spotlightTrip.destination}</p>
                </div>
                <Link href={'/trips/' + spotlightTrip.id} className="bento-pill-btn">
                  Open
                </Link>
              </div>
              <div className="spotlight-photo">
                <img src={photoFor(spotlightTrip.destination)} alt={spotlightTrip.destination} />
              </div>
              <div className="spotlight-metrics">
                <div className="spotlight-metric-tile">
                  <span>Budget</span>
                  <strong className="mono">{money(spotlightTrip.budget)}</strong>
                </div>
                <div className="spotlight-metric-tile">
                  <span>Travelers</span>
                  <strong className="mono">{spotlightTrip.travelers}</strong>
                </div>
                <div className="spotlight-metric-tile">
                  <span>Duration</span>
                  <strong className="mono">{spotlightBadge.days}d</strong>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="bento-card-head">
                <div>
                  <h2>Featured: Spiti Valley Circuit</h2>
                  <p>Delhi → Kaza · Starter route blueprint</p>
                </div>
                <Link href="/trips/new?origin=Delhi&destination=Spiti+Valley&travelers=4" className="bento-pill-btn">
                  Try route
                </Link>
              </div>
              <div className="spotlight-photo">
                <img src="/images/spiti-valley.jpg" alt="Spiti Valley canyon at dusk" />
              </div>
              <div className="spotlight-metrics">
                <div className="spotlight-metric-tile">
                  <span>Budget Cap</span>
                  <strong className="mono">₹24,000</strong>
                </div>
                <div className="spotlight-metric-tile">
                  <span>Travelers</span>
                  <strong className="mono">4</strong>
                </div>
                <div className="spotlight-metric-tile">
                  <span>Duration</span>
                  <strong className="mono">6d, 5n</strong>
                </div>
              </div>
            </>
          )}
        </article>
      </section>
    </>
  );
}
