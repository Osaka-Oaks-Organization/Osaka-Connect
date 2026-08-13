import { describe, expect, it } from 'vitest';
import { emptyVeteransDomainProfile } from '@/domain/profile';
import { getUserProfile, upsertUserProfile } from '@/infra/user-profile';

describe('user-profile (memory)', () => {
  it('returns empty defaults', async () => {
    const p = await getUserProfile('person-test-empty');
    expect(p.person_id).toBe('person-test-empty');
    expect(p.notify_email).toBe(true);
    expect(p.theme_preference).toBe('system');
  });

  it('upserts preferences', async () => {
    const id = `person-${Date.now()}`;
    const updated = await upsertUserProfile(id, {
      preferred_facility_id: 'vha_674',
      theme_preference: 'dark',
      notify_sms: true,
    });
    expect(updated.preferred_facility_id).toBe('vha_674');
    expect(updated.theme_preference).toBe('dark');
    expect(updated.notify_sms).toBe(true);
    const again = await getUserProfile(id);
    expect(again.preferred_facility_id).toBe('vha_674');
  });

  it('emptyVeteransDomainProfile shape', () => {
    const e = emptyVeteransDomainProfile('x');
    expect(e.open_claim_draft_ids).toEqual([]);
    expect(e.preferred_contact).toBe('email');
  });
});
