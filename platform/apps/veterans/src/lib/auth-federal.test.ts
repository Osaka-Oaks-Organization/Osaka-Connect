import { describe, expect, it, vi } from 'vitest';
import {
  LOGIN_GOV_ACR,
  LOGIN_GOV_AAL,
  LOGIN_GOV_SANDBOX,
  buildAuthorizationUrl,
  mapFederalClaims,
  inferIal,
} from './auth-federal';

describe('auth-federal Login.gov 2026', () => {
  it('puts facial-match ACR and AAL2 in space-separated acr_values', () => {
    const url = new URL(
      buildAuthorizationUrl(
        {
          ...LOGIN_GOV_SANDBOX,
          clientId: 'urn:gov:gsa:openidconnect:sp:test',
          redirectUri: 'http://localhost:3003/api/auth/callback',
        },
        { state: 'st', nonce: 'n', codeChallenge: 'challenge' }
      )
    );
    const acr = url.searchParams.get('acr_values') ?? '';
    expect(acr).toContain(LOGIN_GOV_ACR.FACIAL_MATCH_REQUIRED);
    expect(acr).toContain(LOGIN_GOV_AAL.AAL2);
    expect(url.searchParams.get('code_challenge_method')).toBe('S256');
    expect(url.searchParams.get('scope')).toContain('profile:verified_at');
  });

  it('does not set Login.gov ACR on ID.me authorize URLs', () => {
    const url = new URL(
      buildAuthorizationUrl(
        {
          idp: 'id_me',
          issuer: 'https://api.idmelabs.com/oidc',
          clientId: 'idme',
          redirectUri: 'http://localhost:3003/api/auth/callback',
          authorizationEndpoint: 'https://api.idmelabs.com/oidc/authorize',
          tokenEndpoint: 'https://api.idmelabs.com/oidc/token',
          jwksUri: 'https://api.idmelabs.com/oidc/certs',
          scopes: ['openid'],
          ialFloor: 'IAL2',
        },
        { state: 'st', nonce: 'n' }
      )
    );
    expect(url.searchParams.get('acr_values')).toBeNull();
  });

  it('maps facial-match ACR to IAL2 and auth-only / basic verified to IAL1', () => {
    expect(inferIal({ acr: LOGIN_GOV_ACR.FACIAL_MATCH_REQUIRED })).toBe('IAL2');
    expect(inferIal({ acr: LOGIN_GOV_ACR.AUTH_ONLY })).toBe('IAL1');
    expect(inferIal({ acr: LOGIN_GOV_ACR.VERIFIED })).toBe('IAL1');

    const mapped = mapFederalClaims('login_gov', {
      sub: 'uuid',
      email: 'a@b.gov',
      email_verified: true,
      acr: LOGIN_GOV_ACR.FACIAL_MATCH_REQUIRED,
      aal: LOGIN_GOV_AAL.AAL2,
    });
    expect(mapped.assurance_level).toBe('IAL2');
    expect(mapped.aal).toBe('AAL2');
  });

  it('throws when LOGIN_GOV_CLIENT_ID is unset', async () => {
    vi.stubEnv('LOGIN_GOV_CLIENT_ID', '');
    vi.stubEnv('LOGINGOV_CLIENT_ID', '');

    const { getLoginGovConfig } = await import('@/infra/oidc');
    expect(() => getLoginGovConfig()).toThrow(/LOGIN_GOV_CLIENT_ID/);

    vi.unstubAllEnvs();
  });
});
