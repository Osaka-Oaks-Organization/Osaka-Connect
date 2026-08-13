import { describe, expect, it, vi, beforeEach } from 'vitest';
import { encodeSession, decodeSession, SESSION_COOKIE } from '../infra/session';

describe('session', () => {
  beforeEach(() => {
    vi.stubEnv('SESSION_SECRET', 'unit-test-session-secret-32chars');
    vi.stubEnv('SESSION_DURATION_SECONDS', '3600');
  });

  it('round-trips person_id, roles, and plane', async () => {
    const token = await encodeSession({
      person_id: '11111111-1111-1111-1111-111111111111',
      idp: 'login_gov',
      plane: 'citizen',
      assurance_level: 'IAL2',
      aal: 'AAL2',
      display_name: 'Alex Veteran',
      verified_email: 'alex@example.com',
      roles: ['user'],
    });

    expect(token.split('.')).toHaveLength(2);
    const session = await decodeSession(token);
    expect(session?.person_id).toBe('11111111-1111-1111-1111-111111111111');
    expect(session?.assurance_level).toBe('IAL2');
    expect(session?.idp).toBe('login_gov');
    expect(session?.roles).toContain('user');
    expect(session?.plane).toBe('citizen');
    expect(SESSION_COOKIE).toBe('vc_session');
  });

  it('rejects tampered tokens', async () => {
    const token = await encodeSession({
      person_id: '11111111-1111-1111-1111-111111111111',
      idp: 'okta',
      plane: 'workforce',
      assurance_level: 'IAL1',
      aal: 'AAL1',
      display_name: null,
      verified_email: null,
      roles: ['staff', 'user'],
    });
    const [body] = token.split('.');
    expect(await decodeSession(`${body}.deadbeef`)).toBeNull();
  });

  it('rejects missing token', async () => {
    expect(await decodeSession(null)).toBeNull();
    expect(await decodeSession('')).toBeNull();
  });
});
