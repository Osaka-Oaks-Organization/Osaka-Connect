'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { CarrierId, NormalizedTrackingResult } from '@/domain/shipping/types';
import { TrackingTimeline } from '@/components/shipping/TrackingTimeline';

type TrackResponse = {
  ok: boolean;
  shipment?: NormalizedTrackingResult;
  carriers_configured?: Record<string, boolean>;
  error?: string;
  hint?: string;
};

export function TrackLookup({
  initialNumber = '',
  initialCarrier,
  autoFetch = false,
}: {
  initialNumber?: string;
  initialCarrier?: CarrierId;
  autoFetch?: boolean;
}) {
  const router = useRouter();
  const [number, setNumber] = useState(initialNumber);
  const [carrier, setCarrier] = useState<CarrierId | ''>(initialCarrier ?? '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shipment, setShipment] = useState<NormalizedTrackingResult | null>(null);
  const [configured, setConfigured] = useState<Record<string, boolean> | null>(null);
  const autoRan = useRef(false);

  const run = useCallback(
    async (n: string, c?: CarrierId | '') => {
      const trimmed = n.trim();
      if (trimmed.length < 8) {
        setError('Enter a tracking number (at least 8 characters).');
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const q = new URLSearchParams({ tracking_number: trimmed });
        if (c) q.set('carrier', c);
        const res = await fetch(`/api/track?${q}`);
        const json = (await res.json()) as TrackResponse;
        setConfigured(json.carriers_configured ?? null);
        if (!json.ok || !json.shipment) {
          setShipment(null);
          setError(json.hint ?? json.error ?? 'Lookup failed');
          return;
        }
        setShipment(json.shipment);
        router.replace(`/track/${encodeURIComponent(json.shipment.trackingNumber)}`, {
          scroll: false,
        });
      } catch {
        setError('Network error — try again.');
        setShipment(null);
      } finally {
        setLoading(false);
      }
    },
    [router]
  );

  useEffect(() => {
    if (!autoFetch || !initialNumber || autoRan.current) return;
    autoRan.current = true;
    const fromUrl =
      typeof window !== 'undefined'
        ? (new URLSearchParams(window.location.search).get('carrier') as CarrierId | null)
        : null;
    void run(initialNumber, initialCarrier ?? fromUrl ?? '');
  }, [autoFetch, initialNumber, initialCarrier, run]);

  return (
    <div>
      <form
        className="panel"
        style={{ padding: '1.25rem', marginBottom: '1.25rem' }}
        onSubmit={(e) => {
          e.preventDefault();
          void run(number, carrier);
        }}
      >
        <label htmlFor="tracking_number" style={{ display: 'block', fontWeight: 600 }}>
          Tracking number
        </label>
        <input
          id="tracking_number"
          name="tracking_number"
          className="input"
          value={number}
          onChange={(e) => setNumber(e.target.value)}
          placeholder="e.g. 9400111899562555123456 or 1Z…"
          autoComplete="off"
          spellCheck={false}
          style={{ width: '100%', marginTop: '0.35rem', marginBottom: '0.75rem' }}
        />
        <label htmlFor="carrier" style={{ display: 'block', fontWeight: 600 }}>
          Carrier (optional)
        </label>
        <select
          id="carrier"
          className="input"
          value={carrier}
          onChange={(e) => setCarrier(e.target.value as CarrierId | '')}
          style={{ width: '100%', marginTop: '0.35rem', marginBottom: '1rem' }}
        >
          <option value="">Auto-detect</option>
          <option value="usps">USPS</option>
          <option value="fedex">FedEx</option>
          <option value="ups">UPS</option>
        </select>
        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? 'Looking up…' : 'Track package'}
        </button>
        {configured && (
          <p
            className="muted"
            style={{ marginTop: '0.75rem', marginBottom: 0, fontSize: '0.85rem' }}
          >
            Live APIs:{' '}
            {(['usps', 'fedex', 'ups'] as const)
              .map((k) => `${k.toUpperCase()} ${configured[k] ? 'on' : 'demo'}`)
              .join(' · ')}
          </p>
        )}
      </form>

      {error ? (
        <p
          role="alert"
          className="panel"
          style={{ padding: '1rem', color: 'var(--danger, #b42318)' }}
        >
          {error}
        </p>
      ) : null}

      {shipment ? <TrackingTimeline shipment={shipment} /> : null}
    </div>
  );
}
