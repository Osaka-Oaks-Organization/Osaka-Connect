import type {
  AppGrant,
  IdentityLink,
  Person,
  Profile,
} from '../types.js';

export interface PersonBundle {
  person: Person;
  link: IdentityLink;
  profile: Profile;
}

export interface ProfileStore {
  findLink(idp: IdentityLink['idp'], externalSub: string): Promise<IdentityLink | null>;
  getPerson(personId: string): Promise<Person | null>;
  getProfile(personId: string): Promise<Profile | null>;
  listGrants(personId: string): Promise<AppGrant[]>;
  createPersonBundle(bundle: PersonBundle): Promise<void>;
  insertLink(link: IdentityLink): Promise<void>;
  updateLink(link: IdentityLink): Promise<void>;
  updateProfile(profile: Profile): Promise<void>;
}
