/**
 * Nihon Quest — LINE LIFF auth
 *
 * Browser: liff.init → getAccessToken + getProfile → POST /api/auth/line
 * Server: verify token with LINE → resolveAfterLineLogin → session(person_id)
 *
 * Local HTTPS: see platform/docs/IDP_SETUP_OKTA_LINE.md (liff-cli serve)
 */
export const AUTH_ROUTES = {
  line: '/api/auth/line',
  callback: '/api/auth/line/callback',
} as const;
