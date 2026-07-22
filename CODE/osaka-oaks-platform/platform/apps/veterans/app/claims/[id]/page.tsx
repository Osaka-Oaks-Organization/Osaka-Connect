'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { AppShell } from '@/components/AppShell';

export default function ClaimDetailPage() {
  const params = useParams();
  const id = String(params?.id ?? '');

  return (
    <AppShell title={`Claim ${id}`}>
      <p className="muted">
        <Link href="/claims">Claims</Link> / {id}
      </p>
      <div className="panel">
        <p>
          Detail shell for claim <code>{id}</code>. Wire{' '}
          <code>@platform/va-api</code> Benefits Claims here with assurance
          checks from Profile Service.
        </p>
      </div>
    </AppShell>
  );
}
