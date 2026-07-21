/**
 * VA API Platform sandbox (Track B) — separate from Login.gov app login.
 * Base: https://sandbox-api.va.gov
 *
 * Store client IDs / API keys in secrets manager — never commit.
 *
 * Priority for VeteransConnect:
 *   - Veteran Confirmation (API key)
 *   - Benefits Claims (OAuth ACG)
 *   - Veteran Service History & Eligibility (OAuth ACG)
 */

export const VA_SANDBOX_BASE = 'https://sandbox-api.va.gov';

export type VaOauthApi =
  | 'benefits-claims'
  | 'veteran-service-history'
  | 'appeals-status'
  | 'appealable-issues'
  | 'legacy-appeals'
  | 'benefits-documents';

export type VaApiKeyApi =
  | 'veteran-confirmation'
  | 'va-forms'
  | 'va-facilities'
  | 'address-validation'
  | 'benefits-intake'
  | 'benefits-reference-data';

/** Env var names only — values live in 1Password / Vercel env. */
export const VA_ENV = {
  oauthClientId: (api: VaOauthApi) => `VA_OAUTH_CLIENT_ID_${envKey(api)}`,
  oauthClientSecret: (api: VaOauthApi) => `VA_OAUTH_CLIENT_SECRET_${envKey(api)}`,
  apiKey: (api: VaApiKeyApi) => `VA_API_KEY_${envKey(api)}`,
  redirectUri: 'VA_OAUTH_REDIRECT_URI',
} as const;

function envKey(api: string): string {
  return api.replace(/-/g, '_').toUpperCase();
}

export function vaAuthNotes(): string[] {
  return [
    'OAuth APIs: redirect user to sandbox-api.va.gov/oauth2/<api>/v1/authorization',
    'User picks Login.gov or ID.me on VA page using VA sandbox test users (not your RP)',
    'Exchange code → Bearer token → call VA resource APIs',
    'API-key APIs: server-side only header apikey — never expose to browser',
    'Do not treat VA access tokens as VeteransConnect session identity',
  ];
}
