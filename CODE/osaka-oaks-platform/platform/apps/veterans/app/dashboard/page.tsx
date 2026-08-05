'use client';

import Link from 'next/link';
import { AppShell } from '@/components/AppShell';

export default function DashboardPage() {
  return (
    <AppShell title="Dashboard">
      <p className="muted">
        Authenticated via Okta · Profile Service integration for veteran verification.
      </p>
      <div className="grid">
        <div className="card">
          <h3>Claims</h3>
          <p className="muted">Open the claims list to track status.</p>
          <p style={{ marginTop: '0.75rem' }}>
            <Link className="btn btn-primary" href="/claims">
              Go to claims
            </Link>
          </p>
        </div>
        <div className="card">
          <h3>Veteran confirmation</h3>
          <p className="muted">API-key sandbox check (server-side only).</p>
          <p style={{ marginTop: '0.75rem' }}>
            <Link className="btn btn-ghost" href="/api/va/confirmation">
              Run confirmation stub
            </Link>
          </p>
        </div>
        <div className="card">
          <h3>Service history</h3>
          <p className="muted">Requires high assurance on your person_id.</p>
          <p style={{ marginTop: '0.75rem' }}>
            <Link className="btn btn-ghost" href="/service-history">
              Open history
            </Link>
          </p>
        </div>
      </div>
    </AppShell>
  );
}
