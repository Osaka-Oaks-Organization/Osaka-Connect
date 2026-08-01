import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'crypto';

const ALGO = 'aes-256-gcm';

/**
 * Prefer PLAID_TOKEN_KEY (32-byte base64). Falls back to PLAID_TOKEN_ENCRYPTION_KEY,
 * then derives from AUTH_SECRET for local sandbox only.
 * Back up PLAID_TOKEN_KEY outside Vercel — lose it and Trial Items cannot be decrypted.
 */
function encryptionKey(): Buffer {
  const preferred =
    process.env.PLAID_TOKEN_KEY?.trim() ||
    process.env.PLAID_TOKEN_ENCRYPTION_KEY?.trim();

  if (preferred) {
    const fromB64 = Buffer.from(preferred, 'base64');
    if (fromB64.length === 32) return fromB64;
    if (process.env.PLAID_TOKEN_KEY) {
      throw new Error('PLAID_TOKEN_KEY must be 32 bytes base64 (openssl rand -base64 32)');
    }
    return createHash('sha256').update(preferred).digest();
  }

  const fallback = process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET;
  if (!fallback) {
    throw new Error(
      'PLAID_TOKEN_KEY (or PLAID_TOKEN_ENCRYPTION_KEY / AUTH_SECRET) required',
    );
  }
  return createHash('sha256').update(`plaid:${fallback}`).digest();
}

/** Encrypt access_token for DB storage. Format: v1.<iv>.<tag>.<ciphertext> (base64). */
export function encryptAccessToken(plaintext: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv(ALGO, encryptionKey(), iv);
  const enc = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return ['v1', iv.toString('base64'), tag.toString('base64'), enc.toString('base64')].join(
    '.',
  );
}

export function decryptAccessToken(payload: string): string {
  const [ver, ivB64, tagB64, dataB64] = payload.split('.');
  if (ver !== 'v1' || !ivB64 || !tagB64 || !dataB64) {
    throw new Error('Invalid encrypted access token format');
  }
  const decipher = createDecipheriv(ALGO, encryptionKey(), Buffer.from(ivB64, 'base64'));
  decipher.setAuthTag(Buffer.from(tagB64, 'base64'));
  return Buffer.concat([
    decipher.update(Buffer.from(dataB64, 'base64')),
    decipher.final(),
  ]).toString('utf8');
}

export const encryptToken = encryptAccessToken;
export const decryptToken = decryptAccessToken;
