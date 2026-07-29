/**
 * LINE consumer plane — Nihon Quest / LIFF apps / LINE Login.
 * LIFF gives you a LINE userId in the browser; BFF verifies then resolves via Profile Service.
 *
 * IdP class: attach-only / IAL1 (never anchors VeteransConnect IAL2).
 * Use allow_standalone_consumer: true for Nihon Quest–style apps.
 */

export interface LineChannelConfig {
  channelId: string;
  channelSecret: string;
  /** LIFF app id from LINE Developers / `liff-cli app create` */
  liffId?: string;
  /** LINE Login redirect (web OAuth), if not LIFF-only */
  redirectUri?: string;
}

export function lineConfigFromEnv(
  env: NodeJS.ProcessEnv = process.env,
): LineChannelConfig {
  return {
    channelId: required(env, 'LINE_CHANNEL_ID'),
    channelSecret: required(env, 'LINE_CHANNEL_SECRET'),
    liffId: env.LINE_LIFF_ID,
    redirectUri: env.LINE_REDIRECT_URI,
  };
}

export interface MappedLineIdentity {
  idp: 'line';
  external_sub: string;
  assurance_level: 'IAL1';
  aal: 'AAL1';
  verified_email: null;
  given_name: string | null;
  family_name: null;
  display_name: string | null;
  picture_url: string | null;
  locale_hint: 'ja' | 'en' | null;
}

/**
 * Map LIFF `liff.getProfile()` / LINE Login ID token claims to Profile resolve input.
 * `userId` is the stable LINE subject — use as external_sub.
 */
export function mapLineProfile(profile: {
  userId: string;
  displayName?: string;
  pictureUrl?: string;
  statusMessage?: string;
}): MappedLineIdentity {
  return {
    idp: 'line',
    external_sub: profile.userId,
    assurance_level: 'IAL1',
    aal: 'AAL1',
    verified_email: null,
    given_name: profile.displayName ?? null,
    family_name: null,
    display_name: profile.displayName ?? null,
    picture_url: profile.pictureUrl ?? null,
    locale_hint: 'ja',
  };
}

/** LINE Login ID token payload (after verify). */
export function mapLineIdTokenClaims(
  claims: Record<string, unknown>,
): MappedLineIdentity {
  const sub = String(claims.sub ?? '');
  const name = typeof claims.name === 'string' ? claims.name : null;
  const picture = typeof claims.picture === 'string' ? claims.picture : null;
  return {
    idp: 'line',
    external_sub: sub,
    assurance_level: 'IAL1',
    aal: 'AAL1',
    verified_email: null,
    given_name: name,
    family_name: null,
    display_name: name,
    picture_url: picture,
    locale_hint: 'ja',
  };
}

/**
 * Browser → BFF body after LIFF init + getProfile.
 * Server must still verify access token with LINE (GET https://api.line.me/oauth2/v2.1/userinfo)
 * or verify ID token — never trust client-only userId.
 */
export interface LiffSessionPayload {
  accessToken: string;
  idToken?: string;
  profile: {
    userId: string;
    displayName?: string;
    pictureUrl?: string;
  };
}

export function resolveInputFromLineIdentity(
  identity: MappedLineIdentity,
  opts?: { attach_to_person_id?: string },
) {
  return {
    idp: 'line' as const,
    external_sub: identity.external_sub,
    assurance_level: identity.assurance_level,
    aal: identity.aal,
    verified_email: identity.verified_email,
    given_name: identity.given_name,
    family_name: identity.family_name,
    display_name: identity.display_name,
    locale_hint: identity.locale_hint,
    allow_standalone_consumer: !opts?.attach_to_person_id,
    attach_to_person_id: opts?.attach_to_person_id ?? null,
  };
}

/** LINE authorize URL for web Login (non-LIFF). */
export function buildLineAuthorizeUrl(
  config: LineChannelConfig,
  params: { state: string; nonce: string; codeChallenge?: string },
): string {
  if (!config.redirectUri) {
    throw new Error('LINE_REDIRECT_URI required for LINE Login web flow');
  }
  const url = new URL('https://access.line.me/oauth2/v2.1/authorize');
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('client_id', config.channelId);
  url.searchParams.set('redirect_uri', config.redirectUri);
  url.searchParams.set('state', params.state);
  url.searchParams.set('scope', 'profile openid');
  url.searchParams.set('nonce', params.nonce);
  if (params.codeChallenge) {
    url.searchParams.set('code_challenge', params.codeChallenge);
    url.searchParams.set('code_challenge_method', 'S256');
  }
  return url.toString();
}

function required(env: NodeJS.ProcessEnv, key: string): string {
  const v = env[key];
  if (!v) throw new Error(`Missing env ${key}`);
  return v;
}
