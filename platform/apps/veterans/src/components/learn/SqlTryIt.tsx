'use client';

import { useMemo, useState } from 'react';

type Row = Record<string, string | number | null>;

/** Tiny in-browser demo DB — teaches SELECT shape without WASM/Neon round-trip. */
const TABLES: Record<string, Row[]> = {
  organizations: [
    { id: 'org_1', name: 'Osaka Oaks LLC', kind: 'internal' },
    { id: 'org_2', name: 'Partner Prime', kind: 'prime' },
  ],
  app_membership: [
    { person_id: 'p_vet', roles: 'user', org_id: 'org_1' },
    { person_id: 'p_staff', roles: 'staff,user', org_id: 'org_1' },
    { person_id: 'p_admin', roles: 'admin,staff,user', org_id: 'org_1' },
  ],
};

function runDemo(
  sql: string
): { columns: string[]; rows: Row[]; note?: string } | { error: string } {
  const q = sql.trim().replace(/;$/, '');
  const lower = q.toLowerCase();

  if (
    lower.includes('insert') ||
    lower.includes('update') ||
    lower.includes('delete') ||
    lower.includes('drop')
  ) {
    return {
      error: 'Demo runner is read-only. Use SELECT against organizations or app_membership.',
    };
  }

  if (lower.includes('app_membership') && lower.includes('join')) {
    const rows = TABLES.app_membership.map((m) => {
      const org = TABLES.organizations.find((o) => o.id === m.org_id);
      return {
        person_id: m.person_id,
        roles: m.roles,
        org_name: org?.name ?? null,
      };
    });
    return { columns: ['person_id', 'roles', 'org_name'], rows, note: 'Simulated LEFT JOIN' };
  }

  if (lower.includes('app_membership')) {
    return {
      columns: ['person_id', 'roles', 'org_id'],
      rows: TABLES.app_membership,
      note: 'In-memory demo — Neon when DATABASE_URL is set for app data',
    };
  }

  if (lower.includes('organization')) {
    return {
      columns: ['id', 'name', 'kind'],
      rows: TABLES.organizations,
    };
  }

  if (/^select\s+1$/i.test(q) || lower === 'select 1') {
    return { columns: ['?column?'], rows: [{ '?column?': 1 }] };
  }

  return {
    error:
      'Unrecognized demo query. Try:\nSELECT * FROM organizations;\nSELECT * FROM app_membership;\nSELECT … JOIN …',
  };
}

export function SqlTryIt({ initial }: { initial: string }) {
  const [sql, setSql] = useState(initial);
  const [ran, setRan] = useState(initial);
  const result = useMemo(() => runDemo(ran), [ran]);

  return (
    <div style={{ display: 'grid', gap: '0.75rem', marginTop: '1rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <strong style={{ fontSize: '0.9rem' }}>SQL demo runner</strong>
        <button type="button" className="btn btn-primary btn-sm" onClick={() => setRan(sql)}>
          Run
        </button>
      </div>
      <textarea
        value={sql}
        onChange={(e) => setSql(e.target.value)}
        rows={6}
        spellCheck={false}
        aria-label="SQL"
        style={{
          width: '100%',
          fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
          fontSize: '0.8rem',
          padding: '0.75rem',
          borderRadius: 8,
          border: '1px solid var(--fog)',
          background: 'var(--paper)',
        }}
      />
      {'error' in result ? (
        <pre
          style={{
            margin: 0,
            padding: '0.75rem',
            whiteSpace: 'pre-wrap',
            color: 'var(--danger)',
            background: 'var(--paper)',
            borderRadius: 8,
            border: '1px solid var(--fog)',
            fontSize: '0.8rem',
          }}
        >
          {result.error}
        </pre>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          {result.note ? (
            <p className="muted" style={{ fontSize: '0.8rem', margin: '0 0 0.5rem' }}>
              {result.note}
            </p>
          ) : null}
          <table className="w-full text-sm" style={{ borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                {result.columns.map((c) => (
                  <th
                    key={c}
                    style={{
                      textAlign: 'left',
                      padding: '0.35rem 0.5rem',
                      borderBottom: '1px solid var(--fog)',
                    }}
                  >
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {result.rows.map((row, i) => (
                <tr key={i}>
                  {result.columns.map((c) => (
                    <td
                      key={c}
                      style={{ padding: '0.35rem 0.5rem', borderBottom: '1px solid var(--fog)' }}
                    >
                      {row[c] == null ? '—' : String(row[c])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="muted" style={{ margin: 0, fontSize: '0.8rem' }}>
        Safe demo only. Production queries use Prisma + Neon with parameterized SQL — never string
        concat.
      </p>
    </div>
  );
}
