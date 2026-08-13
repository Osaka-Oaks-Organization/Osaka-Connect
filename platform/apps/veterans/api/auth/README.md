/**

- VeteransConnect — Login.gov / ID.me OIDC entrypoints (ADR-0003 / ADR-0004).
-
- Flow:
- authorize (PKCE) → callback → mapFederalClaims → Profile /v1/resolve → session(person_id)
-
- Env (Track A — your RP, not VA):
- LOGIN_GOV_CLIENT_ID, LOGIN_GOV_PRIVATE_KEY|LOGIN_GOV_CLIENT_SECRET, LOGIN_GOV_REDIRECT_URI
- ID_ME_CLIENT_ID, ID_ME_CLIENT_SECRET, ID_ME_REDIRECT_URI
- PROFILE_SERVICE_URL, PROFILE_SERVICE_TOKEN
- SESSION_SECRET
-
- Routes:
- GET /api/auth/login-gov
- GET /api/auth/id-me
- GET /api/auth/callback
- GET /api/auth/me
- GET|POST /api/auth/logout
  */

export const AUTH_ROUTES = {
loginGov: '/api/auth/login-gov',
idMe: '/api/auth/id-me',
callback: '/api/auth/callback',
me: '/api/auth/me',
logout: '/api/auth/logout',
} as const;

export function authFlowNotes(): string[] {
return [
'1. GET /api/auth/login-gov → Login.gov authorize (IAL2 acr + PKCE)',
'2. Callback exchanges code; verify JWT with JWKS',
'3. mapFederalClaims + assertMeetsFloor via @platform/auth-federal',
'4. POST Profile Service /v1/resolve → person_id',
'5. Store person_id in HMAC session cookie (never IdP sub as PK)',
'6. Middleware gates /dashboard|/claims|/api/va/* at IAL2',
'7. VA sandbox APIs (Track B) are separate — see /api/va',
];
}
