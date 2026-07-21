/**
 * Okta workforce plane — system roles / vc-staff / admin surfaces.
 * After OIDC login, map claims → Profile Service /v1/resolve (idp: okta, plane: workforce).
 */

export interface OktaOidcConfig {
  orgUrl: string;
  issuer: string;
  clientId: string;
  clientSecret?: string;
  redirectUri: string;
  scopes: string[];
}

/** Defaults for Okta Developer free org (fill clientId from `okta apps create`). */
export function oktaConfigFromEnv(
  env: NodeJS.ProcessEnv = process.env,
): OktaOidcConfig {
  const orgUrl = required(env, 'OKTA_ORG_URL'); // https://dev-xxxxx.okta.com
  const issuer =
    env.OKTA_ISSUER ?? `${orgUrl.replace(/\/$/, '')}/oauth2/default`;
  return {
    orgUrl,
    issuer,
    clientId: required(env, 'OKTA_CLIENT_ID'),
    clientSecret: env.OKTA_CLIENT_SECRET,
    redirectUri: required(env, 'OKTA_REDIRECT_URI'),
    scopes: (env.OKTA_SCOPES ?? 'openid profile email groups').split(/\s+/),
  };
}

export interface MappedOktaIdentity {
  idp: 'okta';
  external_sub: string;
  assurance_level: 'IAL1';
  aal: 'AAL1' | 'AAL2' | 'AAL3' | null;
  verified_email: string | null;
  given_name: string | null;
  family_name: string | null;
  display_name: string | null;
  /** Okta groups → system roles (ADR-0003). */
  groups: string[];
}

export function mapOktaClaims(
  claims: Record<string, unknown>,
): MappedOktaIdentity {
  const email = typeof claims.email === 'string' ? claims.email : null;
  const emailVerified =
    claims.email_verified === true || claims.email_verified === 'true';
  const given = str(claims.given_name);
  const family = str(claims.family_name);
  const name = str(claims.name);
  const groups = Array.isArray(claims.groups)
    ? claims.groups.map(String)
    : [];

  return {
    idp: 'okta',
    external_sub: String(claims.sub ?? ''),
    assurance_level: 'IAL1',
    aal: inferAal(claims),
    verified_email: emailVerified ? email : email,
    given_name: given,
    family_name: family,
    display_name: name ?? ([given, family].filter(Boolean).join(' ') || null),
    groups,
  };
}

export function buildOktaAuthorizeUrl(
  config: OktaOidcConfig,
  params: { state: string; nonce: string; codeChallenge?: string },
): string {
  const url = new URL(`${config.issuer.replace(/\/$/, '')}/v1/authorize`);
  url.searchParams.set('client_id', config.clientId);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('scope', config.scopes.join(' '));
  url.searchParams.set('redirect_uri', config.redirectUri);
  url.searchParams.set('state', params.state);
  url.searchParams.set('nonce', params.nonce);
  if (params.codeChallenge) {
    url.searchParams.set('code_challenge', params.codeChallenge);
    url.searchParams.set('code_challenge_method', 'S256');
  }
  return url.toString();
}

/** Map Okta group names to Profile Service app_grant roles for vc_staff. */
export function systemRolesFromGroups(groups: string[]): string[] {
  const roles: string[] = [];
  for (const g of groups) {
    const lower = g.toLowerCase();
    if (lower.includes('sys-admin') || lower === 'admin') {
      roles.push('system-admin');
    } else if (lower.includes('support') || lower.includes('readonly')) {
      roles.push('support-readonly');
    }
  }
  return [...new Set(roles)];
}

function required(env: NodeJS.ProcessEnv, key: string): string {
  const v = env[key];
  if (!v) throw new Error(`Missing env ${key}`);
  return v;
}

function str(v: unknown): string | null {
  return typeof v === 'string' && v.trim() ? v.trim() : null;
}

function inferAal(
  claims: Record<string, unknown>,
): 'AAL1' | 'AAL2' | 'AAL3' | null {
  const amr = claims.amr;
  if (Array.isArray(amr) && amr.some((m) => /mfa|otp|pwd/i.test(String(m)))) {
    if (amr.some((m) => /mfa|otp/i.test(String(m)))) return 'AAL2';
  }
  return 'AAL1';
}
