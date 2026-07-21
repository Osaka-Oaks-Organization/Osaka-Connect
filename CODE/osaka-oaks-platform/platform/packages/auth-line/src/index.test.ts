import { describe, expect, it } from 'vitest';
import { mapLineProfile, resolveInputFromLineIdentity } from './index.js';

describe('mapLineProfile', () => {
  it('maps LIFF profile to consumer resolve input', () => {
    const id = mapLineProfile({
      userId: 'U123abc',
      displayName: '太郎',
      pictureUrl: 'https://example.com/p.png',
    });
    const input = resolveInputFromLineIdentity(id);
    expect(input.idp).toBe('line');
    expect(input.external_sub).toBe('U123abc');
    expect(input.assurance_level).toBe('IAL1');
    expect(input.allow_standalone_consumer).toBe(true);
    expect(input.locale_hint).toBe('ja');
  });

  it('explicit link disables standalone create', () => {
    const id = mapLineProfile({ userId: 'U999' });
    const input = resolveInputFromLineIdentity(id, {
      attach_to_person_id: '11111111-1111-1111-1111-111111111111',
    });
    expect(input.allow_standalone_consumer).toBe(false);
    expect(input.attach_to_person_id).toBe(
      '11111111-1111-1111-1111-111111111111',
    );
  });
});
