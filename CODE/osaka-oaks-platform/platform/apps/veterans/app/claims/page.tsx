'use client';

import Link from 'next/link';
import { AppShell } from '@/components/AppShell';

const SAMPLE = [
  { id: 'clm-1001', title: 'Compensation — tinnitus', status: 'Evidence gathering' },
  { id: 'clm-1002', title: 'Pension inquiry', status: 'Closed' },
  { id: 'clm-1003', title: 'Dependency update', status: 'Decision' },
];

export default function ClaimsPage() {
  return (
    <AppShell title="Benefits claims">
      <p className="muted">
        Sample rows until VA Benefits Claims OAuth is wired for your person_id.
      </p>
      <div className="panel">
        <table>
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
    </AppShell>
  );
}
