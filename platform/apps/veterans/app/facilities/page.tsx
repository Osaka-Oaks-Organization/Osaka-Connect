'use client';

import { useEffect, useState } from 'react';
import { PortalShell } from '@/components/PortalShell';

type Facility = {
  id?: string;
  attributes?: {
    name?: string;
    facility_type?: string;
    address?: { physical?: { city?: string; state?: string } };
  };
};

export default function FacilitiesPage() {
  const [lat, setLat] = useState('30.2672');
  const [long, setLong] = useState('-97.7431');
  const [source, setSource] = useState('');
  const [rows, setRows] = useState<Facility[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/va/facilities?lat=${encodeURIComponent(lat)}&long=${encodeURIComponent(long)}`
      );
      const json = await res.json();
      if (!json.ok) {
        setError(json.error ?? 'Facilities request failed');
        setRows([]);
        return;
      }
      setSource(json.source ?? '');
      setRows(Array.isArray(json.data) ? json.data : []);
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
    // initial Austin TX defaults
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <PortalShell title="VA Facilities">
      <form
        className="portal-toolbar"
        onSubmit={(e) => {
          e.preventDefault();
          void load();
        }}
      >
        <label>
          Lat
          <input value={lat} onChange={(e) => setLat(e.target.value)} />
        </label>
        <label>
          Long
          <input value={long} onChange={(e) => setLong(e.target.value)} />
        </label>
        <button className="btn btn-primary" type="submit" disabled={loading}>
          {loading ? 'Loading…' : 'Find nearby'}
        </button>
      </form>

      {source && (
        <p className="muted">
          Source: <strong>{source}</strong>
          {source === 'demo' ? ' — add VA_API_KEY_VA_FACILITIES for live sandbox results.' : null}
        </p>
      )}
      {error && <p className="portal-error">{error}</p>}

      <div className="portal-card-grid">
        {rows.map((f, i) => {
          const id = f.id ?? `fac-${i}`;
          const city = f.attributes?.address?.physical?.city;
          const state = f.attributes?.address?.physical?.state;
          return (
            <article key={id} className="portal-card">
              <h3>{f.attributes?.name ?? id}</h3>
              <p>
                {f.attributes?.facility_type ?? 'facility'}
                {city ? ` · ${city}${state ? `, ${state}` : ''}` : ''}
              </p>
            </article>
          );
        })}
      </div>
    </PortalShell>
  );
}
