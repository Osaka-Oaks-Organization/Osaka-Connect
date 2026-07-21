export type Idp =
  | 'okta'
  | 'auth0'
  | 'firebase'
  | 'login_gov'
  | 'id_me'
  | 'line'
  | 'authentik';

export type Plane =
  | 'workforce'
  | 'customer'
  | 'citizen'
  | 'consumer'
  | 'audit';

export type AssuranceLevel = 'IAL1' | 'IAL2' | 'IAL3';
export type Aal = 'AAL1' | 'AAL2' | 'AAL3';
export type PersonStatus = 'active' | 'suspended' | 'deleted';
export type Locale = 'en' | 'ja';

export type AppId =
  | 'ledgerlens'
  | 'veteransconnect'
  | 'nihon_quest'
  | 'business_app'
  | 'vc_staff';

export interface Person {
  person_id: string;
  status: PersonStatus;
  created_at: string;
  updated_at: string;
}

export interface IdentityLink {
  link_id: string;
  person_id: string;
  idp: Idp;
  external_sub: string;
  plane: Plane;
  assurance_level: AssuranceLevel;
  aal: Aal | null;
  verified_email: string | null;
  is_anchor: boolean;
  linked_at: string;
  last_seen_at: string;
}

export interface Profile {
  person_id: string;
  display_name: string | null;
  given_name: string | null;
  family_name: string | null;
  locale: Locale;
  avatar_uri: string | null;
  timezone: string | null;
  prefs: Record<string, unknown>;
  updated_at: string;
}

export interface AppGrant {
  grant_id: string;
  person_id: string;
  app_id: AppId;
  roles: string[];
  org_id: string | null;
  granted_at: string;
  updated_at: string;
}

/** Verified claims from app BFF after IdP JWT validation — never trust client alone. */
export interface ResolveInput {
  idp: Idp;
  external_sub: string;
  assurance_level: AssuranceLevel;
  aal?: Aal | null;
  verified_email?: string | null;
  given_name?: string | null;
  family_name?: string | null;
  display_name?: string | null;
  locale_hint?: Locale | null;
  /** Allow attach-only IdPs to create a consumer/customer person (Nihon Quest / business). */
  allow_standalone_consumer?: boolean;
  /** Explicit attach to existing person (user-initiated link). */
  attach_to_person_id?: string | null;
}

export interface ActiveLinkView {
  idp: Idp;
  external_sub: string;
  plane: Plane;
  assurance_level: AssuranceLevel;
  aal: Aal | null;
  is_anchor: boolean;
}

export interface GrantView {
  app_id: AppId;
  roles: string[];
  org_id: string | null;
}

export interface ProfileResponse {
  person_id: string;
  status: PersonStatus;
  display_name: string | null;
  given_name: string | null;
  family_name: string | null;
  locale: Locale;
  avatar_uri: string | null;
  timezone: string | null;
  prefs: Record<string, unknown>;
  updated_at: string;
  active_link?: ActiveLinkView;
  grants: GrantView[];
}

export type ResolveErrorCode =
  | 'ACCOUNT_DELETED'
  | 'ACCOUNT_SUSPENDED'
  | 'NEED_ANCHOR_OR_EXPLICIT_LINK'
  | 'LINK_COLLISION'
  | 'INVALID_ATTACH'
  | 'NOT_FOUND';

export class ResolveError extends Error {
  constructor(
    public readonly code: ResolveErrorCode,
    message: string,
    public readonly details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = 'ResolveError';
  }
}
