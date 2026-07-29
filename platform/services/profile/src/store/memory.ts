import type {
  AppGrant,
  IdentityLink,
  Person,
  Profile,
} from '../types.js';
import type { PersonBundle, ProfileStore } from './types.js';

/** In-memory store for local dev + tests. Swap for Postgres via DATABASE_URL. */
export function createMemoryStore(): ProfileStore {
  const persons = new Map<string, Person>();
  const profiles = new Map<string, Profile>();
  const links = new Map<string, IdentityLink>();
  const grants = new Map<string, AppGrant[]>();

  const linkKey = (idp: string, sub: string) => `${idp}::${sub}`;

  return {
    async findLink(idp, externalSub) {
      return links.get(linkKey(idp, externalSub)) ?? null;
    },
    async getPerson(personId) {
      return persons.get(personId) ?? null;
    },
    async getProfile(personId) {
      return profiles.get(personId) ?? null;
    },
    async listGrants(personId) {
      return grants.get(personId) ?? [];
    },
    async createPersonBundle(bundle: PersonBundle) {
      persons.set(bundle.person.person_id, bundle.person);
      profiles.set(bundle.profile.person_id, bundle.profile);
      links.set(linkKey(bundle.link.idp, bundle.link.external_sub), bundle.link);
      grants.set(bundle.person.person_id, []);
    },
    async insertLink(link) {
      links.set(linkKey(link.idp, link.external_sub), link);
    },
    async updateLink(link) {
      links.set(linkKey(link.idp, link.external_sub), link);
    },
    async updateProfile(profile) {
      profiles.set(profile.person_id, profile);
    },
  };
}
