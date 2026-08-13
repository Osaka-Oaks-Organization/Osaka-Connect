import { NextResponse } from 'next/server';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { mapOktaClaims, oktaConfigFromEnv } from '@/lib/auth-okta';
import { normalizeRoles } from '@/lib/rbac';
import { resolveAfterFederalLogin } from '@/ports/profile';
import { upsertMembership } from '@/infra/membership';
import { writeAudit } from '@/infra/audit';
import { SESSION_COOKIE, encodeSession, sessionCookieOptions } from '@/infra/session';

export const dynamic = 'force-dynamic';

/**
 * Okta callback → Profile resolve (idp: okta) → session with roles.
 * Workforce plane — staff/admin; citizen veterans use Login.gov/ID.me.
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
  if (cookies.vc_oauth_idp !== 'okta') {
    return NextResponse.json({ ok: false, error: 'expected okta idp cookie' }, { status: 400 });
  }
  const verifier = cookies.vc_oauth_verifier;
  if (!verifier) {
    return NextResponse.json({ ok: false, error: 'missing PKCE verifier' }, { status: 400 });
  }

  try {
    const config = oktaConfigFromEnv();
    const body = new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: config.redirectUri,
      client_id: config.clientId,
      code_verifier: verifier,
    });
    if (config.clientSecret) body.set('client_secret', config.clientSecret);

    const tokenRes = await fetch(`${config.issuer.replace(/\/$/, '')}/v1/token`, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body,
    });
    const tokenJson = (await tokenRes.json()) as {
      id_token?: string;
      error?: string;
      error_description?: string;
    };
    if (!tokenRes.ok || !tokenJson.id_token) {
      throw new Error(tokenJson.error_description ?? tokenJson.error ?? 'token exchange failed');
    }

    const issuerBase = config.issuer.replace(/\/$/, '');
    const authorizeIssuer = (config.authorizeBase ?? config.issuer).replace(/\/$/, '');
    const orgUrlBase = config.orgUrl.replace(/\/$/, '');
    // Custom-domain auth servers may mint iss as either org, custom domain, or default server.
    const issuerCandidates = Array.from(
      new Set([
        issuerBase,
        authorizeIssuer,
        orgUrlBase,
        `${issuerBase}/`,
        `${authorizeIssuer}/`,
        `${orgUrlBase}/`,
        'https://login.osakaoaks.org/oauth2/default',
        'https://login.osakaoaks.org/oauth2/default/',
        'https://integrator-6797994.okta.com/oauth2/default',
        'https://integrator-6797994.okta.com/oauth2/default/',
        'https://login.osakaoaks.org',
        'https://login.osakaoaks.org/',
        'https://integrator-6797994.okta.com',
        'https://integrator-6797994.okta.com/',
      ])
    );

    const JWKS = createRemoteJWKSet(new URL(`${issuerBase}/v1/keys`));
    const { payload } = await jwtVerify(tokenJson.id_token, JWKS, {
      issuer: issuerCandidates,
      audience: config.clientId,
    });

    if (cookies.vc_oauth_nonce && payload.nonce && payload.nonce !== cookies.vc_oauth_nonce) {
      return NextResponse.json({ ok: false, error: 'nonce mismatch' }, { status: 400 });
    }

    const identity = mapOktaClaims(payload as Record<string, unknown>);
    const roles = normalizeRoles(identity.groups);

    const profile = await resolveAfterFederalLogin({
      idp: 'okta',
      external_sub: identity.external_sub,
      assurance_level: identity.assurance_level,
      aal: identity.aal,
      verified_email: identity.verified_email,
      given_name: identity.given_name,
      family_name: identity.family_name,
      display_name: identity.display_name,
      allow_standalone_consumer: true,
    });

    await upsertMembership({
      personId: profile.person_id,
      roles,
      email: identity.verified_email,
      displayName: identity.display_name,
    });
    await writeAudit({
      personId: profile.person_id,
      action: 'auth.login',
      resource: 'session',
      after: { idp: 'okta', plane: 'workforce', roles },
      userAgent: req.headers.get('user-agent'),
    });

    const token = await encodeSession({
      person_id: profile.person_id,
      idp: 'okta',
      plane: 'workforce',
      assurance_level: identity.assurance_level,
      aal: identity.aal,
      display_name: profile.display_name ?? identity.display_name,
      verified_email: identity.verified_email,
      roles,
    });

    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3003';

    // Honor returnTo from cookie (stored during login initiation)
    const returnTo = cookies.vc_oauth_returnTo;
    const isSafePath = returnTo && /^\/(?!\/)/.test(returnTo);

    // Determine landing page based on role and config
    // Set OKTA_EXTERNAL_REDIRECT=true to send workforce users to Okta dashboard
    // Otherwise they land on internal workforce portal
    const useExternalOkta = process.env.OKTA_EXTERNAL_REDIRECT === 'true';
    const isWorkforce = roles.includes('admin') || roles.includes('staff');

    let defaultLanding: string;
    if (isWorkforce && useExternalOkta) {
      // External Okta dashboard via bridge page
      const oktaDashboardUrl = 'https://login.osakaoaks.org/app/UserHome?fromAdmin=true';
      defaultLanding = `${appUrl}/okta-dashboard?redirect=${encodeURIComponent(oktaDashboardUrl)}`;
    } else if (isWorkforce) {
      // Internal workforce portal
      defaultLanding = `${appUrl}/workforce`;
    } else {
      // Regular users (veterans/citizens)
      defaultLanding = `${appUrl}/dashboard`;
    }

    const destination = isSafePath ? `${appUrl}${returnTo}` : defaultLanding;
    const res = NextResponse.redirect(destination);
    res.cookies.set(SESSION_COOKIE, token, sessionCookieOptions());
    for (const name of [
      'vc_oauth_idp',
      'vc_oauth_state',
      'vc_oauth_nonce',
      'vc_oauth_verifier',
      'vc_oauth_returnTo',
    ]) {
      res.cookies.set(name, '', { path: '/', maxAge: 0 });
    }
    return res;
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: e instanceof Error ? e.message : String(e) },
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
