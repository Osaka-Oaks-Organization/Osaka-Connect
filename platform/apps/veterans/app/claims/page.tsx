'use client';

import Link from 'next/link';
import { PortalShell } from '@/components/PortalShell';

const SAMPLE = [
  { id: 'clm-1001', title: 'Compensation — tinnitus', status: 'Evidence gathering' },
  { id: 'clm-1002', title: 'Pension inquiry', status: 'Closed' },
  { id: 'clm-1003', title: 'Dependency update', status: 'Decision' },
];

export default function ClaimsPage() {
  return (
    <PortalShell
      title="Benefits claims"
      actions={
        <Link className="btn btn-ghost" href="/benefits">
          Benefits overview
        </Link>
      }
    >
      <p className="muted">
        Sample rows until VA Benefits Claims OAuth (ACG) is wired for your person_id. Keys stay
        server-side — never in the browser.
      </p>
      <div className="portal-panel">
        <table className="portal-table">
          <thead>
            <tr>
              <th>Claim</th>
              <th>Status</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {SAMPLE.map((c) => (
              <tr key={c.id}>
                <td>{c.title}</td>
                <td>{c.status}</td>
                <td>
                  <Link href={`/claims/${c.id}`}>Open</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </PortalShell>
  );
}
