"use client";
import { useEffect, useState } from 'react';
import { ImagePlus, Loader2, X } from 'lucide-react';
import { request, Trip } from '@/lib/api';
import { photoFor } from '@/lib/destinations';

type Visual = { available: boolean; image: string | null; label: string; state: string };

export default function TripCover({ trip }: { trip: Trip }) {
  const [visual, setVisual] = useState<Visual | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setVisual(null);
    setError('');
    request<Visual>('/api/trips/' + trip.id + '/visual')
      .then((value) => {
        if (active) setVisual(value);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [trip.id]);

  async function create() {
    setBusy(true);
    setError('');
    try {
      setVisual(
        await request<Visual>('/api/trips/' + trip.id + '/visual', {
          method: 'POST',
          signal: AbortSignal.timeout(55000),
        })
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The cover image could not be created.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="trip-cover-wrap">
      <img
        className="trip-cover-image"
        src={visual?.image || photoFor(trip.destination)}
        alt={visual?.image ? 'Custom visual for ' + trip.destination : trip.destination + ' destination view'}
      />
      <div className="trip-cover-control">
        {visual?.image ? (
          <span className="cover-badge">
            <ImagePlus size={12} />
            Custom cover
          </span>
        ) : visual?.available ? (
          <button type="button" className="cover-btn" onClick={create} disabled={busy}>
            {busy ? <Loader2 size={13} className="spin" /> : <ImagePlus size={13} />}
            {busy ? 'Generating cover…' : 'Generate custom cover'}
          </button>
        ) : null}
      </div>
      {error && (
        <div className="visual-error" role="status">
          <span>{error}</span>
          <button type="button" aria-label="Dismiss image message" onClick={() => setError('')}>
            <X size={14} />
          </button>
        </div>
      )}
    </div>
  );
}
