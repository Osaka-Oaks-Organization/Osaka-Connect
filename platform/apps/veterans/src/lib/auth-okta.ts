/**
 * Okta workforce plane helpers (vendored for standalone GitLab).
 * ADR-0003: system roles from Okta groups — separate from citizen Login.gov/ID.me.
 */

export interface OktaOidcConfig {
  orgUrl: string;
  issuer: string;
  /** Host used for /v1/authorize (custom domain). Defaults to issuer. */
  authorizeBase?: string;
  clientId: string;
  clientSecret?: string;
  redirectUri: string;
  scopes: string[];
}

export type AppRole = 'user' | 'staff' | 'admin';

export function oktaConfigFromEnv(env: NodeJS.ProcessEnv = process.env): OktaOidcConfig {
  const raw =
    first(env, 'OKTA_ORG_URL') ??
    first(env, 'OKTA_DOMAIN') ??
    first(env, 'OKTA_OAUTH2_ISSUER')?.replace(/\/oauth2\/.*$/, '') ??
    '';
  const orgUrlClean = (raw.startsWith('http') ? raw : raw ? `https://${raw}` : '').replace(
    /\/$/,
    ''
  );
  if (!orgUrlClean) throw new Error('Missing env OKTA_ORG_URL (or OKTA_DOMAIN)');

  const issuer = (
    first(env, 'OKTA_ISSUER', 'OKTA_OAUTH2_ISSUER') ?? `${orgUrlClean}/oauth2/default`
  ).replace(/\/$/, '');

  const authorizeBase = (
    first(env, 'OKTA_AUTHORIZE_BASE') ?? `${orgUrlClean}/oauth2/default`
  ).replace(/\/$/, '');

  const clientId = first(env, 'OKTA_CLIENT_ID', 'OKTA_OAUTH2_CLIENT_ID');
  if (!clientId) throw new Error('Missing env OKTA_CLIENT_ID (or OKTA_OAUTH2_CLIENT_ID)');
  return {
    orgUrl: orgUrlClean,
    issuer,
    authorizeBase,
    clientId,
    clientSecret: first(env, 'OKTA_CLIENT_SECRET', 'OKTA_OAUTH2_CLIENT_SECRET'),
    redirectUri:
      first(env, 'OKTA_REDIRECT_URI', 'OKTA_OAUTH2_REDIRECT_URI') ??
      `${env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3003'}/api/auth/okta/callback`,
    scopes: (env.OKTA_SCOPES ?? 'openid profile email groups').split(/[\s,]+/).filter(Boolean),
  };
}

function first(env: NodeJS.ProcessEnv, ...keys: string[]): string | undefined {
  for (const k of keys) {
    const v = env[k];
    if (v && v.trim()) return v.trim();
  }
  return undefined;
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
  groups: string[];
  roles: AppRole[];
}

export function mapOktaClaims(claims: Record<string, unknown>): MappedOktaIdentity {
  const email = typeof claims.email === 'string' ? claims.email : null;
  const emailVerified = claims.email_verified === true || claims.email_verified === 'true';
  const given = str(claims.given_name);
  const family = str(claims.family_name);
  const name = str(claims.name);
  const groups = Array.isArray(claims.groups) ? claims.groups.map(String) : [];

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
    roles: rolesFromGroups(groups),
  };
}

export function buildOktaAuthorizeUrl(
  config: OktaOidcConfig,
  params: { state: string; nonce: string; codeChallenge?: string }
): string {
  const base = (config.authorizeBase ?? config.issuer).replace(/\/$/, '');
  const url = new URL(`${base}/v1/authorize`);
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

/** Okta groups → app roles (user / staff / admin). */
export function rolesFromGroups(groups: string[]): AppRole[] {
  const roles = new Set<AppRole>(['user']);
  for (const g of groups) {
    const lower = g.toLowerCase();
    if (
      lower.includes('sys-admin') ||
      lower.includes('vc-admin') ||
      lower === 'admin' ||
      lower.endsWith('-admin')
    ) {
      roles.add('admin');
      roles.add('staff');
    } else if (lower.includes('staff') || lower.includes('support') || lower.includes('vc-staff')) {
      roles.add('staff');
    }
  }
  return [...roles];
}

function str(v: unknown): string | null {
  return typeof v === 'string' && v.trim() ? v.trim() : null;
}

function inferAal(claims: Record<string, unknown>): 'AAL1' | 'AAL2' | 'AAL3' | null {
  const amr = claims.amr;
  if (Array.isArray(amr) && amr.some((m) => /mfa|otp/i.test(String(m)))) {
    return 'AAL2';
  }
  return 'AAL1';
}
