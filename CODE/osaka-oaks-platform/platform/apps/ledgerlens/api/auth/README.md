/**
 * LedgerLens auth — same federal login → Profile Service pattern as VeteransConnect.
 */
export const AUTH_ROUTES = {
  loginGov: '/api/auth/login.gov',
  idMe: '/api/auth/id.me',
  callback: '/api/auth/callback',
} as const;
