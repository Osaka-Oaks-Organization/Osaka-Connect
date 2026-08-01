import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'crypto';

const ALGO = 'aes-256-gcm';

function encryptionKey(): Buffer {
  const raw = process.env.PLAID_TOKEN_ENCRYPTION_KEY?.trim();
  if (raw) {
    const fromB64 = Buffer.from(raw, 'base64');
    if (fromB64.length === 32) return fromB64;
    // Allow hex or passphrase → derive
    return createHash('sha256').update(raw).digest();
  }
  const fallback = process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET;
  if (!fallback) {
    throw new Error(
      'PLAID_TOKEN_ENCRYPTION_KEY or AUTH_SECRET required to encrypt Plaid tokens',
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
