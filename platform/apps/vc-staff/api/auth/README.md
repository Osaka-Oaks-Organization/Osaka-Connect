/**
 * vc-staff Okta OIDC
 * See platform/docs/IDP_SETUP_OKTA_LINE.md
 */
export const AUTH_ROUTES = {
  login: '/api/auth/okta',
  callback: '/api/auth/okta/callback',
} as const;
