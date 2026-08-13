import { NextResponse } from 'next/server';
import { buildOktaAuthorizeUrl, oktaConfigFromEnv } from '@/lib/auth-okta';
import { pkcePair, randomState } from '@/infra/oidc';
import { isDevAuthAllowed, redirectToDevLogin } from '@/lib/auth-dev';

export const dynamic = 'force-dynamic';

const COOKIE = {
  httpOnly: true,
  // Allow cookies on localhost even in production mode for Docker
  secure:
    process.env.NODE_ENV === 'production' &&
    !process.env.NEXT_PUBLIC_APP_URL?.includes('localhost'),
  sameSite: 'lax' as const,
  path: '/',
  maxAge: 600,
};

/** Start Okta workforce OIDC (staff / admin) — Auth Code + PKCE. */
export async function GET(req: Request) {
  try {
    const config = oktaConfigFromEnv();
    const { verifier, challenge } = pkcePair();
    const state = randomState();
    const nonce = randomState();
    const url = buildOktaAuthorizeUrl(config, {
      state,
      nonce,
      codeChallenge: challenge,
    });

    // Capture returnTo for post-login redirect
    const reqUrl = new URL(req.url);
    const returnTo = reqUrl.searchParams.get('returnTo');

    const res = NextResponse.redirect(url);
    res.cookies.set('vc_oauth_idp', 'okta', COOKIE);
    res.cookies.set('vc_oauth_state', state, COOKIE);
    res.cookies.set('vc_oauth_nonce', nonce, COOKIE);
    res.cookies.set('vc_oauth_verifier', verifier, COOKIE);
    if (returnTo && /^\/(?!\/)/.test(returnTo)) {
      res.cookies.set('vc_oauth_returnTo', returnTo, COOKIE);
    }
    return res;
  } catch (e) {
    if (isDevAuthAllowed()) {
      return redirectToDevLogin(req, { plane: 'workforce' });
    }
    return NextResponse.json(
      {
        ok: false,
        error: e instanceof Error ? e.message : String(e),
        hint: 'Set OKTA_ORG_URL, OKTA_CLIENT_ID, OKTA_CLIENT_SECRET (see docs/OKTA_DEVELOPER_SETUP.md). Or set ALLOW_DEV_AUTH=true for local /api/auth/dev-login.',
      },
      { status: 503 }
    );
  }
}
