'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { PortalShell } from '@/components/PortalShell';

export default function ClaimDetailPage() {
  const params = useParams();
  const id = String(params?.id ?? '');

  return (
    <PortalShell title={`Claim ${id}`}>
      <p className="muted">
        <Link href="/claims">Claims</Link> / {id}
      </p>
      <div className="panel">
        <p>
          Detail shell for claim <code>{id}</code>. Wire Benefits Claims OAuth (Track B) here with
          assurance checks from Profile Service.
        </p>
      </div>
    </PortalShell>
  );
}
