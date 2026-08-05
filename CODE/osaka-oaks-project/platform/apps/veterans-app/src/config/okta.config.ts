const clientId = import.meta.env.VITE_OKTA_CLIENT_ID
const issuer = import.meta.env.VITE_OKTA_ISSUER

if (!clientId || !issuer) {
  throw new Error('Missing VITE_OKTA_CLIENT_ID or VITE_OKTA_ISSUER')
}

export const oktaConfig = {
  clientId,
  issuer,
  redirectUri: import.meta.env.VITE_OKTA_REDIRECT_URI || `${window.location.origin}/login/callback`,
  scopes: ['openid', 'profile', 'email'],
  pkce: true,
  disableHttpsCheck: import.meta.env.DEV,
}
