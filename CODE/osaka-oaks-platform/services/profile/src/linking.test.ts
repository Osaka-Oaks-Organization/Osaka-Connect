import { describe, expect, it } from 'vitest';
import { mapOidcClaimsToResolveInput, meetsFloor } from './attributes.js';
import { resolveIdentity } from './linking.js';
import { createMemoryStore } from './store/memory.js';
import { ResolveError } from './types.js';

describe('linking rules', () => {
  it('creates person + anchor from login_gov', async () => {
    const store = createMemoryStore();
    const res = await resolveIdentity(store, {
      idp: 'login_gov',
      external_sub: 'lg-1',
      assurance_level: 'IAL2',
      aal: 'AAL2',
      given_name: 'Alex',
      family_name: 'Veteran',
      verified_email: 'alex@example.com',
    });
    expect(res.active_link?.is_anchor).toBe(true);
    expect(res.active_link?.assurance_level).toBe('IAL2');
    expect(res.display_name).toBe('Alex Veteran');
    expect(res.locale).toBe('en');
  });

  it('resolves same person on second login', async () => {
    const store = createMemoryStore();
    const first = await resolveIdentity(store, {
      idp: 'login_gov',
      external_sub: 'lg-2',
      assurance_level: 'IAL2',
    });
    const second = await resolveIdentity(store, {
      idp: 'login_gov',
      external_sub: 'lg-2',
      assurance_level: 'IAL2',
    });
    expect(second.person_id).toBe(first.person_id);
  });

  it('rejects firebase alone for citizen without standalone flag', async () => {
    const store = createMemoryStore();
    await expect(
      resolveIdentity(store, {
        idp: 'firebase',
        external_sub: 'fb-1',
        assurance_level: 'IAL1',
      }),
    ).rejects.toMatchObject({ code: 'NEED_ANCHOR_OR_EXPLICIT_LINK' });
  });

  it('allows firebase consumer standalone when flagged', async () => {
    const store = createMemoryStore();
    const res = await resolveIdentity(store, {
      idp: 'firebase',
      external_sub: 'fb-2',
      assurance_level: 'IAL1',
      allow_standalone_consumer: true,
    });
    expect(res.active_link?.is_anchor).toBe(false);
    expect(meetsFloor(res.active_link!.assurance_level, 'IAL2')).toBe(false);
  });

  it('explicit-links firebase onto login_gov person', async () => {
    const store = createMemoryStore();
    const anchor = await resolveIdentity(store, {
      idp: 'login_gov',
      external_sub: 'lg-3',
      assurance_level: 'IAL2',
    });
    const linked = await resolveIdentity(store, {
      idp: 'firebase',
      external_sub: 'fb-3',
      assurance_level: 'IAL1',
      attach_to_person_id: anchor.person_id,
    });
    expect(linked.person_id).toBe(anchor.person_id);
  });

  it('does not silent-merge on email — collision on second bind', async () => {
    const store = createMemoryStore();
    const a = await resolveIdentity(store, {
      idp: 'login_gov',
      external_sub: 'lg-a',
      assurance_level: 'IAL2',
      verified_email: 'same@example.com',
    });
    const b = await resolveIdentity(store, {
      idp: 'id_me',
      external_sub: 'idme-b',
      assurance_level: 'IAL2',
      verified_email: 'same@example.com',
    });
    expect(a.person_id).not.toBe(b.person_id);

    await expect(
      resolveIdentity(store, {
        idp: 'id_me',
        external_sub: 'idme-b',
        assurance_level: 'IAL2',
        attach_to_person_id: a.person_id,
      }),
    ).rejects.toBeInstanceOf(ResolveError);
  });
});

describe('OIDC claim mapping', () => {
  it('maps Login.gov-style claims to IAL2', () => {
    const mapped = mapOidcClaimsToResolveInput('login_gov', {
      sub: 'abc',
      email: 'a@b.c',
      email_verified: true,
      given_name: 'Pat',
      family_name: 'Lee',
      acr: 'http://idmanagement.gov/ns/assurance/ial/2',
    });
    expect(mapped.assurance_level).toBe('IAL2');
    expect(mapped.verified_email).toBe('a@b.c');
    expect(mapped.given_name).toBe('Pat');
  });
});
