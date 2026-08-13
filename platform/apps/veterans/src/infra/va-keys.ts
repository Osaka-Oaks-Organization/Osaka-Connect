/**
 * Resolve VA Lighthouse API keys from env — never expose to the browser.
 * Catalog: api/va/sandbox.ts
 */

import type { VaApiKeyApi } from '../../api/va/sandbox';
import { VA_ENV } from '../../api/va/sandbox';

const LEGACY: Partial<Record<VaApiKeyApi, string[]>> = {
  'veteran-confirmation': ['VA_CONFIRMATION_API_KEY', 'VA_API_KEY'],
};

export function getVaApiKey(api: VaApiKeyApi): string | undefined {
  const primary = process.env[VA_ENV.apiKey(api)]?.trim();
  if (primary) return primary;
  for (const k of LEGACY[api] ?? []) {
    const v = process.env[k]?.trim();
    if (v) return v;
  }
  return undefined;
}

export function vaApiBaseUrl(): string {
  return (process.env.VA_API_URL ?? 'https://sandbox-api.va.gov').replace(/\/$/, '');
}

/** Which API-key products are configured (booleans only — no secret values). */
export function vaKeyStatus(): Record<VaApiKeyApi, boolean> {
  const apis: VaApiKeyApi[] = [
    'veteran-confirmation',
    'va-forms',
    'va-facilities',
    'address-validation',
    'benefits-intake',
    'benefits-reference-data',
  ];
  return Object.fromEntries(apis.map((a) => [a, Boolean(getVaApiKey(a))])) as Record<
    VaApiKeyApi,
    boolean
  >;
}
