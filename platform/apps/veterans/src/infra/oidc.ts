import {
  LOGIN_GOV_SANDBOX,
  LOGIN_GOV_ACR,
  LOGIN_GOV_AAL,
  ID_ME_PLACEHOLDER,
  type FederalIdp,
  type FederalOidcConfig,
} from '@/lib/auth-federal';
import { createHash, randomBytes } from 'crypto';
import { readFileSync } from 'fs';
import { isAbsolute, join } from 'path';
import { SignJWT, createRemoteJWKSet, jwtVerify } from 'jose';

function env(...keys: string[]): string | undefined {
  for (const k of keys) {
    const v = process.env[k];
    if (v && v.trim()) return v.trim();
  }
  return undefined;
}

/** Map short aliases → official Login.gov ACR URNs. */
function resolveLoginGovAcr(raw?: string): string {
  const v = (raw ?? '').trim();
  if (!v) return LOGIN_GOV_ACR.FACIAL_MATCH_REQUIRED;
  const aliases: Record<string, string> = {
    'auth-only': LOGIN_GOV_ACR.AUTH_ONLY,
    verified: LOGIN_GOV_ACR.VERIFIED,
    'facial-match-required': LOGIN_GOV_ACR.FACIAL_MATCH_REQUIRED,
    'facial-match-preferred': LOGIN_GOV_ACR.FACIAL_MATCH_PREFERRED,
    ial2: LOGIN_GOV_ACR.FACIAL_MATCH_REQUIRED,
    legacy: LOGIN_GOV_ACR.LEGACY_IAL2,
  };
  return aliases[v.toLowerCase()] ?? v;
}

function resolveLoginGovAal(raw?: string): string {
  const v = (raw ?? '').trim();
  if (!v) return LOGIN_GOV_AAL.AAL2;
  const aliases: Record<string, string> = {
    default: LOGIN_GOV_AAL.DEFAULT_MFA,
    aal2: LOGIN_GOV_AAL.AAL2,
    phishing_resistant: LOGIN_GOV_AAL.PHISHING_RESISTANT,
    hspd12: LOGIN_GOV_AAL.HSPD12,
  };
  return aliases[v.toLowerCase()] ?? v;
}

export function pkcePair(): { verifier: string; challenge: string } {
  const verifier = randomBytes(32).toString('base64url');
  const challenge = createHash('sha256').update(verifier).digest('base64url');
  return { verifier, challenge };
}

export function randomState(): string {
  return randomBytes(24).toString('base64url');
}

export function getLoginGovConfig(): FederalOidcConfig {
  const clientId = env('LOGIN_GOV_CLIENT_ID', 'LOGINGOV_CLIENT_ID');
  if (!clientId) {
    throw new Error('LOGIN_GOV_CLIENT_ID (or LOGINGOV_CLIENT_ID) is unset');
  }
  const scopesRaw = env('LOGIN_GOV_SCOPES');
  const acrValues = resolveLoginGovAcr(env('LOGIN_GOV_ACR', 'LOGIN_GOV_ACR_VALUES'));
  const aal = resolveLoginGovAal(env('LOGIN_GOV_AAL', 'LOGIN_GOV_AAL_VALUES'));
  // Auth-only / basic verified sandbox configs must not enforce IAL2 floor
  const needsIal2 = /facial-match|ial\/2|legacy/i.test(acrValues);
  const scopes = scopesRaw
    ? scopesRaw.split(/[\s,]+/).filter(Boolean)
    : needsIal2
      ? LOGIN_GOV_SANDBOX.scopes
      : ['openid', 'email'];

  const redirect =
    env('LOGIN_GOV_REDIRECT_URI', 'LOGINGOV_REDIRECT_URI') ??
    `${env('NEXT_PUBLIC_APP_URL') ?? 'http://localhost:3003'}/api/auth/callback`;

  return {
    ...LOGIN_GOV_SANDBOX,
    clientId,
    redirectUri: redirect,
    issuer: env('LOGIN_GOV_ISSUER', 'LOGINGOV_ISSUER') ?? LOGIN_GOV_SANDBOX.issuer,
    authorizationEndpoint:
      env('LOGIN_GOV_AUTHORIZATION_URL') ?? LOGIN_GOV_SANDBOX.authorizationEndpoint,
    tokenEndpoint: env('LOGIN_GOV_TOKEN_URL') ?? LOGIN_GOV_SANDBOX.tokenEndpoint,
    jwksUri: env('LOGIN_GOV_JWKS_URI') ?? LOGIN_GOV_SANDBOX.jwksUri,
    scopes,
    acrValues,
    aal,
    ialFloor: needsIal2 ? 'IAL2' : 'IAL1',
    aalFloor: needsIal2 ? 'AAL2' : 'AAL1',
  };
}

