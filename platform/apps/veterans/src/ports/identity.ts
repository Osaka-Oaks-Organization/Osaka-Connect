/**
 * Pluggable identity broker — applications hold one OIDC client to Okta/Broker.
 * Citizen: Login.gov / ID.me (IAL2). Workforce: Okta today; Keycloak/Azure AD via OIDC later.
 */

export type AuthPlane = 'citizen' | 'workforce';

export type IdentityAssuranceLevel = 'IAL1' | 'IAL2';
export type AuthenticatorAssuranceLevel = 'AAL1' | 'AAL2' | 'AAL3';

export type IdentityClaims = {
  /** Stable subject from IdP — mapped to Profile Service person_id after resolve. */
  subject: string;
  email?: string | null;
  email_verified?: boolean;
  name?: string | null;
  assurance_level: string;
  aal?: string | null;
  groups?: string[];
  plane: AuthPlane;
  idp: string;
};

export type ProviderType = 'okta' | 'login_gov' | 'id_me' | 'authentik';

export type NormalizedIdentity = {
  sub: string;
  email: string;
  provider: ProviderType;
  ial: IdentityAssuranceLevel;
  aal: AuthenticatorAssuranceLevel;
  verifiedAt?: string;
  affiliations: string[];
  rawClaims: Record<string, unknown>;
};

export type IdentityProviderId = 'login-gov' | 'id-me' | 'okta' | 'oidc-generic' | 'dev';

/**
 * Contract for auth adapters. New enterprise IdPs implement this + OIDC callback routes.
 * Authorization (roles → permissions) stays in Postgres / rbac.ts — never in the IdP alone.
 */
export interface IdentityProvider {
  id: IdentityProviderId;
  plane: AuthPlane;
  /** Start interactive login (redirect URL). */
  authorizeUrl(state: string, codeChallenge: string): string;
}

export interface IdentityBroker {
  normalizeClaims(provider: ProviderType, claims: Record<string, unknown>): NormalizedIdentity;
  getDiscoveryEndpoint(provider: ProviderType): string;
}
