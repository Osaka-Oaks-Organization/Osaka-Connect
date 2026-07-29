'use client';

import { AppShell } from '@/components/AppShell';

export default function ServiceHistoryPage() {
  return (
    <AppShell title="Service history">
      <p className="muted">
        Requires Profile assurance ≥ high (Login.gov IAL2 / ID.me).
      </p>
      <div className="panel">
        <p>
          No periods loaded yet. Connect Veteran Service History &amp;
          Eligibility (OAuth ACG) via <code>@platform/va-api</code>.
        </p>
      </div>
    </AppShell>
  );
}
