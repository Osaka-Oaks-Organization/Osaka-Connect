export type OktaConfig = {
  issuer: string;
  clientId: string;
  clientSecret: string;
  scopes: string[];
};

export type MappedOktaIdentity = {
  external_sub: string;
  verified_email: string | null;
  given_name: string | null;
  family_name: string | null;
  display_name: string | null;
  groups: string[];
  assurance_level: 'IAL1' | 'IAL2' | 'IAL3';
  aal: 'AAL1' | 'AAL2' | 'AAL3' | null;
};

function str(v: unknown): string | null {
  return typeof v === 'string' && v.length ? v : null;
}

function groupsFromClaims(claims: Record<string, unknown>): string[] {
  const raw = claims.groups ?? claims['custom:groups'];
  if (Array.isArray(raw)) {
    return raw.filter((g): g is string => typeof g === 'string');
  }
  if (typeof raw === 'string' && raw.trim()) {
    return raw.split(/[,\s]+/).filter(Boolean);
  }
  return [];
}

function usedMfa(claims: Record<string, unknown>): boolean {
  const amr = claims.amr;
  if (Array.isArray(amr)) {
    return amr.some(
      (v) =>
        typeof v === 'string' &&
        /mfa|otp|okta_verify|sms|hwk|pwd/i.test(v) &&
        v !== 'pwd',
    );
  }
  return Boolean(claims.auth_time && claims.amr);
}

export function oktaConfigFromEnv(
  env: Record<string, string | undefined> = process.env,
): OktaConfig {
  const issuerExplicit = (env.OKTA_ISSUER ?? env.AUTH_OKTA_ISSUER ?? '').replace(/\/$/, '');
  const org = (env.OKTA_ORG_URL ?? '').replace(/\/$/, '');
  const issuer = issuerExplicit.includes('/oauth2')
    ? issuerExplicit
    : org.includes('/oauth2')
      ? org
      : org
        ? `${org}/oauth2/default`
        : '';
  const clientId = env.AUTH_OKTA_ID ?? env.OKTA_CLIENT_ID ?? '';
  const clientSecret = env.AUTH_OKTA_SECRET ?? env.OKTA_CLIENT_SECRET ?? '';
  const scopeStr = env.OKTA_SCOPES ?? env.AUTH_OKTA_SCOPE ?? 'openid profile email groups';
  return {
    issuer,
    clientId,
    clientSecret,
    scopes: scopeStr.split(/[,\s]+/).filter(Boolean),
  };
}

export function mapOktaClaims(claims: Record<string, unknown>): MappedOktaIdentity {
  const given = str(claims.given_name);
  const family = str(claims.family_name);
  const name = str(claims.name);
  const email = str(claims.email);
  const emailVerified = claims.email_verified === true || claims.email_verified === 'true';
  return {
    external_sub: String(claims.sub ?? ''),
    verified_email: emailVerified || email ? email : null,
    given_name: given,
    family_name: family,
    display_name: name ?? ([given, family].filter(Boolean).join(' ') || null),
    groups: groupsFromClaims(claims),
    assurance_level: 'IAL1',
    aal: usedMfa(claims) ? 'AAL2' : 'AAL1',
  };
}

export function systemRolesFromGroups(groups: string[]): string[] {
  const roles = new Set<string>();
  for (const g of groups) {
    const key = g.trim().toLowerCase();
    if (key === 'sys-admin' || key === 'admin') roles.add('system-admin');
    if (key === 'support' || key === 'readonly') roles.add('support-readonly');
  }
  return [...roles];
}
