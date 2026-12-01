"use client";
import { useEffect, useState } from 'react';
import { CloudSun, Droplets, ExternalLink, MapPin, Navigation, Thermometer } from 'lucide-react';
import { Plan, Trip, request } from '@/lib/api';
import { Spinner } from '@/components/ui';

type Info = {
  available: boolean;
  message: string;
  attribution?: string;
  current?: { temperature: number; condition: string } | null;
  location?: { name: string; latitude: number; longitude: number; country: string; timezone: string };
  weather?: {
    time: string[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    precipitation_probability_max: number[];
    conditions?: string[];
  };
};

export default function MapPanel({ trip, plan }: { trip: Trip; plan?: Plan | null }) {
  const [info, setInfo] = useState<Info | null>(null);
  const [selectedDay, setSelectedDay] = useState<number>(1);

  useEffect(() => {
    let active = true;
    request<Info>('/api/trips/' + trip.id + '/travel-info')
      .then((r) => {
        if (active) setInfo(r);
      })
      .catch(() => {
        if (active) setInfo({ available: false, message: 'Live travel information is temporarily unavailable.' });
      });
    return () => {
      active = false;
    };
  }, [trip.id]);

  const place = info?.location;
  const bbox = place
    ? [place.longitude - 0.045, place.latitude - 0.035, place.longitude + 0.045, place.latitude + 0.035].join(',')
    : '';
  const activeDayPlan = plan?.days?.find((d) => d.day === selectedDay) || plan?.days?.[0];

  return (
    <div className="map-layout">
      <div className="map-col">
        <section className="panel map-panel">
          <div className="section-heading">
            <div>
              <span className="eyebrow">DESTINATION MAP</span>
              <h2>{place?.name || trip.destination}</h2>
            </div>
            <a
              href={'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(trip.destination)}
              target="_blank"
              rel="noreferrer"
              className="btn secondary small"
            >
              Open in Google Maps
              <ExternalLink size={13} />
            </a>
          </div>
          {!info ? (
            <Spinner label="Finding destination coordinates…" />
          ) : place ? (
            <iframe
              title={'Map of ' + place.name}
              src={
                'https://www.openstreetmap.org/export/embed.html?bbox=' +
                encodeURIComponent(bbox) +
                '&layer=mapnik&marker=' +
                place.latitude +
                ',' +
                place.longitude
              }
              loading="lazy"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="inline-empty">
              <MapPin size={26} />
              <h3>Map preview unavailable</h3>
              <p>{info.message}</p>
            </div>
          )}
          <footer>Map data © OpenStreetMap contributors. Coordinates show the destination center.</footer>
        </section>

        {plan && plan.days.length > 0 && (
          <section className="panel map-stops-panel">
            <div className="section-heading">
              <div>
                <span className="eyebrow">ITINERARY STOPS ON MAP</span>
                <h3>Day-by-day places</h3>
              </div>
              <div className="chips" role="group" aria-label="Choose day stops">
                {plan.days.map((d) => (
                  <button
                    type="button"
                    key={d.day}
                    className={activeDayPlan?.day === d.day ? 'selected' : ''}
                    onClick={() => setSelectedDay(d.day)}
                  >
                    Day {d.day}
                  </button>
                ))}
              </div>
            </div>
            {activeDayPlan && (
              <div className="map-stops-list">
                {activeDayPlan.activities.map((a, idx) => (
                  <a
                    key={idx}
                    className="map-stop-row"
                    href={
                      'https://www.google.com/maps/search/?api=1&query=' +
                      encodeURIComponent(a.location + ', ' + trip.destination)
                    }
                    target="_blank"
                    rel="noreferrer"
                  >
                    <span className="mono">{a.time}</span>
                    <div>
                      <strong>{a.activity}</strong>
                      <small>
                        <MapPin size={11} /> {a.location}
                      </small>
                    </div>
                    <Navigation size={14} />
                  </a>
                ))}
              </div>
            )}
          </section>
        )}
      </div>

      <section className="panel weather-panel">
        <div className="weather-panel-head">
          <span className="weather-icon">
            <CloudSun size={26} />
          </span>
          {info?.current && (
            <div className="weather-current-pill">
              <strong className="mono">{info.current.temperature}°C</strong>
              <span>{info.current.condition}</span>
            </div>
          )}
        </div>
        <span className="eyebrow">7-DAY FORECAST</span>
        <h2>Weather window</h2>
        <p>{info?.message || 'Loading the current forecast…'}</p>
        <div className="weather-rows">
          {info?.weather?.time?.map((d, i) => (
            <div className="weather-row" key={d}>
              <div>
                <strong>{new Date(d + 'T12:00:00').toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric' })}</strong>
                {info.weather?.conditions?.[i] && <small>{info.weather.conditions[i]}</small>}
              </div>
              <span className="mono">
                <Thermometer size={13} />
                {Math.round(info.weather!.temperature_2m_min[i])}°–{Math.round(info.weather!.temperature_2m_max[i])}°
              </span>
              <span className="mono">
                <Droplets size={12} />
                {info.weather!.precipitation_probability_max[i]}%
              </span>
            </div>
          ))}
        </div>
        <small>Forecast by Open-Meteo. Re-check closer to departure for trips beyond 7 days.</small>
      </section>
    </div>
  );
}
