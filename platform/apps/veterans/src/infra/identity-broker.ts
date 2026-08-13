import type { IdentityBroker, NormalizedIdentity, ProviderType } from '@/ports/identity';

export class CentralizedIdentityBroker implements IdentityBroker {
  getDiscoveryEndpoint(provider: ProviderType): string {
    switch (provider) {
      case 'okta': {
        const fromEnv =
          process.env.OKTA_DOMAIN?.replace(/^https?:\/\//, '').replace(/\/$/, '') ||
          process.env.OKTA_ORG_URL?.replace(/^https?:\/\//, '').replace(/\/$/, '') ||
          process.env.OKTA_ISSUER?.replace(/^https?:\/\//, '').split('/')[0];
        const domain = fromEnv || 'integrator-6797994.okta.com';
        return `https://${domain}/oauth2/default/.well-known/openid-configuration`;
      }
      case 'login_gov':
        return 'https://idp.int.identitysandbox.gov/.well-known/openid-configuration';
      case 'id_me':
        return 'https://api.idmelabs.com/oidc/.well-known/openid-configuration';
      case 'authentik': {
        const authDomain = process.env.AUTHENTIK_DOMAIN ?? 'authentik.osakaoaks.org';
        return `https://${authDomain}/application/o/platform/.well-known/openid-configuration`;
      }
    }
  }

  normalizeClaims(provider: ProviderType, claims: Record<string, unknown>): NormalizedIdentity {
    const raw = claims ?? {};
    const sub = String(raw.sub ?? raw.uuid ?? raw.id ?? 'unknown_sub');
    const email = String(raw.email ?? raw.email_address ?? 'unknown@osakaoaks.org');

    let ial: 'IAL1' | 'IAL2' = 'IAL1';
    let aal: 'AAL1' | 'AAL2' | 'AAL3' = 'AAL1';
    const affiliations: string[] = [];

    if (provider === 'login_gov') {
      const acr = String(raw.acr ?? raw.acr_values ?? raw.ial ?? '');
      const aalVal = String(raw.aal ?? '');

      // NIST IAL2 only for facial-match ACRs (or legacy ial/2 URNs)
      if (
        acr.includes('verified-facial-match-required') ||
        acr.includes('verified-facial-match-preferred') ||
        acr.includes('ial/2') ||
        raw.ial === 2 ||
        raw.ial === '2'
      ) {
        ial = 'IAL2';
      }

      if (aalVal.includes('aal/2') || aalVal.includes('PasswordProtectedTransport')) {
        aal = 'AAL2';
      }
      if (aalVal.includes('aal/3')) aal = 'AAL3';

      if (aalVal.includes('phishing_resistant=true')) {
        affiliations.push('phishing_resistant');
      }
      if (aalVal.includes('hspd12=true')) {
        affiliations.push('hspd12', 'piv_cac');
      }

      if (raw.verified_at) affiliations.push('identity_verified');
      if (raw.social_security_number || raw.ssn) affiliations.push('ssn_verified');
    } else if (provider === 'id_me') {
      if (raw.verified === true || raw.status === 'verified') {
        ial = 'IAL2';
      }
      const groupList = Array.isArray(raw.groups)
        ? raw.groups
        : Array.isArray(raw.attributes)
          ? raw.attributes
          : [];
      groupList.forEach((g) => affiliations.push(String(g)));

      if (raw.military === true || String(raw.group).includes('military')) {
        affiliations.push('veteran');
      }
    } else if (provider === 'okta') {
      const groups = Array.isArray(raw.groups) ? raw.groups.map(String) : [];
      affiliations.push(...groups);
      if (raw.amr && Array.isArray(raw.amr) && raw.amr.includes('mfa')) {
        aal = 'AAL2';
      }
    }

    return {
      sub,
      email,
      provider,
      ial,
      aal,
      verifiedAt: raw.verified_at ? String(raw.verified_at) : new Date().toISOString(),
      affiliations: Array.from(new Set(affiliations)),
      rawClaims: raw,
    };
  }
}
