'use client';

import { PortalShell } from '@/components/PortalShell';

export default function ServiceHistoryPage() {
  return (
    <PortalShell title="Service history">
      <p className="muted">Requires Profile assurance ≥ high (Login.gov IAL2 / ID.me).</p>
      <div className="panel">
        <p>
          No periods loaded yet. Connect Veteran Service History &amp; Eligibility (OAuth ACG) when
          client credentials are issued — env{' '}
          <code>VA_OAUTH_CLIENT_ID_VETERAN_SERVICE_HISTORY</code>.
        </p>
      </div>
    </PortalShell>
  );
}
