'use client';

import type { Session } from 'next-auth';
import { SessionProvider } from 'next-auth/react';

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
      {children}
    </SessionProvider>
  );
}
