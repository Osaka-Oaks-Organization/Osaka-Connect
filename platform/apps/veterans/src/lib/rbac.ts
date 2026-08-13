/**
 * Server-side RBAC (authorization). UI helpers are UX only — enforce here.
 * Roles: user (citizen/veteran), staff, admin (Okta workforce).
 */

import type { AppRole } from './auth-okta';
import { rolesFromGroups } from './auth-okta';

export type { AppRole };

export type Action =
  | 'read:own_profile'
  | 'read:cases'
  | 'write:cases'
  | 'read:va_confirmation'
  | 'manage:users'
  | 'manage:staff'
  | 'access:admin'
  | 'access:staff';

const ROLE_ACTIONS: Record<AppRole, Action[]> = {
  user: ['read:own_profile', 'read:cases', 'write:cases', 'read:va_confirmation'],
  staff: [
    'read:own_profile',
    'read:cases',
    'write:cases',
    'read:va_confirmation',
    'manage:users',
    'access:staff',
  ],
  admin: [
    'read:own_profile',
    'read:cases',
    'write:cases',
    'read:va_confirmation',
    'manage:users',
    'manage:staff',
    'access:staff',
    'access:admin',
  ],
};

export function normalizeRoles(input: string[] | undefined | null): AppRole[] {
  // Prefer flexible Okta group → role mapping, then fold synonyms.
  const fromGroups = rolesFromGroups(input ?? []);
  const raw = (input ?? []).map((r) => r.toLowerCase().replace(/^vc-/, ''));
  const roles = new Set<AppRole>(fromGroups);
  for (const r of raw) {
    if (r === 'admin' || r === 'system-admin') roles.add('admin');
    else if (r === 'staff' || r === 'support' || r === 'support-readonly') roles.add('staff');
    else if (r === 'user' || r === 'member' || r === 'everyone') roles.add('user');
  }
  if (roles.size === 0) roles.add('user');
  if (roles.has('admin')) roles.add('staff');
  if (roles.has('staff')) roles.add('user');
  return [...roles];
}

export function can(roles: AppRole[] | undefined | null, action: Action): boolean {
  if (!roles?.length) return false;
  return roles.some((r) => ROLE_ACTIONS[r]?.includes(action));
}

export function requireRole(roles: AppRole[] | undefined | null, action: Action): void {
  if (!can(roles, action)) {
    throw new Error(`Forbidden: ${action}`);
  }
}

export function highestRole(roles: AppRole[] | undefined | null): AppRole {
  if (roles?.includes('admin')) return 'admin';
  if (roles?.includes('staff')) return 'staff';
  return 'user';
}
