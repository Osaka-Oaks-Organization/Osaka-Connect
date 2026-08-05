/**
 * VeteransConnect — Okta OIDC Authentication
 * Flow: authorize → callback → token exchange → Profile Service /v1/resolve → session(person_id).
 *
 * Env:
 *   OKTA_ISSUER (https://integrator-6797994.okta.com/oauth2/default)
 *   OKTA_CLIENT_ID (0oa14pikj76Hfj5gS698)
 *   OKTA_CLIENT_SECRET
 *   OKTA_REDIRECT_URI (http://localhost:8090/login/callback)
 *   PROFILE_SERVICE_URL, PROFILE_SERVICE_TOKEN
 */

export const AUTH_ROUTES = {
  okta: '/api/auth/okta',
  callback: '/api/auth/callback',
  logout: '/api/auth/logout',
} as const;

export function authFlowNotes(): string[] {
  return [
    '1. GET /api/auth/okta → redirect to Okta authorize endpoint',
    '2. Callback exchanges code for tokens via Okta token endpoint',
    '3. Verify JWT signature using JWKS from Okta',
    '4. POST Profile Service /v1/resolve with Okta user claims',
    '5. Store person_id in session cookie; never store Okta sub as user PK',
    '6. Gate veteran-specific UI based on profile data from Profile Service',
    '7. VA sandbox APIs (Track B) are separate — see /api/va',
  ];
}
