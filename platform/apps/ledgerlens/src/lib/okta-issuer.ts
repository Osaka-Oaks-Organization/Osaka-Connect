/**
 * Okta discovery and ID tokens advertise the custom domain as `iss`.
 * The native integrator-*.okta.com issuer fails Auth.js OIDC checks
 * (Configuration) and can send authorize with no client_id/state.
 */
export function ledgerlensOktaIssuer(issuer: string): string {
  const trimmed = issuer.replace(/\/$/, '');
  if (!trimmed) return trimmed;
  try {
    const url = new URL(trimmed);
    if (url.hostname.endsWith('.okta.com')) {
      url.hostname = 'login.osakaoaks.org';
      return url.toString().replace(/\/$/, '');
    }
  } catch {
    return trimmed;
  }
  return trimmed;
}
