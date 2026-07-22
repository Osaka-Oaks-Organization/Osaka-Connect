'use client';

import Link from 'next/link';
import { AppShell } from '@/components/AppShell';

export default function DashboardPage() {
  return (
    <AppShell title="Dashboard">
      <p className="muted">Workforce plane · Okta · Profile person_id</p>
      <div className="grid">
        <div className="card">
          <h3>Open cases</h3>
          <p className="muted">Review the case queue.</p>
          <p style={{ marginTop: '0.75rem' }}>
            <Link className="btn btn-primary" href="/cases">
              View cases
            </Link>
          </p>
        </div>
        <div className="card">
          <h3>Staff directory</h3>
          <p className="muted">Groups: sys-admin / support-readonly.</p>
          <p style={{ marginTop: '0.75rem' }}>
            <Link className="btn btn-ghost" href="/staff">
              Open staff
            </Link>
          </p>
        </div>
      </div>
    </AppShell>
  );
}
