'use client';

import { AppShell } from '@/components/AppShell';

export default function BenefitsPage() {
  return (
    <AppShell title="Benefits overview">
      <p className="muted">
        Letters, direct deposit, and benefit categories — stubs until VA
        endpoints are connected.
      </p>
      <div className="grid">
        <div className="card">
          <h3>Letters</h3>
          <p>Benefit summary and civil service preference letters.</p>
        </div>
        <div className="card">
          <h3>Direct deposit</h3>
          <p>Read-only view when assurance is very high.</p>
        </div>
        <div className="card">
          <h3>Forms</h3>
          <p>VA forms catalog (API key sandbox).</p>
        </div>
      </div>
    </AppShell>
  );
}
