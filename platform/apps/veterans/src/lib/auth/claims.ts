/**
 * Turns IdP claims into an internal SessionUser. This is the ONLY place where
 * an external identity becomes an internal role — keep it that way so an audit
 * only has to read one file.
 */
import type { Role, Plane } from '@/routes/registry';
import type { SessionUser } from './session';

/** Where each plane starts its login handshake. */
export const LOGIN_START: Record<Plane, string> = {
  public: '/',
  veteran: '/api/auth/login-gov',
  staff: '/api/auth/okta',
};

/**
 * Okta group -> internal roles. Group names must match the Okta groups claim
 * exactly. Grant 'staff' alongside 'admin' so admins keep console access.
 */
export const OKTA_GROUP_ROLES: Record<string, Role[]> = {
  'VC-Admins': ['admin', 'staff'],
  'VC-Staff': ['staff'],
};

export function rolesFromOktaGroups(groups: unknown): Role[] {
  const list = Array.isArray(groups)
    ? groups.filter((g): g is string => typeof g === 'string')
    : [];
  const roles = new Set<Role>();
  for (const group of list) {
    for (const role of OKTA_GROUP_ROLES[group] ?? []) roles.add(role);
  }
  return [...roles];
}

interface OktaClaims {
  sub: string;
  email?: string;
  preferred_username?: string;
  name?: string;
  groups?: string[];
}

export function sessionFromOkta(claims: OktaClaims): SessionUser {
  const roles = rolesFromOktaGroups(claims.groups);
  if (roles.length === 0) {
    // Authenticated but not entitled. Let the caller send them to /unauthorized
    // rather than silently minting an empty session.
    throw new NoEntitlementError(claims.email ?? claims.sub);
  }
  return {
    sub: `okta:${claims.sub}`,
    email: claims.email ?? claims.preferred_username ?? '',
    name: claims.name,
    roles,
    idp: 'okta',
    claims: { groups: claims.groups ?? [] },
  };
}

interface LoginGovClaims {
  sub: string;
  email: string;
  given_name?: string;
  family_name?: string;
  acr?: string;
  ial?: string;
}

export function sessionFromLoginGov(claims: LoginGovClaims): SessionUser {
  const name = [claims.given_name, claims.family_name].filter(Boolean).join(' ');
  return {
    sub: `logingov:${claims.sub}`,
    email: claims.email,
    name: name || undefined,
    roles: ['veteran'],
    idp: 'login.gov',
    claims: { acr: claims.acr, ial: claims.ial },
  };
}

export function sessionFromIdMe(claims: {
  sub: string;
  email: string;
  fname?: string;
  lname?: string;
}): SessionUser {
  const name = [claims.fname, claims.lname].filter(Boolean).join(' ');
  return {
    sub: `idme:${claims.sub}`,
    email: claims.email,
    name: name || undefined,
    roles: ['veteran'],
    idp: 'id.me',
  };
}

export class NoEntitlementError extends Error {
  constructor(subject: string) {
    super(`No application roles mapped for ${subject}`);
    this.name = 'NoEntitlementError';
  }
}
