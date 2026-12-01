"use client";
import { useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Search } from 'lucide-react';
import { destinations } from '@/lib/destinations';
import DiscoveryPlanner from '@/components/DiscoveryPlanner';

const categories = ['All', 'Mountains', 'Coast', 'Culture', 'Heritage', 'Outdoors'];

export default function Explore() {
  const [view, setView] = useState<'match' | 'browse'>('match');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');

  const filtered = destinations.filter((place) => {
    const matchesCategory = category === 'All' || place.category === category;
    const matchesSearch = (place.name + ' ' + place.region + ' ' + place.tags.join(' '))
      .toLowerCase()
      .includes(search.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">DISCOVER INDIA</span>
          <h1>Find your next escape.</h1>
          <p>Compare realistic getaways by travel time, daylight hours, and group budget.</p>
        </div>
      </div>

      <div className="segmented-tabs" role="tablist" aria-label="Explore modes">
        <button
          type="button"
          role="tab"
          aria-selected={view === 'match'}
          className={view === 'match' ? 'active' : ''}
          onClick={() => setView('match')}
        >
          Match by budget & city
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={view === 'browse'}
          className={view === 'browse' ? 'active' : ''}
          onClick={() => setView('browse')}
        >
          Browse destinations
        </button>
      </div>

      {view === 'match' ? (
        <DiscoveryPlanner />
      ) : (
        <>
          <div className="trip-toolbar">
            <div className="chips" role="group" aria-label="Filter by category">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={category === cat ? 'selected' : ''}
                  onClick={() => setCategory(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>
            <label className="search-input">
              <Search size={15} />
              <input
                aria-label="Search destinations"
                placeholder="Search city or tag…"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </label>
          </div>

          <div className="explore-grid">
            {filtered.map((place) => (
              <article className="explore-card panel" key={place.name}>
                <div className="explore-image">
                  <img src={place.image} alt={place.name + ', ' + place.region} loading="lazy" />
                  <span>{place.duration}</span>
                </div>
                <div className="explore-body">
                  <span className="eyebrow">{place.region}</span>
                  <h2>{place.name}</h2>
                  <p>{place.description}</p>
                  <div className="guide-place-tags" style={{ marginBottom: 14 }}>
                    {place.tags.map((tag) => (
                      <span key={tag}>{tag}</span>
                    ))}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 'auto' }}>
                    <Link href={'/trips/new?destination=' + encodeURIComponent(place.name)} className="text-link">
                      Plan a trip here
                      <ArrowUpRight size={15} />
                    </Link>
                    <Link
                      href={'/trips/new?destination=' + encodeURIComponent(place.name)}
                      className="circle-arrow-btn"
                      aria-label={'Quick start ' + place.name}
                    >
                      <ArrowUpRight size={15} />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
          {!filtered.length && (
            <p className="empty">No destinations match that filter. Try clearing the search or choosing another category.</p>
          )}
        </>
      )}
    </>
  );
}
