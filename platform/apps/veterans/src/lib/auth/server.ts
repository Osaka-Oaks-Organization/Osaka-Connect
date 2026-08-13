import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { hasAnyRole, path, type Plane, type Role } from '@/routes/registry';
import { LOGIN_START } from './claims';
import {
  SESSION_COOKIE,
  openSession,
  sealSession,
  sessionCookieOptions,
  clearedCookieOptions,
  type SessionUser,
} from './session';

/**
 * `await cookies()` is correct on Next 15 and harmless on Next 14 (awaiting a
 * non-promise resolves to the value), so this works on both.
 */
export async function getSession(): Promise<SessionUser | null> {
  const store = await cookies();
  return openSession(store.get(SESSION_COOKIE)?.value);
}

/**
 * The real authorization boundary. Middleware is a UX redirect that can be
 * bypassed by rewrites and direct RSC payload requests — call this in every
 * protected layout and in any server action that touches protected data.
 */
export async function requireSession(plane: Plane): Promise<SessionUser> {
  const session = await getSession();
  if (!session) redirect(LOGIN_START[plane]);
  return session;
}

export async function requireRoles(plane: Plane, required: readonly Role[]): Promise<SessionUser> {
  const session = await requireSession(plane);
  if (!hasAnyRole(session.roles, required)) redirect(path('unauthorized'));
  return session;
}

/** Call from a route handler or server action after a successful callback. */
export async function startSession(user: SessionUser): Promise<void> {
  const token = await sealSession(user);
  const store = await cookies();
  store.set(SESSION_COOKIE, token, sessionCookieOptions());
}

export async function endSession(): Promise<void> {
  const store = await cookies();
  store.set(SESSION_COOKIE, '', clearedCookieOptions());
}
