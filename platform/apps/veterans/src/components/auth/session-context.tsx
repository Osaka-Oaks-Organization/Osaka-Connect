'use client';

import { createContext, useContext, type ReactNode } from 'react';
import { hasAnyRole, type Role } from '@/routes/registry';

export interface ClientSession {
  email: string;
  name?: string;
  roles: Role[];
  idp: string;
}

const SessionContext = createContext<ClientSession | null>(null);

/**
 * Mount this in the protected layouts, feeding it the server-verified session.
 * Never treat this value as an authorization decision — it only decides what
 * to render. Every protected read/write is re-checked on the server.
 */
export function SessionProvider({
  session,
  children,
}: {
  session: ClientSession | null;
  children: ReactNode;
}) {
  return <SessionContext.Provider value={session}>{children}</SessionContext.Provider>;
}

export function useSession(): ClientSession | null {
  return useContext(SessionContext);
}

export function useRoles(): Role[] {
  return useContext(SessionContext)?.roles ?? [];
}

/** <Can roles={['admin']}>…</Can> — hides UI the user cannot use. */
export function Can({
  roles,
  fallback = null,
  children,
}: {
  roles: readonly Role[];
  fallback?: ReactNode;
  children: ReactNode;
}) {
  return hasAnyRole(useRoles(), roles) ? <>{children}</> : <>{fallback}</>;
}
