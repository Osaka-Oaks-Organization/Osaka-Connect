/**
 * Login.gov Authentication Library
 * Implements OpenID Connect with private_key_jwt client authentication
 */

import { randomBytes, randomUUID } from 'crypto';
import { SignJWT, importPKCS8, jwtVerify, createRemoteJWKSet } from 'jose';
import fs from 'fs';

// ============================================
// Configuration
// ============================================

export const LOGIN_GOV_CONFIG = {
  environment: process.env.LOGIN_GOV_ENVIRONMENT || 'sandbox',
  issuer: process.env.LOGIN_GOV_ISSUER || '',
  clientId: process.env.LOGIN_GOV_CLIENT_ID || '',
  
  // Endpoints
  authorizationEndpoint:
    process.env.LOGIN_GOV_AUTHORIZATION_ENDPOINT ||
    'https://idp.int.identitysandbox.gov/openid_connect/authorize',
  tokenEndpoint:
    process.env.LOGIN_GOV_TOKEN_ENDPOINT ||
    'https://idp.int.identitysandbox.gov/api/openid_connect/token',
  userinfoEndpoint:
    process.env.LOGIN_GOV_USERINFO_ENDPOINT ||
    'https://idp.int.identitysandbox.gov/api/openid_connect/userinfo',
  jwksUri:
    process.env.LOGIN_GOV_JWKS_URI ||
    'https://idp.int.identitysandbox.gov/api/openid_connect/certs',
  
  // Redirect URI
  redirectUri:
    process.env.LOGIN_GOV_REDIRECT_URI ||
    'http://localhost:3003/api/auth/login-gov/callback',
  
  // ACR/AAL
  acrValues:
    process.env.LOGIN_GOV_ACR_VALUES ||
    'http://idmanagement.gov/ns/assurance/ial/1',
  aalValues: process.env.LOGIN_GOV_AAL || 'http://idmanagement.gov/ns/assurance/aal/2',
  
  // Scope
  scope: process.env.LOGIN_GOV_SCOPE || 'openid email profile',
  
  // Private key
  privateKeyPath: process.env.LOGIN_GOV_PRIVATE_KEY_PATH || './private.pem',
  privateKeyBase64: process.env.LOGIN_GOV_PRIVATE_KEY_BASE64,
};

// ============================================
// Helper Functions
// ============================================

/**
 * Load private key from file or base64 env var
 */
export async function getPrivateKey(): Promise<CryptoKey> {
  let privateKeyPEM: string;

  if (LOGIN_GOV_CONFIG.privateKeyBase64) {
    // Decode from base64 (Vercel deployment)
    privateKeyPEM = Buffer.from(
      LOGIN_GOV_CONFIG.privateKeyBase64,
      'base64'
    ).toString('utf8');
  } else {
    // Read from file (local development)
    privateKeyPEM = fs.readFileSync(LOGIN_GOV_CONFIG.privateKeyPath, 'utf8');
  }

  return await importPKCS8(privateKeyPEM, 'RS256');
}

/**
 * Create client assertion JWT for token endpoint
 */
export async function createClientAssertion(): Promise<string> {
  const privateKey = await getPrivateKey();
  
  const jwt = await new SignJWT({
    iss: LOGIN_GOV_CONFIG.clientId,
    sub: LOGIN_GOV_CONFIG.clientId,
    aud: LOGIN_GOV_CONFIG.tokenEndpoint,
    jti: randomUUID(),
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 300, // 5 minutes
  })
    .setProtectedHeader({
      alg: 'RS256',
      typ: 'JWT',
    })
    .sign(privateKey);

  return jwt;
}

/**
 * Generate authorization URL
 */
export function getAuthorizationUrl(state: string, nonce: string): string {
  const params = new URLSearchParams({
    client_id: LOGIN_GOV_CONFIG.clientId,
    response_type: 'code',
    acr_values: LOGIN_GOV_CONFIG.acrValues,
    scope: LOGIN_GOV_CONFIG.scope,
    redirect_uri: LOGIN_GOV_CONFIG.redirectUri,
    state: state,
    nonce: nonce,
    prompt: 'select_account',
  });

  return `${LOGIN_GOV_CONFIG.authorizationEndpoint}?${params.toString()}`;
}

/**
 * Generate random state for CSRF protection
 */
export function generateState(): string {
  return randomBytes(32).toString('hex');
}

/**
 * Generate random nonce for replay protection
 */
export function generateNonce(): string {
  return randomBytes(32).toString('hex');
}

/**
 * Exchange authorization code for tokens
 */
export async function exchangeCodeForTokens(code: string): Promise<{
  id_token: string;
  access_token: string;
  token_type: string;
  expires_in: number;
}> {
  const clientAssertion = await createClientAssertion();

  const response = await fetch(LOGIN_GOV_CONFIG.tokenEndpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      client_id: LOGIN_GOV_CONFIG.clientId,
      client_assertion: clientAssertion,
      client_assertion_type:
        'urn:ietf:params:oauth:client-assertion-type:jwt-bearer',
      code: code,
      grant_type: 'authorization_code',
      redirect_uri: LOGIN_GOV_CONFIG.redirectUri,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Token exchange failed: ${error}`);
  }

  return await response.json();
}

/**
 * Verify ID token JWT
 */
export async function verifyIdToken(
  idToken: string,
  nonce: string
): Promise<LoginGovUserInfo> {
  const JWKS = createRemoteJWKSet(new URL(LOGIN_GOV_CONFIG.jwksUri));

  const { payload } = await jwtVerify(idToken, JWKS, {
    issuer: LOGIN_GOV_CONFIG.issuer,
    audience: LOGIN_GOV_CONFIG.clientId,
  });

  // Verify nonce matches
  if (payload.nonce !== nonce) {
    throw new Error('ID token nonce mismatch');
  }

  return {
    sub: payload.sub as string,
    email: payload.email as string,
    email_verified: payload.email_verified as boolean,
    all_emails: (payload.all_emails as string[]) || [],
    verified_at: payload.verified_at as string,
    ial: payload.ial as string,
    aal: payload.aal as string,
    x509_presented: payload.x509_presented as boolean,
    x509_subject: payload.x509_subject as string,
    given_name: payload.given_name as string,
    family_name: payload.family_name as string,
    birthdate: payload.birthdate as string,
    social_security_number: payload.social_security_number as string,
    phone: payload.phone as string,
    address: payload.address as any,
  };
}

/**
 * Fetch user info from userinfo endpoint
 */
export async function fetchUserInfo(accessToken: string): Promise<LoginGovUserInfo> {
  const response = await fetch(LOGIN_GOV_CONFIG.userinfoEndpoint, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    throw new Error('Failed to fetch user info');
  }

  return await response.json();
}

// ============================================
// Type Definitions
// ============================================

export interface LoginGovUserInfo {
  sub: string;
  email: string;
  email_verified: boolean;
  all_emails?: string[];
  verified_at?: string;
  ial?: string;
  aal?: string;
  x509_presented?: boolean;
  x509_subject?: string;
  given_name?: string;
  family_name?: string;
  birthdate?: string;
  social_security_number?: string;
  phone?: string;
  address?: {
    formatted?: string;
    street_address?: string;
    locality?: string;
    region?: string;
    postal_code?: string;
  };
}

export interface LoginGovSession {
  userId: string;
  email: string;
  ial: string;
  aal: string;
  verifiedAt?: string;
  expiresAt: number;
}
