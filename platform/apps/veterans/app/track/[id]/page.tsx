'use client';

import Link from 'next/link';
import { AppShell } from '@/components/AppShell';
import { TrackLookup } from '@/components/shipping/TrackLookup';

type Props = { params: { id: string } };

export default function TrackDetailPage({ params }: Props) {
  const id = decodeURIComponent(params.id);

  return (
    <AppShell title="Shipment status">
      <p style={{ marginTop: 0 }}>
        <Link href="/track">← New lookup</Link>
      </p>
      <TrackLookup initialNumber={id} autoFetch />
    </AppShell>
  );
}
