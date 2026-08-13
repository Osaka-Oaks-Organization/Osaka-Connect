import { NextResponse } from 'next/server';
import { assertMeetsFloor, mapFederalClaims, type FederalIdp } from '@/lib/auth-federal';
import { exchangeAuthorizationCode, getFederalConfig } from '@/infra/oidc';
import { resolveAfterFederalLogin } from '@/ports/profile';
import { upsertMembership } from '@/infra/membership';
import { writeAudit } from '@/infra/audit';
import { SESSION_COOKIE, encodeSession, sessionCookieOptions } from '@/infra/session';

export const dynamic = 'force-dynamic';

/**
 * OIDC callback — code → tokens → mapFederalClaims → Profile /v1/resolve → session(person_id).
 * ADR-0003 D2/D4 + ADR-0004: store person_id only; enforce IAL2/AAL2 floor.
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const err = url.searchParams.get('error');

  if (err) {
    return NextResponse.json(
      { ok: false, error: err, description: url.searchParams.get('error_description') },
      { status: 400 }
    );
  }
  if (!code || !state) {
    return NextResponse.json({ ok: false, error: 'code and state required' }, { status: 400 });
  }

  const cookies = parseCookies(req.headers.get('cookie'));
  if (!cookies.vc_oauth_state || cookies.vc_oauth_state !== state) {
    return NextResponse.json({ ok: false, error: 'state mismatch' }, { status: 400 });
  }

  const idp = (cookies.vc_oauth_idp === 'id_me' ? 'id_me' : 'login_gov') as FederalIdp;
  const verifier = cookies.vc_oauth_verifier;
  if (!verifier) {
    return NextResponse.json({ ok: false, error: 'missing PKCE verifier' }, { status: 400 });
  }

  try {
    const config = getFederalConfig(idp);
    const { claims } = await exchangeAuthorizationCode({
      idp,
      code,
      codeVerifier: verifier,
    });

    if (cookies.vc_oauth_nonce && claims.nonce && claims.nonce !== cookies.vc_oauth_nonce) {
      return NextResponse.json({ ok: false, error: 'nonce mismatch' }, { status: 400 });
    }

    const identity = mapFederalClaims(idp, claims);
    assertMeetsFloor(identity, config);

    // Profile Service may be offline in local Docker — still issue a session for IdP testing
    let profile;
    try {
      profile = await resolveAfterFederalLogin({
        idp: identity.idp,
        external_sub: identity.external_sub,
        assurance_level: identity.assurance_level,
        aal: identity.aal,
        verified_email: identity.verified_email,
        given_name: identity.given_name,
        family_name: identity.family_name,
        display_name: identity.display_name,
      });
    } catch {
      const now = new Date().toISOString();
      profile = {
        person_id: `local:${identity.idp}:${identity.external_sub}`,
        status: 'active' as const,
        display_name: identity.display_name,
        given_name: identity.given_name,
        family_name: identity.family_name,
        locale: 'en' as const,
        avatar_uri: null,
        timezone: null,
        prefs: {},
        updated_at: now,
        active_link: {
          idp: identity.idp,
          external_sub: identity.external_sub,
          plane: 'citizen',
          assurance_level: identity.assurance_level,
          aal: identity.aal,
          is_anchor: true,
        },
        grants: [{ app_id: 'veterans', roles: ['user'], org_id: null }],
      };
    }

    try {
      await upsertMembership({
        personId: profile.person_id,
        roles: ['user'],
        email: identity.verified_email,
        displayName: profile.display_name,
      });
    } catch {
      // DB optional for local IdP smoke tests
    }
    try {
      await writeAudit({
        personId: profile.person_id,
        action: 'auth.login',
        resource: 'session',
        after: { idp: identity.idp, plane: 'citizen' },
        userAgent: req.headers.get('user-agent'),
      });
    } catch {
      // ignore
    }

    const token = await encodeSession({
      person_id: profile.person_id,
      idp: identity.idp,
      plane: 'citizen',
      assurance_level: profile.active_link?.assurance_level ?? identity.assurance_level,
      aal: profile.active_link?.aal ?? identity.aal,
      display_name: profile.display_name,
      verified_email: identity.verified_email,
      roles: ['user'],
    });

    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3003';
    const res = NextResponse.redirect(`${appUrl}/dashboard`);
    res.cookies.set(SESSION_COOKIE, token, sessionCookieOptions());
    clearOauthCookies(res);
    return res;
  } catch (e) {
    return NextResponse.json(
      {
        ok: false,
        error: e instanceof Error ? e.message : String(e),
      },
      { status: 502 }
    );
  }
}

function parseCookies(header: string | null): Record<string, string> {
  if (!header) return {};
  return Object.fromEntries(
    header.split(';').map((p) => {
      const [k, ...rest] = p.trim().split('=');
      return [k, decodeURIComponent(rest.join('=') ?? '')];
    })
  );
}

function clearOauthCookies(res: NextResponse) {
  for (const name of ['vc_oauth_idp', 'vc_oauth_state', 'vc_oauth_nonce', 'vc_oauth_verifier']) {
    res.cookies.set(name, '', { path: '/', maxAge: 0 });
  }
}
