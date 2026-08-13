/**
 * Local type mirrors for docs / UI — prefer `@platform/profile-client` at runtime.
 * Envelope matches ADR-0004 `/v1/resolve` + `/v1/profile` responses.
 */
export type {
  AssuranceLevel,
  Aal,
  Idp,
  ProfileResponse as Profile,
  ResolveRequest,
} from '@/lib/profile-client';
