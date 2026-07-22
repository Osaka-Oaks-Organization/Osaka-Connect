'use client';

import { AppShell } from '@/components/AppShell';

export default function ProfilePage() {
  return (
    <AppShell title="Profile">
      <p className="muted">
        Shared attributes live in Profile Service — this app only stores{' '}
        <code>person_id</code>.
      </p>
      <div className="panel">
        <p>
          Sign in with Login.gov or ID.me to resolve your person_id, then load{' '}
          <code>/v1/profile/:id</code>.
        </p>
      </div>
    </AppShell>
  );
}