export function getIdMeConfig(): FederalOidcConfig {
  const clientId = env('ID_ME_CLIENT_ID', 'IDME_CLIENT_ID');
  if (!clientId) {
    throw new Error('ID_ME_CLIENT_ID (or IDME_CLIENT_ID) is unset');
  }
  const issuer = env('ID_ME_ISSUER', 'IDME_ISSUER') ?? 'https://api.idmelabs.com/oidc';
  const redirect =
    env('ID_ME_REDIRECT_URI', 'IDME_REDIRECT_URI') ??
    `${env('NEXT_PUBLIC_APP_URL') ?? 'http://localhost:3003'}/api/auth/callback`;

  return {
    ...ID_ME_PLACEHOLDER,
    clientId,
    redirectUri: redirect,
    issuer,
    authorizationEndpoint: env('ID_ME_AUTHORIZATION_URL') ?? `${issuer}/authorize`,
    tokenEndpoint: env('ID_ME_TOKEN_URL') ?? `${issuer}/token`,
    jwksUri: env('ID_ME_JWKS_URI') ?? `${issuer}/certs`,
  };
}

export function getFederalConfig(idp: FederalIdp): FederalOidcConfig {
  return idp === 'login_gov' ? getLoginGovConfig() : getIdMeConfig();
}

async function clientAssertion(config: FederalOidcConfig, privateKeyPem: string): Promise<string> {
  const { importPKCS8 } = await import('jose');
  // .env often stores PEM with literal \n sequences
  const pem = privateKeyPem.includes('-----BEGIN')
    ? privateKeyPem.replace(/\\n/g, '\n')
    : privateKeyPem;
  const key = await importPKCS8(pem, 'RS256');
  return new SignJWT({
    iss: config.clientId,
    sub: config.clientId,
    aud: config.tokenEndpoint,
  })
    .setProtectedHeader({ alg: 'RS256', typ: 'JWT' })
    .setIssuedAt()
    .setExpirationTime('5m')
    .setJti(randomBytes(16).toString('hex'))
    .sign(key);
}

export async function exchangeAuthorizationCode(input: {
  idp: FederalIdp;
  code: string;
  codeVerifier: string;
}): Promise<{ idToken: string; accessToken?: string; claims: Record<string, unknown> }> {
  const config = getFederalConfig(input.idp);
  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    code: input.code,
    redirect_uri: config.redirectUri,
    client_id: config.clientId,
    code_verifier: input.codeVerifier,
  });

  const privateKey =
    env('LOGIN_GOV_PRIVATE_KEY', 'LOGINGOV_PRIVATE_KEY') ??
    (() => {
      const keyPath = env('LOGIN_GOV_PRIVATE_KEY_PATH', 'LOGINGOV_PRIVATE_KEY_PATH');
      if (!keyPath) return undefined;
      try {
        const resolved = isAbsolute(keyPath) ? keyPath : join(process.cwd(), keyPath);
        return readFileSync(resolved, 'utf8');
      } catch {
        return undefined;
      }
    })();
  const clientSecret = env(
    input.idp === 'login_gov' ? 'LOGIN_GOV_CLIENT_SECRET' : 'ID_ME_CLIENT_SECRET',
    input.idp === 'login_gov' ? 'LOGINGOV_CLIENT_SECRET' : 'IDME_CLIENT_SECRET'
  );

  if (input.idp === 'login_gov' && privateKey) {
    const assertion = await clientAssertion(config, privateKey);
    body.set('client_assertion_type', 'urn:ietf:params:oauth:client-assertion-type:jwt-bearer');
    body.set('client_assertion', assertion);
  } else if (clientSecret) {
    body.set('client_secret', clientSecret);
  }

  const tokenRes = await fetch(config.tokenEndpoint, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body,
  });
  const tokenJson = (await tokenRes.json().catch(() => ({}))) as {
    id_token?: string;
    access_token?: string;
    error?: string;
    error_description?: string;
  };
  if (!tokenRes.ok || !tokenJson.id_token) {
    throw new Error(
      tokenJson.error_description ?? tokenJson.error ?? `Token exchange failed (${tokenRes.status})`
    );
  }

  const JWKS = createRemoteJWKSet(new URL(config.jwksUri));
  const issuerBase = config.issuer.replace(/\/$/, '');
  const issuerCandidates = Array.from(
    new Set([
      config.issuer,
      issuerBase,
      `${issuerBase}/`,
      'https://idp.int.identitysandbox.gov/',
      'https://idp.int.identitysandbox.gov',
      'https://secure.login.gov/',
      'https://secure.login.gov',
      'https://api.idmelabs.com/oidc/',
      'https://api.idmelabs.com/oidc',
    ])
  );
  const { payload } = await jwtVerify(tokenJson.id_token, JWKS, {
    issuer: issuerCandidates,
    audience: config.clientId,
  });

  return {
    idToken: tokenJson.id_token,
    accessToken: tokenJson.access_token,
    claims: payload as Record<string, unknown>,
  };
}
