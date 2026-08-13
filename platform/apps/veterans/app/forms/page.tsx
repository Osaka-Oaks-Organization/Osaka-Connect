'use client';

import { useEffect, useState } from 'react';
import { PortalShell } from '@/components/PortalShell';

type FormRow = {
  id?: string;
  attributes?: { form_name?: string; title?: string; url?: string };
};

export default function FormsPage() {
  const [q, setQ] = useState('');
  const [source, setSource] = useState<string>('');
  const [rows, setRows] = useState<FormRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function search(query: string) {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/va/forms?q=${encodeURIComponent(query)}`);
      const json = await res.json();
      if (!json.ok) {
        setError(json.error ?? 'Forms request failed');
        setRows([]);
        return;
      }
      setSource(json.source ?? '');
      const data = Array.isArray(json.data) ? json.data : [];
      setRows(data as FormRow[]);
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const initial = params.get('q') ?? '';
    setQ(initial);
    void search(initial);
  }, []);

  return (
    <PortalShell title="VA Forms">
      <form
        className="portal-toolbar"
        onSubmit={(e) => {
          e.preventDefault();
          void search(q);
        }}
      >
        <label className="sr-only" htmlFor="forms-q">
          Search forms
        </label>
        <input
          id="forms-q"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search by form number or title…"
        />
        <button className="btn btn-primary" type="submit" disabled={loading}>
          {loading ? 'Searching…' : 'Search'}
        </button>
      </form>

      {source && (
        <p className="muted">
          Source: <strong>{source}</strong>
          {source === 'demo' ? ' — add VA_API_KEY_VA_FORMS for live sandbox results.' : null}
        </p>
      )}
      {error && <p className="portal-error">{error}</p>}

      <div className="portal-panel">
        <table className="portal-table">
          <thead>
            <tr>
              <th>Form</th>
              <th>Title</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => {
              const id = row.id ?? row.attributes?.form_name ?? `row-${i}`;
              const title = row.attributes?.title ?? '—';
              const href = row.attributes?.url;
              return (
                <tr key={id}>
                  <td>
                    <code>{id}</code>
                  </td>
                  <td>{title}</td>
                  <td>
                    {href ? (
                      <a href={href} target="_blank" rel="noopener noreferrer">
                        Open
                      </a>
                    ) : (
                      '—'
                    )}
                  </td>
                </tr>
              );
            })}
            {!loading && rows.length === 0 && (
              <tr>
                <td colSpan={3}>No forms matched.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </PortalShell>
  );
}
