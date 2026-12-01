"use client";

import Link from 'next/link';
import { FormEvent, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { request, Trip, money, titleOf } from '@/lib/api';
import { destinations, photoFor } from '@/lib/destinations';
import { Logo, useUser } from '@/components/AppShell';
import ThemePicker from '@/components/ThemePicker';
import {
  ArrowRight,
  CalendarDays,
  Check,
  CloudSun,
  Compass,
  MapPin,
  Plus,
  Route,
  TrainFront,
  Wallet,
} from 'lucide-react';

type WeatherPreview = {
  available: boolean;
  temperature?: number;
  condition?: string;
  time?: string;
};

const categories = ['All', 'Mountains', 'Coast', 'Heritage'];

export default function Home() {
  const router = useRouter();
  const { user, openAuth } = useUser();
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState('All');
  const [activeIdx, setActiveIdx] = useState(0);
  const [myTrips, setMyTrips] = useState<Trip[]>([]);
  const [weatherCity, setWeatherCity] = useState('Spiti Valley');
  const [weather, setWeather] = useState<WeatherPreview | null>(null);

  const visibleEscapes = cat === 'All' ? destinations.slice(0, 6) : destinations.filter((d) => d.category === cat);
  const safeIdx = Math.min(activeIdx, Math.max(0, visibleEscapes.length - 1));
  const activeEscape = visibleEscapes[safeIdx] || destinations[0];

  useEffect(() => {
    if (user) {
      request<Trip[]>('/api/trips')
        .then((list) => setMyTrips(list.filter((t) => t.status !== 'archived').slice(0, 3)))
        .catch(() => {});
    }
  }, [user]);

  useEffect(() => {
    let active = true;
    setWeather(null);
    request<WeatherPreview>('/api/destination-weather?city=' + encodeURIComponent(weatherCity))
      .then((result) => {
        if (active) setWeather(result);
      })
      .catch(() => {
        if (active) setWeather({ available: false });
      });
    return () => {
      active = false;
    };
  }, [weatherCity]);

  function navigateToPlanner(targetUrl: string) {
    if (user || (typeof window !== 'undefined' && localStorage.getItem('token'))) {
      router.push(targetUrl);
    } else {
      openAuth('register', targetUrl);
    }
  }

  function startSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleaned = query.trim();
    const target = cleaned ? '/trips/new?destination=' + encodeURIComponent(cleaned) : '/trips/new';
    navigateToPlanner(target);
  }

  return (
    <div className="arch-page">
      {/* ── Band 1: Full-Bleed Twilight Architectural Sanctuary Hero ───────── */}
      <section className="arch-hero arch-grid-lines" aria-labelledby="hero-title">
        <div className="arch-hero-bg">
          <img
            src="/images/hero-sanctuary.jpg"
            alt="Architectural timber and stone sanctuary overlooking misty Himalayan dusk valleys"
            fetchPriority="high"
            width={1800}
            height={1012}
          />
        </div>

        <div className="arch-hero-center">
          <div className="arch-hub-pill">
            <span className="arch-hub-dots" aria-hidden="true">
              <span>S</span>
              <span>P</span>
              <span>H</span>
            </span>
            <span>39+ Indian routes · Real logistics &amp; weather</span>
          </div>

          <h1 id="hero-title">
            Stay Close to Nature
            <br />
            Far from Everything Else
          </h1>

          <form onSubmit={startSearch} className="arch-prompt-bar">
            <input
              aria-label="Where would you like to escape"
              type="text"
              placeholder="Where would you like to escape…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <button type="submit" className="arch-prompt-submit">
              <Compass size={14} />
              Plan Route
            </button>
          </form>

          <div className="arch-suggestions">
            <button
              type="button"
              onClick={() => navigateToPlanner('/trips/new?origin=Delhi&destination=Spiti+Valley&travelers=4')}
            >
              <Check size={12} />
              Delhi to Spiti Valley high-altitude route for 4 travelers
            </button>
            <button
              type="button"
              onClick={() => navigateToPlanner('/trips/new?origin=Bengaluru&destination=Pondicherry&travelers=2')}
            >
              <Check size={12} />
              Bengaluru to Pondicherry coastal weekend with budget splits
            </button>
          </div>
        </div>

        <div className="arch-hero-sides">
          <div className="arch-side-list">
            <strong>Route Logistics</strong>
            <span>
              <Check size={12} /> Honest transit buffers
            </span>
            <span>
              <Check size={12} /> Railheads &amp; OSM stays
            </span>
            <span>
              <Check size={12} /> Smart brief auto-fill
            </span>
            <span>
              <Check size={12} /> Realistic INR caps
            </span>
          </div>

          <div className="arch-side-list right">
            <strong>Unified Workspace</strong>
            <span>
              7-day Open-Meteo weather <Check size={12} />
            </span>
            <span>
              Group settlement tracker <Check size={12} />
            </span>
            <span>
              Interactive stop map <Check size={12} />
            </span>
            <span>
              PDF &amp; Calendar exports <Check size={12} />
            </span>
          </div>
        </div>

        <div className="arch-hero-bottom">
          <div className="arch-trust-cluster">
            <div className="arch-avatar-stack">
              <img src="/images/spiti-valley.jpg" alt="Spiti Valley" />
              <img src="/images/pondicherry-coast.jpg" alt="Pondicherry" />
              <img src="/images/hampi-boulders.jpg" alt="Hampi" />
            </div>
            <p>
              Real transfers, stays &amp; weather
              <br />
              in one seamless platform
            </p>
          </div>

          <a href="#destinations" className="arch-story-anchor">
            Explore Destinations
          </a>

          <div className="arch-weather-corner">
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginBottom: 2 }}>
              <CloudSun size={15} color="#ffffff" />
              <select
                aria-label="Live hero weather city"
                value={weatherCity}
                onChange={(e) => setWeatherCity(e.target.value)}
                style={{
                  background: 'transparent',
                  border: 0,
                  color: '#ffffff',
                  fontSize: 12.5,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                <option style={{ background: '#0d1522', color: '#fff' }}>Spiti Valley</option>
                <option style={{ background: '#0d1522', color: '#fff' }}>Pondicherry</option>
                <option style={{ background: '#0d1522', color: '#fff' }}>Hampi</option>
                <option style={{ background: '#0d1522', color: '#fff' }}>Shillong</option>
                <option style={{ background: '#0d1522', color: '#fff' }}>Coorg</option>
                <option style={{ background: '#0d1522', color: '#fff' }}>Jaipur</option>
              </select>
            </div>
            <strong className="mono">{weather?.available ? `${weather.temperature}°C` : '—'}</strong>
            <span>{weather === null ? 'Checking Open-Meteo…' : weather.condition || 'Current conditions'}</span>
          </div>
        </div>
      </section>

      {/* ── Band 2: Dark Editorial Story + Logged-In Active Trips Shortcut ─── */}
      <section className="arch-grid-lines" id="our-story">
        <div className="arch-story-band">
          <div className="arch-story-copy">
            <h2>
              Whether you&apos;re planning a quiet valley escape, a coastal weekend,{' '}
              <span>
                or a cross-state group trip, every itinerary, transfer, and shared expense lives together seamlessly.
              </span>
            </h2>
            <div className="arch-story-icons">
              <button
                type="button"
                className="arch-story-icon-btn"
                aria-label="Route timing workspace"
                onClick={() => navigateToPlanner('/explore')}
              >
                <Route size={16} />
              </button>
              <button
                type="button"
                className="arch-story-icon-btn"
                aria-label="Plan group budget"
                onClick={() => navigateToPlanner('/trips/new')}
              >
                <Wallet size={16} />
              </button>
              <button
                type="button"
                className="arch-story-icon-btn"
                aria-label="Station and rail logistics"
                onClick={() => navigateToPlanner('/dashboard')}
              >
                <TrainFront size={16} />
              </button>
            </div>
          </div>

          <div className="arch-story-thumbs">
            <button
              type="button"
              onClick={() => navigateToPlanner('/trips/new?destination=Spiti+Valley')}
              className="arch-story-thumb"
              style={{ padding: 0, cursor: 'pointer' }}
            >
              <img src="/images/spiti-valley.jpg" alt="Spiti Valley monastery at dusk" loading="lazy" />
            </button>
            <button
              type="button"
              onClick={() => navigateToPlanner('/trips/new?destination=Shillong')}
              className="arch-story-thumb"
              style={{ padding: 0, cursor: 'pointer' }}
            >
              <img src="/images/meghalaya-mist.jpg" alt="Misty pine valley and timber bridge in Shillong" loading="lazy" />
            </button>
          </div>
        </div>
      </section>

      {/* ── Band 3: Interactive Alabaster Destinations & Workspace Preview ── */}
      <section className="arch-overview-band arch-grid-lines-light" id="destinations">
        {user && myTrips.length > 0 && (
          <div style={{ position: 'relative', zIndex: 2, maxWidth: 1240, margin: '0 auto 40px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
              <div>
                <span className="arch-overview-tag">Your Travel Desk</span>
                <h2 style={{ fontSize: 22, margin: '8px 0 0' }}>Continue your saved workspaces</h2>
              </div>
              <Link href="/dashboard" className="arch-dark-pill">
                Open Full Travel Desk
                <ArrowRight size={14} />
              </Link>
            </div>
            <div className="upcoming-cards-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))' }}>
              {myTrips.map((trip, i) => (
                <Link key={trip.id} href={'/trips/' + trip.id} className="upcoming-mini-card">
                  <div className="upcoming-mini-top">
                    <span className="upcoming-mini-thumb">
                      <img src={photoFor(trip.destination)} alt={trip.destination} />
                    </span>
                    <span className={'date-pill-badge' + (i === 0 ? ' highlight' : '')}>
                      <span className="mono">{trip.status}</span>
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
                    <span className="travelers-chip">{trip.travelers} travelers</span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

        <div className="arch-overview-grid" id="how-it-works">
          <div className="arch-overview-left">
            <div>
              <span className="arch-overview-tag">Interactive Explorer</span>
              <h2>
                Escape to Places With Real Logistics Built In.
              </h2>
              <p>
                Filter diverse Indian routes by terrain. Inspect seasonality, realistic budgets, and overnight buffers
                before building a single day.
              </p>

              <div className="arch-switcher-pills" role="tablist" aria-label="Filter destination terrain" style={{ marginTop: 18 }}>
                {categories.map((c) => (
                  <button
                    key={c}
                    type="button"
                    role="tab"
                    aria-selected={cat === c}
                    className={cat === c ? 'active' : ''}
                    onClick={() => {
                      setCat(c);
                      setActiveIdx(0);
                    }}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigateToPlanner('/explore')}
              className="arch-dark-pill"
            >
              <Plus size={14} />
              Compare All 39+ Routes
            </button>
          </div>

          <div className="arch-showcase-card">
            <img src={activeEscape.image} alt={activeEscape.name} loading="lazy" />
            <div className="arch-showcase-shade" />
            <span className="arch-showcase-top">
              {activeEscape.category} · {activeEscape.region}
            </span>
            <div className="arch-showcase-bottom">
              <h3>{activeEscape.name}</h3>
              <p>{activeEscape.description}</p>
            </div>
          </div>

          <div className="arch-overview-right">
            <div>
              <div className="arch-meta-list">
                <div className="arch-meta-row">
                  <span>Destination</span>
                  <strong>{activeEscape.name}</strong>
                </div>
                <div className="arch-meta-row">
                  <span>Best Window</span>
                  <strong>{activeEscape.bestTime}</strong>
                </div>
                <div className="arch-meta-row">
                  <span>Ideal Duration</span>
                  <strong>{activeEscape.duration}</strong>
                </div>
                <div className="arch-meta-row">
                  <span>Estimated Group Cap</span>
                  <strong className="mono">{activeEscape.idealBudget}</strong>
                </div>
              </div>

              <div className="arch-switcher-pills" role="tablist" aria-label="Choose featured escape" style={{ marginTop: 12 }}>
                {visibleEscapes.map((item, idx) => (
                  <button
                    key={item.name}
                    type="button"
                    role="tab"
                    aria-selected={safeIdx === idx}
                    className={safeIdx === idx ? 'active' : ''}
                    onClick={() => setActiveIdx(idx)}
                  >
                    {item.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="arch-quote-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 10,
                    overflow: 'hidden',
                    display: 'inline-block',
                    flexShrink: 0,
                  }}
                >
                  <img src={activeEscape.image} alt={activeEscape.name} />
                </span>
                <div>
                  <strong style={{ display: 'block', fontSize: 12.5 }}>{activeEscape.name} Route Blueprint</strong>
                  <span style={{ fontSize: 11, color: '#6b7280' }}>{activeEscape.tags.join(' · ')}</span>
                </div>
              </div>
              <p>{activeEscape.description}</p>
              <button
                type="button"
                onClick={() => navigateToPlanner('/trips/new?destination=' + encodeURIComponent(activeEscape.name))}
                className="arch-quote-foot"
                style={{ width: '100%', background: 'none', border: 0, paddingLeft: 0, paddingRight: 0 }}
              >
                <span>Build {activeEscape.name} Itinerary</span>
                <ArrowRight size={14} />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ── Band 4: Dusk Floating CTA Card + Architectural Footer ─────────── */}
      <footer className="arch-footer-stage">
        <div className="arch-footer-bg">
          <img src="/images/coorg-hills.jpg" alt="Mist over Coorg hills at sunrise" loading="lazy" />
        </div>

        <div className="arch-cta-floating">
          <div className="arch-cta-copy">
            <h2>Ready for Your Next Escape?</h2>
            <p>
              {user
                ? 'Jump straight into your Travel Desk or start a fresh route with live weather, stays, and shared budgets.'
                : 'Sign in inside seconds — then build itineraries, track group expenses, and export calendar or PDF guides.'}
            </p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => navigateToPlanner('/trips/new')}
                className="arch-dark-pill"
              >
                <CalendarDays size={14} />
                {user ? 'Plan New Trip' : 'Sign In & Plan Trip'}
              </button>
              {!user && (
                <button
                  type="button"
                  onClick={() => openAuth('login', '/dashboard')}
                  className="btn secondary small"
                  style={{ borderRadius: 99 }}
                >
                  Open Travel Desk
                </button>
              )}
            </div>
          </div>
          <div className="arch-cta-media">
            <img src="/images/hampi-boulders.jpg" alt="Sunset over Hampi granite boulders and temple riverfront" loading="lazy" />
          </div>
        </div>

        <div className="arch-footer-cols">
          <div className="arch-footer-brand">
            <Logo />
            <p>
              Thoughtful route planning, honest transit buffers, and shared trip budgets for journeys across India.
            </p>
          </div>
          <div className="arch-footer-col">
            <h3>Explore</h3>
            <Link href="/explore">All Destinations</Link>
            <Link href="/trips/new">Route Builder</Link>
            <Link href="/#destinations">Featured Routes</Link>
          </div>
          <div className="arch-footer-col">
            <h3>Workspace</h3>
            <Link href="/dashboard">Travel Desk</Link>
            <Link href="/trips">My Trips</Link>
            <Link href="/settings">Preferences</Link>
          </div>
          <div className="arch-footer-col">
            <h3>Theme</h3>
            <ThemePicker />
          </div>
        </div>

        <div className="arch-footer-base">
          <span>Built by CODESCHMIEDE Technology Pvt. Ltd.</span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <MapPin size={12} /> Seamless full-stack travel workspace · Zero booking fees
          </span>
        </div>
      </footer>
    </div>
  );
}
