import type { AxiosError } from 'axios';

export type PlaidApiErrorBody = {
  error_type?: string;
  error_code?: string;
  error_message?: string;
  display_message?: string | null;
  request_id?: string;
};

export function asPlaidError(err: unknown): PlaidApiErrorBody | null {
  const ax = err as AxiosError<PlaidApiErrorBody>;
  const data = ax?.response?.data;
  if (data && (data.error_code || data.error_type)) return data;
  return null;
}

export function plaidErrorPayload(err: unknown) {
  const p = asPlaidError(err);
  if (p) {
    return {
      error: p.error_message ?? 'Plaid request failed',
      error_type: p.error_type,
      error_code: p.error_code,
      request_id: p.request_id,
      display_message: p.display_message ?? undefined,
    };
  }
  return {
    error: err instanceof Error ? err.message : 'Plaid request failed',
  };
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

const RETRYABLE = new Set([
  'PRODUCT_NOT_READY',
  'RATE_LIMIT_EXCEEDED',
  'PLANNED_MAINTENANCE',
  'INTERNAL_SERVER_ERROR',
]);

/** Retry with exponential backoff for PRODUCT_NOT_READY and rate limits. */
export async function withPlaidRetry<T>(
  fn: () => Promise<T>,
  opts: { attempts?: number; baseMs?: number } = {},
): Promise<T> {
  const attempts = opts.attempts ?? 4;
  const baseMs = opts.baseMs ?? 400;
  let last: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn();
    } catch (err) {
      last = err;
      const code = asPlaidError(err)?.error_code;
      if (!code || !RETRYABLE.has(code) || i === attempts - 1) throw err;
      await sleep(baseMs * 2 ** i + Math.floor(Math.random() * 100));
    }
  }
  throw last;
}
