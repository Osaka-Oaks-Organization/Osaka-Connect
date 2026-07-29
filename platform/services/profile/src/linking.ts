import { randomUUID } from 'node:crypto';
import {
  defaultDisplayName,
  defaultLocale,
  isAnchorEligible,
  isAttachOnly,
  mergeAssurance,
  planeForIdp,
} from './attributes.js';
import type { ProfileStore } from './store/types.js';
import type {
  IdentityLink,
  Person,
  Profile,
  ProfileResponse,
  ResolveInput,
} from './types.js';
import { ResolveError } from './types.js';

function nowIso(): string {
  return new Date().toISOString();
}

function toResponse(
  person: Person,
  profile: Profile,
  link: IdentityLink | undefined,
  grants: ProfileResponse['grants'],
): ProfileResponse {
  return {
    person_id: person.person_id,
    status: person.status,
    display_name: profile.display_name,
    given_name: profile.given_name,
    family_name: profile.family_name,
    locale: profile.locale,
    avatar_uri: profile.avatar_uri,
    timezone: profile.timezone,
    prefs: profile.prefs,
    updated_at: profile.updated_at,
    active_link: link
      ? {
          idp: link.idp,
          external_sub: link.external_sub,
          plane: link.plane,
          assurance_level: link.assurance_level,
          aal: link.aal,
          is_anchor: link.is_anchor,
        }
      : undefined,
    grants,
  };
}

async function buildResponse(
  store: ProfileStore,
  person: Person,
  link?: IdentityLink,
): Promise<ProfileResponse> {
  const profile = await store.getProfile(person.person_id);
  if (!profile) {
    throw new ResolveError('NOT_FOUND', 'Profile missing for person');
  }
  const grantRows = await store.listGrants(person.person_id);
  return toResponse(
    person,
    profile,
    link,
    grantRows.map((g) => ({
      app_id: g.app_id,
      roles: g.roles,
      org_id: g.org_id,
    })),
  );
}

export async function resolveIdentity(
  store: ProfileStore,
  input: ResolveInput,
): Promise<ProfileResponse> {
  if (!input.external_sub?.trim()) {
    throw new ResolveError('INVALID_ATTACH', 'external_sub is required');
  }
  if (input.idp === 'authentik') {
    throw new ResolveError(
      'NEED_ANCHOR_OR_EXPLICIT_LINK',
      'authentik is audit-only and cannot resolve login',
    );
  }

  const existing = await store.findLink(input.idp, input.external_sub);
  if (existing) {
    if (
      input.attach_to_person_id &&
      input.attach_to_person_id !== existing.person_id
    ) {
      throw new ResolveError(
        'LINK_COLLISION',
        'Identity already bound to another person',
        {
          existing_person_id: existing.person_id,
          target_person_id: input.attach_to_person_id,
        },
      );
    }
    return refreshExisting(store, existing, input);
  }
  return createOrAttach(store, input);
}

async function refreshExisting(
  store: ProfileStore,
  link: IdentityLink,
  input: ResolveInput,
): Promise<ProfileResponse> {
  const person = await store.getPerson(link.person_id);
  if (!person) {
    throw new ResolveError('NOT_FOUND', 'Person missing for link');
  }
  if (person.status === 'deleted') {
    throw new ResolveError('ACCOUNT_DELETED', 'Account closed', {
      person_id: person.person_id,
    });
  }
  if (person.status === 'suspended') {
    throw new ResolveError('ACCOUNT_SUSPENDED', 'Account suspended', {
      person_id: person.person_id,
    });
  }

  const updated: IdentityLink = {
    ...link,
    assurance_level: mergeAssurance(link.assurance_level, input.assurance_level),
    aal: input.aal ?? link.aal,
    verified_email:
      input.verified_email !== undefined
        ? input.verified_email
        : link.verified_email,
    last_seen_at: nowIso(),
  };
  await store.updateLink(updated);
  return buildResponse(store, person, updated);
}

async function createOrAttach(
  store: ProfileStore,
  input: ResolveInput,
): Promise<ProfileResponse> {
  if (input.attach_to_person_id) {
    return explicitAttach(store, input, input.attach_to_person_id);
  }

  if (isAnchorEligible(input.idp)) {
    return createPersonWithAnchor(store, input);
  }

  if (isAttachOnly(input.idp) && input.allow_standalone_consumer) {
    return createConsumerPerson(store, input);
  }

  throw new ResolveError(
    'NEED_ANCHOR_OR_EXPLICIT_LINK',
    'Attach-only IdP cannot create a citizen/sensitive person without explicit link',
    { idp: input.idp },
  );
}

