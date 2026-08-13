import { describe, expect, it } from 'vitest';
import { can, highestRole, normalizeRoles } from '../lib/rbac';

describe('rbac', () => {
  it('normalizes okta-style groups', () => {
    expect(normalizeRoles(['vc-admin'])).toEqual(
      expect.arrayContaining(['admin', 'staff', 'user'])
    );
    expect(normalizeRoles(['vc-staff'])).toEqual(expect.arrayContaining(['staff', 'user']));
    expect(normalizeRoles([])).toEqual(['user']);
  });

  it('gates admin vs staff', () => {
    expect(can(['user'], 'access:admin')).toBe(false);
    expect(can(['staff', 'user'], 'access:staff')).toBe(true);
    expect(can(['admin', 'staff', 'user'], 'access:admin')).toBe(true);
    expect(highestRole(['staff', 'user'])).toBe('staff');
  });
});
