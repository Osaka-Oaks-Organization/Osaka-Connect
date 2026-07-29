/**
 * Federal IdP helpers (Login.gov + ID.me) for VeteransConnect / LedgerLens.
 * Apps verify OIDC tokens in their BFF, map claims here, then call Profile Service.
 */

export type FederalIdp = 'login_gov' | 'id_me';

export interface FederalOidcConfig {
  idp: FederalIdp;
  issuer: string;
  clientId: string;
  redirectUri: string;
  /** Authorization endpoint (sandbox or prod). */
  authorizationEndpoint: string;
  tokenEndpoint: string;
  jwksUri: string;
  /** Requested scopes — openid + profile/email at minimum. */
  scopes: string[];
  /** IAL floor for this app (ADR-0003). */
  ialFloor: 'IAL1' | 'IAL2' | 'IAL3';
  aalFloor?: 'AAL1' | 'AAL2' | 'AAL3';
}

/** Login.gov identity sandbox defaults (Track A — your RP, not VA OAuth). */
export const LOGIN_GOV_SANDBOX: Omit<
  FederalOidcConfig,
  'clientId' | 'redirectUri'
> = {
  idp: 'login_gov',
  issuer: 'https://idp.int.identitysandbox.gov',
  authorizationEndpoint: 'https://idp.int.identitysandbox.gov/openid_connect/authorize',
  tokenEndpoint: 'https://idp.int.identitysandbox.gov/api/openid_connect/token',
  jwksUri: 'https://idp.int.identitysandbox.gov/api/openid_connect/certs',
  scopes: ['openid', 'email', 'profile'],
  ialFloor: 'IAL2',
  aalFloor: 'AAL2',
};

/** ID.me — fill issuer/endpoints from your ID.me developer app. */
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
  claims: Record<string, unknown>,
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

function inferIal(claims: Record<string, unknown>): 'IAL1' | 'IAL2' | 'IAL3' {
  const ial = claims.ial ?? claims.identity_assurance_level;
  if (ial === 3 || ial === '3' || ial === 'IAL3') return 'IAL3';
  if (ial === 2 || ial === '2' || ial === 'IAL2') return 'IAL2';
  const acr = String(claims.acr ?? '').toLowerCase();
  if (acr.includes('ial/3') || acr.includes('ial3')) return 'IAL3';
  if (acr.includes('ial/2') || acr.includes('ial2')) return 'IAL2';
  return 'IAL2';
}

function inferAal(claims: Record<string, unknown>): 'AAL1' | 'AAL2' | 'AAL3' | null {
  const aal = claims.aal ?? claims.authenticator_assurance_level;
  if (aal === 3 || aal === '3' || aal === 'AAL3') return 'AAL3';
  if (aal === 2 || aal === '2' || aal === 'AAL2') return 'AAL2';
  if (aal === 1 || aal === '1' || aal === 'AAL1') return 'AAL1';
  return 'AAL2';
}

export function buildAuthorizationUrl(
  config: FederalOidcConfig,
  params: { state: string; nonce: string; codeChallenge?: string },
): string {
  const url = new URL(config.authorizationEndpoint);
  url.searchParams.set('client_id', config.clientId);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('redirect_uri', config.redirectUri);
  url.searchParams.set('scope', config.scopes.join(' '));
  url.searchParams.set('state', params.state);
  url.searchParams.set('nonce', params.nonce);
  url.searchParams.set('acr_values', 'http://idmanagement.gov/ns/assurance/ial/2');
  if (params.codeChallenge) {
    url.searchParams.set('code_challenge', params.codeChallenge);
    url.searchParams.set('code_challenge_method', 'S256');
  }
  return url.toString();
}

export function assertMeetsFloor(
  identity: MappedFederalIdentity,
  config: Pick<FederalOidcConfig, 'ialFloor' | 'aalFloor'>,
): void {
  const ialRank = { IAL1: 1, IAL2: 2, IAL3: 3 } as const;
  if (ialRank[identity.assurance_level] < ialRank[config.ialFloor]) {
    throw new Error(
      `IAL floor not met: got ${identity.assurance_level}, need ${config.ialFloor}`,
    );
  }
  if (config.aalFloor && identity.aal) {
    const aalRank = { AAL1: 1, AAL2: 2, AAL3: 3 } as const;
    if (aalRank[identity.aal] < aalRank[config.aalFloor]) {
      throw new Error(
        `AAL floor not met: got ${identity.aal}, need ${config.aalFloor}`,
      );
    }
  }
}
