import { describe, expect, it } from 'vitest';
import { CentralizedIdentityBroker } from './identity-broker';
import {
  LOGIN_GOV_ACR,
  LOGIN_GOV_AAL,
  LOGIN_GOV_SANDBOX,
  buildAuthorizationUrl,
  inferIal,
} from '@/lib/auth-federal';

describe('CentralizedIdentityBroker', () => {
  const broker = new CentralizedIdentityBroker();

  it('returns valid OIDC discovery endpoints for all supported providers', () => {
    expect(broker.getDiscoveryEndpoint('okta')).toContain('openid-configuration');
    expect(broker.getDiscoveryEndpoint('login_gov')).toBe(
      'https://idp.int.identitysandbox.gov/.well-known/openid-configuration'
    );
    expect(broker.getDiscoveryEndpoint('id_me')).toBe(
      'https://api.idmelabs.com/oidc/.well-known/openid-configuration'
    );
  });

  it('normalizes ID.me veteran claims correctly', () => {
    const claims = {
      sub: 'user_123_idme',
      email: 'veteran@osakaoaks.org',
      verified: true,
      military: true,
      groups: ['veteran', 'usmc'],
    };

    const normalized = broker.normalizeClaims('id_me', claims);
    expect(normalized.sub).toBe('user_123_idme');
    expect(normalized.provider).toBe('id_me');
    expect(normalized.ial).toBe('IAL2');
    expect(normalized.affiliations).toContain('veteran');
    expect(normalized.affiliations).toContain('usmc');
  });

  it('normalizes Login.gov facial-match ACR as IAL2', () => {
    const claims = {
      sub: 'uuid_456_logingov',
      email: 'citizen@agency.gov',
      acr: LOGIN_GOV_ACR.FACIAL_MATCH_REQUIRED,
      aal: LOGIN_GOV_AAL.AAL2,
      verified_at: '2026-08-04T12:00:00Z',
    };

    const normalized = broker.normalizeClaims('login_gov', claims);
    expect(normalized.sub).toBe('uuid_456_logingov');
    expect(normalized.provider).toBe('login_gov');
    expect(normalized.ial).toBe('IAL2');
    expect(normalized.aal).toBe('AAL2');
    expect(normalized.affiliations).toContain('identity_verified');
  });

  it('does not treat basic verified ACR as NIST IAL2', () => {
    const claims = {
      sub: 'uuid_basic',
      email: 'user@agency.gov',
      acr: LOGIN_GOV_ACR.VERIFIED,
    };
    expect(broker.normalizeClaims('login_gov', claims).ial).toBe('IAL1');
    expect(inferIal(claims)).toBe('IAL1');
  });
});

describe('Login.gov authorize ACR', () => {
  it('requests facial-match-required + AAL2 by default', () => {
    const url = buildAuthorizationUrl(
      {
        ...LOGIN_GOV_SANDBOX,
        clientId: 'urn:gov:gsa:openidconnect:sp:test',
        redirectUri: 'http://localhost:3003/api/auth/callback',
      },
      { state: 's', nonce: 'n', codeChallenge: 'c' }
    );
    const u = new URL(url);
    expect(u.searchParams.get('acr_values')).toContain(
      'urn:acr.login.gov:verified-facial-match-required'
    );
    expect(u.searchParams.get('acr_values')).toContain(
      'http://idmanagement.gov/ns/assurance/aal/2'
    );
    expect(u.searchParams.get('scope')).toContain('openid');
  });
});
