/**
 * Token `iss` and discovery for this org are the custom domain.
 * Native integrator-*.okta.com is for CLI / Management API only.
 * Local Node also cannot resolve integrator via getaddrinfo on this machine.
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
