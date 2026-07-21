import type { AssuranceLevel, Idp, Locale, Plane, ResolveInput } from './types.js';

export const ANCHOR_ELIGIBLE_IDPS: ReadonlySet<Idp> = new Set([
  'login_gov',
  'id_me',
  'okta',
]);

export const ATTACH_ONLY_IDPS: ReadonlySet<Idp> = new Set([
  'auth0',
  'firebase',
  'line',
]);

export const IDP_PLANE: Record<Idp, Plane> = {
  okta: 'workforce',
  auth0: 'customer',
  login_gov: 'citizen',
  id_me: 'citizen',
  firebase: 'consumer',
  line: 'consumer',
  authentik: 'audit',
};

const IAL_RANK: Record<AssuranceLevel, number> = {
  IAL1: 1,
  IAL2: 2,
  IAL3: 3,
};

export function planeForIdp(idp: Idp): Plane {
  return IDP_PLANE[idp];
}

export function isAnchorEligible(idp: Idp): boolean {
  return ANCHOR_ELIGIBLE_IDPS.has(idp);
}

export function isAttachOnly(idp: Idp): boolean {
  return ATTACH_ONLY_IDPS.has(idp);
}

/** Assurance may increase on refresh; never decrease without re-proof. */
export function mergeAssurance(
  current: AssuranceLevel,
  incoming: AssuranceLevel,
): AssuranceLevel {
  return IAL_RANK[incoming] > IAL_RANK[current] ? incoming : current;
}

export function meetsFloor(
  level: AssuranceLevel,
  floor: AssuranceLevel,
): boolean {
  return IAL_RANK[level] >= IAL_RANK[floor];
}

export function defaultDisplayName(input: ResolveInput): string | null {
  if (input.display_name?.trim()) return input.display_name.trim();
  const parts = [input.given_name, input.family_name].filter(Boolean);
  return parts.length ? parts.join(' ') : null;
}

export function defaultLocale(hint?: Locale | null): Locale {
  return hint === 'ja' ? 'ja' : 'en';
}

/**
 * Map raw OIDC claims from Login.gov / ID.me / others into ResolveInput fields.
 * BFF must verify the JWT first; this only maps claim shapes.
 */
export function mapOidcClaimsToResolveInput(
  idp: Idp,
  claims: Record<string, unknown>,
): Omit<
  ResolveInput,
  'allow_standalone_consumer' | 'attach_to_person_id'
> {
  const sub = String(claims.sub ?? '');
  const emailVerified =
    claims.email_verified === true || claims.email_verified === 'true';
  const email = typeof claims.email === 'string' ? claims.email : null;

  return {
    idp,
    external_sub: sub,
    assurance_level: inferAssurance(idp, claims),
    aal: inferAal(claims),
    verified_email: emailVerified ? email : null,
    given_name: str(claims.given_name),
    family_name: str(claims.family_name),
    display_name: str(claims.name) ?? str(claims.preferred_username),
    locale_hint: localeFromClaims(claims),
  };
}

function str(v: unknown): string | null {
  return typeof v === 'string' && v.trim() ? v.trim() : null;
}

function inferAssurance(
  idp: Idp,
  claims: Record<string, unknown>,
): AssuranceLevel {
  const ial = claims.ial ?? claims.identity_assurance_level;
  if (ial === 2 || ial === '2' || ial === 'IAL2') return 'IAL2';
  if (ial === 3 || ial === '3' || ial === 'IAL3') return 'IAL3';

  const acr = String(claims.acr ?? '').toLowerCase();
  if (acr.includes('ial/2') || acr.includes('ial2')) return 'IAL2';
  if (acr.includes('ial/3') || acr.includes('ial3')) return 'IAL3';

  if (idp === 'login_gov' || idp === 'id_me') {
    // Federal IdPs used for citizen plane default to IAL2 when acr absent in sandbox.
    return 'IAL2';
  }
  return 'IAL1';
}

function inferAal(claims: Record<string, unknown>): ResolveInput['aal'] {
  const aal = claims.aal ?? claims.authenticator_assurance_level;
  if (aal === 2 || aal === '2' || aal === 'AAL2') return 'AAL2';
  if (aal === 3 || aal === '3' || aal === 'AAL3') return 'AAL3';
  if (aal === 1 || aal === '1' || aal === 'AAL1') return 'AAL1';
  const amr = claims.amr;
  if (Array.isArray(amr) && amr.some((m) => String(m).includes('mfa'))) {
    return 'AAL2';
  }
  return null;
}

function localeFromClaims(claims: Record<string, unknown>): Locale | null {
  const loc = String(claims.locale ?? claims.lang ?? '').toLowerCase();
  if (loc.startsWith('ja')) return 'ja';
  if (loc.startsWith('en')) return 'en';
  return null;
}
