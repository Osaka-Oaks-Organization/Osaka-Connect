import { createHash, timingSafeEqual } from 'crypto';
import { importJWK, jwtVerify, decodeProtectedHeader, type JWK } from 'jose';
import { getPlaidClient } from './client';

const keyCache = new Map<string, { jwk: JWK; fetchedAt: number }>();
const KEY_TTL_MS = 24 * 60 * 60 * 1000;

async function getVerificationKey(kid: string): Promise<JWK> {
  const cached = keyCache.get(kid);
  if (cached && Date.now() - cached.fetchedAt < KEY_TTL_MS) {
    return cached.jwk;
  }
  const client = getPlaidClient();
  const res = await client.webhookVerificationKeyGet({ key_id: kid });
  const jwk = res.data.key as JWK;
  keyCache.set(kid, { jwk, fetchedAt: Date.now() });
  return jwk;
}

/**
 * Verify Plaid-Verification JWT and body SHA-256 (Plaid webhook docs).
 * Returns true when valid; false when header missing/invalid.
 */
export async function verifyPlaidWebhook(
  body: string,
  plaidVerificationHeader: string | null,
): Promise<boolean> {
  if (!plaidVerificationHeader) return false;
  try {
    const header = decodeProtectedHeader(plaidVerificationHeader);
    if (!header.kid || typeof header.kid !== 'string') return false;
    const jwk = await getVerificationKey(header.kid);
    const key = await importJWK(jwk);
    const { payload } = await jwtVerify(plaidVerificationHeader, key, {
      maxTokenAge: '5 min',
    });
    const claimed = typeof payload.request_body_sha256 === 'string'
      ? payload.request_body_sha256
      : null;
    if (!claimed) return false;
    const actual = createHash('sha256').update(body, 'utf8').digest();
    const expected = Buffer.from(claimed, 'hex');
    return expected.length === actual.length && timingSafeEqual(expected, actual);
  } catch (err) {
    console.error('[plaid webhook] verify failed', err);
    return false;
  }
}
