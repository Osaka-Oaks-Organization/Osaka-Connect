'use client';

import { AppShell } from '@/components/AppShell';
import { TrackLookup } from '@/components/shipping/TrackLookup';

export default function TrackLookupPage() {
  return (
    <AppShell title="Track a shipment">
      <p className="muted" style={{ maxWidth: '36rem' }}>
        Public tracking for USPS, FedEx, and UPS. Carrier secrets never reach the browser. Without
        API credentials the server returns a demo timeline so you can verify the UI.
      </p>
      <TrackLookup />
    </AppShell>
  );
}
