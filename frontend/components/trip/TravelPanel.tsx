"use client";
import { FormEvent, useEffect, useState } from 'react';
import { ArrowUpRight, BedDouble, Check, ExternalLink, MapPin, TrainFront } from 'lucide-react';
import { request, Trip } from '@/lib/api';

type Train = { number: string; name: string; departure: string; arrival: string; duration: string };
type Rail = {
  available: boolean;
  trains: Train[];
  from_station: string | null;
  to_station: string | null;
  railhead_note: string;
  message: string;
  booking_url: string;
  enquiry_url: string;
  search_url: string;
  checked_at?: string;
};
type Stay = { name: string; type: string; address: string; website: string | null; map_url: string };
type Stays = {
  available: boolean;
  stays: Stay[];
  message: string;
  source: string;
  booking_url: string;
  hotels_url: string;
  maps_url: string;
  checked_at?: string;
};

export default function TravelPanel({ trip }: { trip: Trip }) {
  const [rail, setRail] = useState<Rail | null>(null);
  const [stays, setStays] = useState<Stays | null>(null);
  const [railError, setRailError] = useState('');
  const [stayError, setStayError] = useState('');
  const [busy, setBusy] = useState(false);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  useEffect(() => {
    let active = true;
    request<Rail>('/api/trips/' + trip.id + '/rail')
      .then((data) => {
        if (active) {
          setRail(data);
          setFrom(data.from_station || '');
          setTo(data.to_station || '');
        }
      })
      .catch((error) => {
        if (active) setRailError(error.message);
      });
    request<Stays>('/api/trips/' + trip.id + '/stays')
      .then((data) => {
        if (active) setStays(data);
      })
      .catch((error) => {
        if (active) setStayError(error.message);
      });
    return () => {
      active = false;
    };
  }, [trip.id]);

  async function searchRail(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setRailError('');
    try {
      setRail(
        await request<Rail>(
          '/api/trips/' +
            trip.id +
            '/rail?' +
            new URLSearchParams({ from_station: from.toUpperCase(), to_station: to.toUpperCase() })
        )
      );
    } catch (e) {
      setRailError(e instanceof Error ? e.message : 'Timetable lookup failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="travel-research">
      <div className="research-heading">
        <span className="eyebrow">TRANSIT & ACCOMMODATION RESEARCH</span>
        <h2>Stations, trains & verified stays</h2>
        <p>
          {trip.origin || 'Your origin'} → {trip.destination} · {trip.travelers} traveler{trip.travelers === 1 ? '' : 's'} ·{' '}
          {trip.travel_mode || 'Flexible'}
        </p>
      </div>

      <section className="panel research-section">
        <div className="research-title">
          <span>
            <TrainFront size={22} />
          </span>
          <div>
            <h3>Rail connection</h3>
            <p>Check recommended railheads and search official schedules.</p>
          </div>
          <span className="research-source">{rail?.available ? 'Provider timetable' : 'Official enquiry'}</span>
        </div>
        {railError && (
          <p className="alert error" role="alert">
            {railError}
          </p>
        )}
        {!rail && !railError ? (
          <p className="research-loading">Finding station guidance…</p>
        ) : (
          rail && (
            <>
              <div className="railhead-note">
                <MapPin size={17} />
                <div>
                  <strong>Destination railhead</strong>
                  <p>{rail.railhead_note}</p>
                </div>
              </div>
              <form onSubmit={searchRail} className="rail-search">
                <label className="field">
                  From station code
                  <input
                    aria-label="From station code"
                    value={from}
                    onChange={(e) => setFrom(e.target.value.toUpperCase())}
                    placeholder="NDLS"
                    pattern="[A-Z]{2,5}"
                    minLength={2}
                    maxLength={5}
                    required
                  />
                </label>
                <label className="field">
                  To station code
                  <input
                    aria-label="To station code"
                    value={to}
                    onChange={(e) => setTo(e.target.value.toUpperCase())}
                    placeholder="CDG"
                    pattern="[A-Z]{2,5}"
                    minLength={2}
                    maxLength={5}
                    required
                  />
                </label>
                <button className="btn secondary" disabled={busy}>
                  {busy ? 'Checking…' : 'Check timetable'}
                </button>
              </form>
              <p className="field-note">{rail.message}</p>
              {rail.available &&
                (rail.trains.length ? (
                  <div className="rail-results">
                    <div className="comparison-scroll">
                      <table>
                        <thead>
                          <tr>
                            <th>Train</th>
                            <th>Departure</th>
                            <th>Arrival</th>
                            <th>Duration</th>
                          </tr>
                        </thead>
                        <tbody>
                          {rail.trains.map((train) => (
                            <tr key={train.number}>
                              <th>
                                {train.name}
                                <small className="mono">{train.number}</small>
                              </th>
                              <td className="mono">{train.departure || 'Check provider'}</td>
                              <td className="mono">{train.arrival || 'Check provider'}</td>
                              <td className="mono">{train.duration || 'Check provider'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ) : (
                  <p>No direct trains returned for these station codes. Try nearby railheads or official enquiry.</p>
                ))}
              <div className="research-links">
                <a className="btn primary" target="_blank" rel="noreferrer" href={rail.booking_url}>
                  Search on IRCTC
                  <ArrowUpRight size={15} />
                </a>
                <a className="btn secondary" target="_blank" rel="noreferrer" href={rail.enquiry_url}>
                  Official train enquiry
                  <ExternalLink size={14} />
                </a>
                <a className="text-link" target="_blank" rel="noreferrer" href={rail.search_url}>
                  Search route online
                  <ArrowUpRight size={14} />
                </a>
              </div>
              <p className="field-note">
                Confirm live seat availability, running days, and fares directly on IRCTC or NTES.
              </p>
            </>
          )
        )}
      </section>

      <section className="panel research-section">
        <div className="research-title">
          <span>
            <BedDouble size={22} />
          </span>
          <div>
            <h3>Stays from OpenStreetMap</h3>
            <p>Real named hotels, guesthouses, and hostels near your destination.</p>
          </div>
          <span className="research-source">OpenStreetMap</span>
        </div>
        {stayError && (
          <p className="alert error" role="alert">
            {stayError}
          </p>
        )}
        {!stays && !stayError ? (
          <p className="research-loading">Looking up named stays around {trip.destination}…</p>
        ) : (
          stays && (
            <>
              <p className="field-note">{stays.message}</p>
              <div className="stay-grid">
                {stays.stays.map((stay) => (
                  <article className="stay-card" key={stay.map_url}>
                    <span className="eyebrow">{stay.type}</span>
                    <h4>{stay.name}</h4>
                    <p>
                      <MapPin size={13} />
                      {stay.address}
                    </p>
                    <span className="stay-status">Verify room rates & availability directly</span>
                    <div>
                      <a className="text-link" href={stay.map_url} target="_blank" rel="noreferrer">
                        View on map
                        <ArrowUpRight size={14} />
                      </a>
                      {stay.website && (
                        <a className="text-link" href={stay.website} target="_blank" rel="noreferrer">
                          Website
                          <ArrowUpRight size={14} />
                        </a>
                      )}
                    </div>
                  </article>
                ))}
              </div>
              <div className="research-links">
                <a className="btn primary" href={stays.booking_url} target="_blank" rel="noreferrer">
                  Compare stays for dates
                  <ArrowUpRight size={15} />
                </a>
                <a className="btn secondary" href={stays.hotels_url} target="_blank" rel="noreferrer">
                  Google Hotels
                  <ArrowUpRight size={15} />
                </a>
                <a className="text-link" href={stays.maps_url} target="_blank" rel="noreferrer">
                  Explore on Google Maps
                  <ArrowUpRight size={14} />
                </a>
              </div>
              <p className="field-note">
                Map data ©{' '}
                <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
                  OpenStreetMap contributors
                </a>
                .{stays.checked_at ? ` Checked ${new Date(stays.checked_at).toLocaleDateString('en-IN')}.` : ''}
              </p>
            </>
          )
        )}
      </section>

      <div className="research-checklist panel">
        <Check size={17} />
        <p>Keep PNR numbers, hotel contacts, and check-in rules in your private Notes tab once booked.</p>
      </div>
    </div>
  );
}
