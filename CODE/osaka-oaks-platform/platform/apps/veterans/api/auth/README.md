/**
 * VeteransConnect — Login.gov / ID.me OIDC entrypoints.
 * Flow: authorize → callback → mapFederalClaims → Profile Service /v1/resolve → session(person_id).
 *
 * Env (Track A — your RP, not VA):
 *   LOGIN_GOV_CLIENT_ID, LOGIN_GOV_PRIVATE_KEY, LOGIN_GOV_REDIRECT_URI
 *   ID_ME_CLIENT_ID, ID_ME_CLIENT_SECRET, ID_ME_REDIRECT_URI
 *   PROFILE_SERVICE_URL, PROFILE_SERVICE_TOKEN
 */

export const AUTH_ROUTES = {
  loginGov: '/api/auth/login.gov',
  idMe: '/api/auth/id.me',
  callback: '/api/auth/callback',
} as const;

export function authFlowNotes(): string[] {
  return [
    '1. GET /api/auth/login.gov → redirect to Login.gov authorize (IAL2 acr)',
    '2. Callback exchanges code for tokens; verify JWT with JWKS',
    '3. mapFederalClaims(login_gov, claims) via @platform/auth-federal',
    '4. POST Profile Service /v1/resolve with mapped attributes',
    '5. Store person_id in session cookie; never store IdP sub as user PK',
    '6. Gate confirmed-veteran UI with meetsAssurance(profile, IAL2)',
    '7. VA sandbox APIs (Track B) are separate — see /api/va',
  ];
}
