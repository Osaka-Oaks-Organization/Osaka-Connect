export type AssuranceLevel = 'IAL1' | 'IAL2' | 'IAL3';
export type Aal = 'AAL1' | 'AAL2' | 'AAL3';
export type Locale = 'en' | 'ja';

export type Idp =
  | 'okta'
  | 'auth0'
  | 'firebase'
  | 'login_gov'
  | 'id_me'
  | 'line'
  | 'authentik';

export interface ResolveRequest {
  idp: Idp;
  external_sub: string;
  assurance_level: AssuranceLevel;
  aal?: Aal | null;
  verified_email?: string | null;
  given_name?: string | null;
  family_name?: string | null;
  display_name?: string | null;
  locale_hint?: Locale | null;
  allow_standalone_consumer?: boolean;
  attach_to_person_id?: string | null;
}

export interface ProfileResponse {
  person_id: string;
  status: 'active' | 'suspended' | 'deleted';
  display_name: string | null;
  given_name: string | null;
  family_name: string | null;
  locale: Locale;
  avatar_uri: string | null;
  timezone: string | null;
  prefs: Record<string, unknown>;
  updated_at: string;
  active_link?: {
    idp: Idp;
    external_sub: string;
    plane: string;
    assurance_level: AssuranceLevel;
    aal: Aal | null;
    is_anchor: boolean;
  };
  grants: Array<{
    app_id: string;
    roles: string[];
    org_id: string | null;
  }>;
}

export interface ProfileClientOptions {
  baseUrl: string;
  /** Shared service token (PROFILE_SERVICE_TOKEN). */
  token?: string;
  fetch?: typeof fetch;
}

export class ProfileClientError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'ProfileClientError';
  }
}

export function createProfileClient(opts: ProfileClientOptions) {
  const fetchFn = opts.fetch ?? fetch;
  const headers = (): HeadersInit => {
    const h: Record<string, string> = {
      'content-type': 'application/json',
      accept: 'application/json',
    };
    if (opts.token) h.authorization = `Bearer ${opts.token}`;
    return h;
  };

  async function parse<T>(res: Response): Promise<T> {
    const body = (await res.json().catch(() => ({}))) as {
      error?: string;
      message?: string;
    };
    if (!res.ok) {
      throw new ProfileClientError(
        res.status,
        body.error ?? 'UNKNOWN',
        body.message ?? res.statusText,
      );
    }
    return body as T;
  }

  return {
    resolve(input: ResolveRequest): Promise<ProfileResponse> {
      return fetchFn(`${opts.baseUrl}/v1/resolve`, {
        method: 'POST',
        headers: headers(),
        body: JSON.stringify(input),
      }).then((r) => parse<ProfileResponse>(r));
    },

    getProfile(personId: string): Promise<ProfileResponse> {
      return fetchFn(`${opts.baseUrl}/v1/profile/${personId}`, {
        headers: headers(),
      }).then((r) => parse<ProfileResponse>(r));
    },

    patchProfile(
      personId: string,
      patch: Partial<
        Pick<
          ProfileResponse,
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
      return fetchFn(`${opts.baseUrl}/v1/profile/${personId}`, {
        method: 'PATCH',
        headers: headers(),
        body: JSON.stringify(patch),
      }).then((r) => parse<ProfileResponse>(r));
    },

    linkAccounts(input: ResolveRequest & { attach_to_person_id: string }) {
      return fetchFn(`${opts.baseUrl}/v1/links`, {
        method: 'POST',
        headers: headers(),
        body: JSON.stringify(input),
      }).then((r) => parse<ProfileResponse>(r));
    },

    /** Gate helper — apps use this after resolve. */
    meetsAssurance(
      profile: ProfileResponse,
      floor: AssuranceLevel,
    ): boolean {
      const rank = { IAL1: 1, IAL2: 2, IAL3: 3 } as const;
      const level = profile.active_link?.assurance_level;
      if (!level) return false;
      return rank[level] >= rank[floor];
    },
  };
}

export type ProfileClient = ReturnType<typeof createProfileClient>;
