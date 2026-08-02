'use client';

import type { Session } from 'next-auth';
import { SessionProvider, useSession } from 'next-auth/react';
import { useEffect } from 'react';
import { EntityProvider } from '@/components/entity/entity-provider';
import { clearClientPersistedData } from '@/lib/client-persist';

function PrivacyReset() {
  const { status } = useSession();
  useEffect(() => {
    // Drop any leftover browser drafts on every session resolve.
    // Authenticated data loads only from ownership-scoped APIs.
    if (status === 'loading') return;
    clearClientPersistedData();
  }, [status]);
  return null;
}

export function Providers({
  children,
  session,
}: {
  children: React.ReactNode;
  session: Session | null;
}) {
  // Important: pass `undefined` (not `null`) when unauthenticated on the server.
  // Auth.js treats an explicit `session={null}` as a final "logged out" state and
  // will not refetch — which leaves the header stuck on "Sign In" even when the
  // browser already has a valid session cookie.
  return (
    <SessionProvider session={session ?? undefined} refetchOnWindowFocus={false}>
      <PrivacyReset />
      <EntityProvider>{children}</EntityProvider>
    </SessionProvider>
  );
}
