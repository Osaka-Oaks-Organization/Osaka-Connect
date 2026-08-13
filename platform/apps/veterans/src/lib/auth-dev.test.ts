import { describe, expect, it, afterEach, vi } from 'vitest';
import { hasLoginGovCredentials, isDevAuthAllowed } from './auth-dev';

describe('auth-dev helpers', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('isDevAuthAllowed requires ALLOW_DEV_AUTH and blocks Vercel production', () => {
    vi.stubEnv('NODE_ENV', 'development');
    vi.stubEnv('ALLOW_DEV_AUTH', 'true');
    vi.stubEnv('VERCEL_ENV', '');
    expect(isDevAuthAllowed()).toBe(true);

    vi.stubEnv('ALLOW_DEV_AUTH', 'false');
    expect(isDevAuthAllowed()).toBe(false);

    vi.stubEnv('ALLOW_DEV_AUTH', 'true');
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('NEXT_PUBLIC_APP_URL', 'https://app.example.com');
    expect(isDevAuthAllowed()).toBe(false);

    vi.stubEnv('NEXT_PUBLIC_APP_URL', 'http://localhost:3003');
    expect(isDevAuthAllowed()).toBe(true);

    vi.stubEnv('VERCEL_ENV', 'production');
    expect(isDevAuthAllowed()).toBe(false);
  });

  it('hasLoginGovCredentials requires a non-empty client id', () => {
    vi.stubEnv('LOGIN_GOV_CLIENT_ID', '   ');
    vi.stubEnv('LOGINGOV_CLIENT_ID', '   ');
    expect(hasLoginGovCredentials()).toBe(false);

    vi.stubEnv('LOGIN_GOV_CLIENT_ID', 'urn:gov:gsa:openidconnect:sp:test');
    expect(hasLoginGovCredentials()).toBe(true);
  });
});
