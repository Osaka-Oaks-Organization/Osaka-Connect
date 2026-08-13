'use client';

import Link from 'next/link';
import { PortalShell } from '@/components/PortalShell';

export default function BenefitsPage() {
  return (
    <PortalShell title="Benefits overview">
      <p className="muted">
        Letters, direct deposit, and benefit categories — stubs until more VA OAuth endpoints are
        connected. Forms and facilities already use server-side API keys.
      </p>
      <div className="portal-dash">
        <div className="portal-tile span-4">
          <h3 style={{ marginTop: 0 }}>Letters</h3>
          <p className="hint">Benefit summary and civil service preference letters.</p>
        </div>
        <div className="portal-tile span-4">
          <h3 style={{ marginTop: 0 }}>Direct deposit</h3>
          <p className="hint">Read-only view when assurance is very high.</p>
        </div>
        <div className="portal-tile span-4">
          <h3 style={{ marginTop: 0 }}>Forms</h3>
          <p className="hint">
            <Link href="/forms">Open VA forms search</Link>
          </p>
        </div>
      </div>
    </PortalShell>
  );
}