async function createPersonWithAnchor(
  store: ProfileStore,
  input: ResolveInput,
): Promise<ProfileResponse> {
  const ts = nowIso();
  const person_id = randomUUID();
  const person: Person = {
    person_id,
    status: 'active',
    created_at: ts,
    updated_at: ts,
  };
  const link: IdentityLink = {
    link_id: randomUUID(),
    person_id,
    idp: input.idp,
    external_sub: input.external_sub,
    plane: planeForIdp(input.idp),
    assurance_level: input.assurance_level,
    aal: input.aal ?? null,
    verified_email: input.verified_email ?? null,
    is_anchor: true,
    linked_at: ts,
    last_seen_at: ts,
  };
  const profile: Profile = {
    person_id,
    display_name: defaultDisplayName(input),
    given_name: input.given_name ?? null,
    family_name: input.family_name ?? null,
    locale: defaultLocale(input.locale_hint),
    avatar_uri: null,
    timezone: null,
    prefs: {},
    updated_at: ts,
  };

  await store.createPersonBundle({ person, link, profile });
  return buildResponse(store, person, link);
}

async function createConsumerPerson(
  store: ProfileStore,
  input: ResolveInput,
): Promise<ProfileResponse> {
  const ts = nowIso();
  const person_id = randomUUID();
  const person: Person = {
    person_id,
    status: 'active',
    created_at: ts,
    updated_at: ts,
  };
  const link: IdentityLink = {
    link_id: randomUUID(),
    person_id,
    idp: input.idp,
    external_sub: input.external_sub,
    plane: planeForIdp(input.idp),
    assurance_level: input.assurance_level,
    aal: input.aal ?? null,
    verified_email: input.verified_email ?? null,
    is_anchor: false,
    linked_at: ts,
    last_seen_at: ts,
  };
  const profile: Profile = {
    person_id,
    display_name: defaultDisplayName(input),
    given_name: input.given_name ?? null,
    family_name: input.family_name ?? null,
    locale: defaultLocale(input.locale_hint),
    avatar_uri: null,
    timezone: null,
    prefs: {},
    updated_at: ts,
  };

  await store.createPersonBundle({ person, link, profile });
  return buildResponse(store, person, link);
}

async function explicitAttach(
  store: ProfileStore,
  input: ResolveInput,
  personId: string,
): Promise<ProfileResponse> {
  const person = await store.getPerson(personId);
  if (!person || person.status === 'deleted') {
    throw new ResolveError('INVALID_ATTACH', 'Target person not found or deleted');
  }
  if (person.status === 'suspended') {
    throw new ResolveError('ACCOUNT_SUSPENDED', 'Cannot attach to suspended person');
  }

  const collision = await store.findLink(input.idp, input.external_sub);
  if (collision && collision.person_id !== personId) {
    throw new ResolveError('LINK_COLLISION', 'Identity already bound to another person', {
      existing_person_id: collision.person_id,
      target_person_id: personId,
    });
  }
  if (collision) {
    return buildResponse(store, person, collision);
  }

  const ts = nowIso();
  const link: IdentityLink = {
    link_id: randomUUID(),
    person_id: personId,
    idp: input.idp,
    external_sub: input.external_sub,
    plane: planeForIdp(input.idp),
    assurance_level: input.assurance_level,
    aal: input.aal ?? null,
    verified_email: input.verified_email ?? null,
    is_anchor: false,
    linked_at: ts,
    last_seen_at: ts,
  };
  await store.insertLink(link);
  return buildResponse(store, person, link);
}

export async function getProfileById(
  store: ProfileStore,
  personId: string,
): Promise<ProfileResponse> {
  const person = await store.getPerson(personId);
  if (!person) {
    throw new ResolveError('NOT_FOUND', 'Person not found');
  }
  return buildResponse(store, person);
}

export async function patchProfile(
  store: ProfileStore,
  personId: string,
  patch: Partial<
    Pick<
      Profile,
      | 'display_name'
      | 'given_name'
      | 'family_name'
      | 'locale'
      | 'avatar_uri'
      | 'timezone'
      | 'prefs'
    >
  >,
): Promise<ProfileResponse> {
  const person = await store.getPerson(personId);
  if (!person) {
    throw new ResolveError('NOT_FOUND', 'Person not found');
  }
  if (person.status === 'deleted') {
    throw new ResolveError('ACCOUNT_DELETED', 'Account closed');
  }
  const current = await store.getProfile(personId);
  if (!current) {
    throw new ResolveError('NOT_FOUND', 'Profile not found');
  }
  const next: Profile = {
    ...current,
    ...patch,
    prefs: patch.prefs ?? current.prefs,
    updated_at: nowIso(),
  };
  await store.updateProfile(next);
  return buildResponse(store, person);
}
