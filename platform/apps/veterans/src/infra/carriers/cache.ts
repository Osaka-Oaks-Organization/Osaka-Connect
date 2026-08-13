type CachedToken = { token: string; expiresAt: number };

const tokens = new Map<string, CachedToken>();
const results = new Map<string, { value: unknown; expiresAt: number }>();

/** Cache OAuth tokens; refresh at ~80% of TTL. */
export function getCachedToken(key: string): string | null {
  const hit = tokens.get(key);
  if (!hit) return null;
  if (Date.now() >= hit.expiresAt) {
    tokens.delete(key);
    return null;
  }
  return hit.token;
}

export function setCachedToken(key: string, token: string, expiresInSec: number) {
  const ttlMs = Math.max(60, Math.floor(expiresInSec * 0.8)) * 1000;
  tokens.set(key, { token, expiresAt: Date.now() + ttlMs });
}

export function getCachedResult<T>(key: string): T | null {
  const hit = results.get(key);
  if (!hit) return null;
  if (Date.now() >= hit.expiresAt) {
    results.delete(key);
    return null;
  }
  return hit.value as T;
}

export function setCachedResult(key: string, value: unknown, ttlSec = 600) {
  results.set(key, { value, expiresAt: Date.now() + ttlSec * 1000 });
}
