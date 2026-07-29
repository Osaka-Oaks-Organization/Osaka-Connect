import { describe, expect, it } from 'vitest';
import { mapOktaClaims, systemRolesFromGroups } from './index.js';

describe('mapOktaClaims', () => {
  it('maps workforce identity for Profile resolve', () => {
    const id = mapOktaClaims({
      sub: '00u123',
      email: 'staff@osakaoaks.org',
      email_verified: true,
      given_name: 'Sam',
      family_name: 'Staff',
      groups: ['sys-admin-vc-staff'],
      amr: ['pwd', 'mfa'],
    });
    expect(id.idp).toBe('okta');
    expect(id.external_sub).toBe('00u123');
    expect(id.assurance_level).toBe('IAL1');
    expect(id.aal).toBe('AAL2');
    expect(systemRolesFromGroups(id.groups)).toEqual(['system-admin']);
  });
});
