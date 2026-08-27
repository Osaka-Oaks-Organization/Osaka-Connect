'use client';

import { useEffect, useState } from 'react';
import { WorkspaceShell } from '@/components/ledger-ui';
import { REFUSED } from '@/engine/letters';
import type { Basis } from '@/engine/letters';

type BasesResponse = { ok: boolean; bases: Basis[]; refused: Record<string, string> };

export default function DisputesPage() {
  const [bases, setBases] = useState<Basis[]>([]);
  const [refused, setRefused] = useState<Record<string, string>>(REFUSED);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const res = await fetch('/api/engine/disputes');
        const data = (await res.json()) as BasesResponse;
        if (data.ok) {
          setBases(data.bases);
          setRefused(data.refused);
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Failed to load bases');
      }
    })();
  }, []);

  return (
    <WorkspaceShell title="Disputes — evidence-gated bases">
      <p className="muted" style={{ marginBottom: '1.5rem', maxWidth: 720 }}>
        A letter may assert a fact only if that fact is bound to evidence already
        on file. The Credit workspace estimate is unchanged. Refused templates
        (609/no-contract, bulk dispute, CPN/sweep) stay refused in code.
      </p>
      {error ? <p style={{ color: 'var(--danger)' }}>{error}</p> : null}

      <div className="space-y-4 mb-10">
        {bases.map((b) => (
          <article key={b.key} className="panel" style={{ padding: '1.1rem' }}>
            <h2 style={{ margin: 0 }}>{b.label}</h2>
            <p className="muted" style={{ marginTop: 6 }}>{b.guidance}</p>
            <p className="muted" style={{ fontFamily: 'monospace', fontSize: 12, marginTop: 8 }}>
              requires {b.requires.join(', ')} · route {b.route}
              {b.needsAttestation ? ' · attestation required' : ''}
            </p>
          </article>
        ))}
      </div>

      <h2>Explicitly refused</h2>
      <ul className="space-y-3" style={{ listStyle: 'none', padding: 0 }}>
        {Object.entries(refused).map(([key, why]) => (
          <li key={key} className="panel" style={{ padding: '1rem', borderColor: 'var(--danger)' }}>
            <div style={{ fontFamily: 'monospace', fontWeight: 600 }}>{key}</div>
            <p className="muted" style={{ marginTop: 6 }}>{why}</p>
          </li>
        ))}
      </ul>
    </WorkspaceShell>
  );
}
