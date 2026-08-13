/**
 * Federal IdP helpers (Login.gov + ID.me).
 * ACR/AAL URNs follow Login.gov 2026 developer guide: https://developers.login.gov
 */

export type FederalIdp = 'login_gov' | 'id_me';

export interface FederalOidcConfig {
  idp: FederalIdp;
  issuer: string;
  clientId: string;
  redirectUri: string;
  authorizationEndpoint: string;
  tokenEndpoint: string;
  jwksUri: string;
  scopes: string[];
  /** Login.gov service-level ACR (authorize `acr_values`). */
  acrValues?: string;
  /** Login.gov AAL ACR (appended to `acr_values`). */
  aal?: string;
  ialFloor: 'IAL1' | 'IAL2' | 'IAL3';
  aalFloor?: 'AAL1' | 'AAL2' | 'AAL3';
}

/** Login.gov 2026 service-level ACRs (Integration → Service levels). */
export const LOGIN_GOV_ACR = {
  AUTH_ONLY: 'urn:acr.login.gov:auth-only',
  /** Basic IdV without facial match — does NOT meet NIST IAL2. */
  VERIFIED: 'urn:acr.login.gov:verified',
  /** NIST 800-63-3 IAL2 — facial match required for all users. */
  FACIAL_MATCH_REQUIRED: 'urn:acr.login.gov:verified-facial-match-required',
  /** Facial match preferred for new users. */
  FACIAL_MATCH_PREFERRED: 'urn:acr.login.gov:verified-facial-match-preferred',
  /** Legacy NIST-style URN (still accepted by some older configs). */
  LEGACY_IAL2: 'http://idmanagement.gov/ns/assurance/ial/2',
} as const;

export const LOGIN_GOV_AAL = {
  DEFAULT_MFA: 'urn:gov:gsa:ac:classes:sp:PasswordProtectedTransport:duo',
  AAL2: 'http://idmanagement.gov/ns/assurance/aal/2',
  PHISHING_RESISTANT: 'http://idmanagement.gov/ns/assurance/aal/2?phishing_resistant=true',
  HSPD12: 'http://idmanagement.gov/ns/assurance/aal/2?hspd12=true',
} as const;

export const LOGIN_GOV_SANDBOX: Omit<FederalOidcConfig, 'clientId' | 'redirectUri'> = {
  idp: 'login_gov',
  issuer: 'https://idp.int.identitysandbox.gov',
  authorizationEndpoint: 'https://idp.int.identitysandbox.gov/openid_connect/authorize',
  tokenEndpoint: 'https://idp.int.identitysandbox.gov/api/openid_connect/token',
  jwksUri: 'https://idp.int.identitysandbox.gov/api/openid_connect/certs',
  // Attribute scopes only — ACR/AAL via acr_values (Login.gov OIDC guide).
  // Override via LOGIN_GOV_* env for auth-only Partner Portal configs.
  scopes: ['openid', 'email', 'profile:name', 'profile:verified_at'],
  acrValues: LOGIN_GOV_ACR.FACIAL_MATCH_REQUIRED,
  aal: LOGIN_GOV_AAL.AAL2,
  ialFloor: 'IAL2',
  aalFloor: 'AAL2',
};

export const LOGIN_GOV_PRODUCTION: Omit<FederalOidcConfig, 'clientId' | 'redirectUri'> = {
  ...LOGIN_GOV_SANDBOX,
  issuer: 'https://secure.login.gov',
  authorizationEndpoint: 'https://secure.login.gov/openid_connect/authorize',
  tokenEndpoint: 'https://secure.login.gov/api/openid_connect/token',
  jwksUri: 'https://secure.login.gov/api/openid_connect/certs',
};

export const ID_ME_PLACEHOLDER: Omit<
  FederalOidcConfig,
  'clientId' | 'redirectUri' | 'issuer' | 'authorizationEndpoint' | 'tokenEndpoint' | 'jwksUri'
> = {
  idp: 'id_me',
  scopes: ['openid', 'http://idmanagement.gov/ns/assurance/ial/2/aal/2'],
  ialFloor: 'IAL2',
  aalFloor: 'AAL2',
};

export interface MappedFederalIdentity {
  idp: FederalIdp;
  external_sub: string;
  assurance_level: 'IAL1' | 'IAL2' | 'IAL3';
  aal: 'AAL1' | 'AAL2' | 'AAL3' | null;
  verified_email: string | null;
  given_name: string | null;
  family_name: string | null;
  display_name: string | null;
}

