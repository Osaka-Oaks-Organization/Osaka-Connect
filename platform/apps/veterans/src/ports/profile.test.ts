import { describe, expect, it, vi, beforeEach } from 'vitest';

vi.mock('../infra/profile', () => ({
  getProfileClient: () => ({
    meetsAssurance: (profile: { active_link?: { assurance_level?: string } }, floor: string) => {
      const rank: Record<string, number> = { IAL1: 1, IAL2: 2, IAL3: 3 };
      const level = profile.active_link?.assurance_level;
      if (!level) return false;
      return (rank[level] ?? 0) >= (rank[floor] ?? 0);
    },
  }),
}));

import { VETERANS_IAL_FLOOR, canAccessConfirmedVeteranActions } from '../ports/profile';

describe('assurance gating (ADR-0003 D4)', () => {
  beforeEach(() => {
    expect(VETERANS_IAL_FLOOR).toBe('IAL2');
  });

  it('allows IAL2 and above', () => {
    expect(
      canAccessConfirmedVeteranActions({
        person_id: 'p',
        status: 'active',
        display_name: null,
        given_name: null,
        family_name: null,
        locale: 'en',
        avatar_uri: null,
        timezone: null,
        prefs: {},
        updated_at: new Date().toISOString(),
        grants: [],
        active_link: {
          idp: 'login_gov',
          external_sub: 'sub',
          plane: 'citizen',
          assurance_level: 'IAL2',
          aal: 'AAL2',
          is_anchor: true,
        },
      })
    ).toBe(true);
  });

  it('blocks IAL1', () => {
    expect(
      canAccessConfirmedVeteranActions({
        person_id: 'p',
        status: 'active',
        display_name: null,
        given_name: null,
        family_name: null,
        locale: 'en',
        avatar_uri: null,
        timezone: null,
        prefs: {},
        updated_at: new Date().toISOString(),
        grants: [],
        active_link: {
          idp: 'login_gov',
          external_sub: 'sub',
          plane: 'citizen',
          assurance_level: 'IAL1',
          aal: 'AAL1',
          is_anchor: false,
        },
      })
    ).toBe(false);
  });
});
