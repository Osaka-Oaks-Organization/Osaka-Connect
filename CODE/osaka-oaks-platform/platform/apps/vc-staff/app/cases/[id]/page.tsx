'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { AppShell } from '@/components/AppShell';

export default function CaseDetailPage() {
  const params = useParams();
  const id = String(params?.id ?? '');
  return (
    <AppShell title={`Case ${id}`}>
      <p className="muted">
        <Link href="/cases">Cases</Link> / {id}
      </p>
      <div className="panel">
        <p>
          Case detail shell. Load domain data keyed by veteran{' '}
          <code>person_id</code> — never store IdP PII here.
        </p>
      </div>
    </AppShell>
  );
}