export function mapFederalClaims(
  idp: FederalIdp,
  claims: Record<string, unknown>
): MappedFederalIdentity {
  const emailVerified = Boolean(claims.email_verified);
  const email = typeof claims.email === 'string' ? claims.email : null;
  const given = typeof claims.given_name === 'string' ? claims.given_name : null;
  const family = typeof claims.family_name === 'string' ? claims.family_name : null;
  const name = typeof claims.name === 'string' ? claims.name : null;

  return {
    idp,
    external_sub: String(claims.sub ?? ''),
    assurance_level: inferIal(claims),
    aal: inferAal(claims),
    verified_email: emailVerified ? email : null,
    given_name: given,
    family_name: family,
    display_name: name ?? ([given, family].filter(Boolean).join(' ') || null),
  };
}

/** Map Login.gov ACR / legacy NIST URNs → IAL for assertMeetsFloor. */
export function inferIal(claims: Record<string, unknown>): 'IAL1' | 'IAL2' | 'IAL3' {
  const ial = claims.ial ?? claims.identity_assurance_level;
  if (ial === 3 || ial === '3' || ial === 'IAL3') return 'IAL3';
  if (ial === 2 || ial === '2' || ial === 'IAL2') return 'IAL2';

  const acr = String(claims.acr ?? claims.acr_values ?? '').toLowerCase();

  if (acr.includes('verified-facial-match-required')) return 'IAL2';
  if (acr.includes('verified-facial-match-preferred')) return 'IAL2';
  // Basic IdV without facial match — NOT NIST IAL2
  if (acr.includes('urn:acr.login.gov:verified') && !acr.includes('facial')) return 'IAL1';
  if (acr.includes('auth-only')) return 'IAL1';

  if (acr.includes('ial/3') || acr.includes('ial3')) return 'IAL3';
  if (acr.includes('ial/2') || acr.includes('ial2')) return 'IAL2';

  return 'IAL1';
}

export function inferAal(claims: Record<string, unknown>): 'AAL1' | 'AAL2' | 'AAL3' | null {
  const aal = claims.aal ?? claims.authenticator_assurance_level;
  if (aal === 3 || aal === '3' || aal === 'AAL3') return 'AAL3';
  if (aal === 2 || aal === '2' || aal === 'AAL2') return 'AAL2';
  if (aal === 1 || aal === '1' || aal === 'AAL1') return 'AAL1';

  const aalStr = String(aal ?? '').toLowerCase();
  if (aalStr.includes('aal/3')) return 'AAL3';
  if (
    aalStr.includes('aal/2') ||
    aalStr.includes('passwordprotectedtransport') ||
    aalStr.includes('phishing_resistant') ||
    aalStr.includes('hspd12')
  ) {
    return 'AAL2';
  }
  return 'AAL2';
}

export function buildAuthorizationUrl(
  config: FederalOidcConfig,
  params: { state: string; nonce: string; codeChallenge?: string }
): string {
  const url = new URL(config.authorizationEndpoint);
  url.searchParams.set('client_id', config.clientId);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('redirect_uri', config.redirectUri);
  url.searchParams.set('scope', config.scopes.join(' '));
  url.searchParams.set('state', params.state);
  url.searchParams.set('nonce', params.nonce);
  // Login.gov requires select_account for OIDC
  if (config.idp === 'login_gov') {
    url.searchParams.set('prompt', 'select_account');
  }

  const acrParts: string[] = [];
  if (config.acrValues) {
    acrParts.push(config.acrValues);
    if (config.aal) acrParts.push(config.aal);
  } else if (config.idp === 'login_gov') {
    acrParts.push(LOGIN_GOV_ACR.FACIAL_MATCH_REQUIRED);
    if (config.aal) acrParts.push(config.aal);
  }
  // ID.me: assurance is typically in scope, not Login.gov ACR URNs
  if (acrParts.length > 0) {
    url.searchParams.set('acr_values', acrParts.join(' '));
  }
  if (params.codeChallenge) {
    url.searchParams.set('code_challenge', params.codeChallenge);
    url.searchParams.set('code_challenge_method', 'S256');
  }
  return url.toString();
}

export function assertMeetsFloor(
  identity: MappedFederalIdentity,
  config: Pick<FederalOidcConfig, 'ialFloor' | 'aalFloor'>
): void {
  const ialRank = { IAL1: 1, IAL2: 2, IAL3: 3 } as const;
  if (ialRank[identity.assurance_level] < ialRank[config.ialFloor]) {
    throw new Error(`IAL floor not met: got ${identity.assurance_level}, need ${config.ialFloor}`);
  }
  if (config.aalFloor && identity.aal) {
    const aalRank = { AAL1: 1, AAL2: 2, AAL3: 3 } as const;
    if (aalRank[identity.aal] < aalRank[config.aalFloor]) {
      throw new Error(`AAL floor not met: got ${identity.aal}, need ${config.aalFloor}`);
    }
  }
}
