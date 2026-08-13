import { NextResponse } from 'next/server';
import { buildAuthorizationUrl } from '@/lib/auth-federal';
import { getLoginGovConfig, pkcePair, randomState } from '@/infra/oidc';
import {
  hasLoginGovCredentials,
  isDevAuthAllowed,
  missingIdpResponse,
  redirectToDevLogin,
} from '@/lib/auth-dev';

export const dynamic = 'force-dynamic';

const COOKIE = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/',
  maxAge: 600,
};

/** Start Login.gov OIDC (IAL2) — Authorization Code + PKCE. */
export async function GET(req: Request) {
  if (!hasLoginGovCredentials()) {
    return missingIdpResponse(req, {
      plane: 'citizen',
      idp: 'login_gov',
      error: 'LOGIN_GOV_CLIENT_ID (or LOGINGOV_CLIENT_ID) is unset',
      hint: 'Set LOGIN_GOV_CLIENT_ID and LOGIN_GOV_REDIRECT_URI (see .env.example).',
      docs: 'docs/LOGIN_GOV_INTEGRATION_2026.md',
    });
  }

  try {
    const config = getLoginGovConfig();
    const { verifier, challenge } = pkcePair();
    const state = randomState();
    const nonce = randomState();

    const url = buildAuthorizationUrl(config, {
      state,
      nonce,
      codeChallenge: challenge,
    });

    const res = NextResponse.redirect(url);
    res.cookies.set('vc_oauth_idp', 'login_gov', COOKIE);
    res.cookies.set('vc_oauth_state', state, COOKIE);
    res.cookies.set('vc_oauth_nonce', nonce, COOKIE);
    res.cookies.set('vc_oauth_verifier', verifier, COOKIE);
    return res;
  } catch (e) {
    if (isDevAuthAllowed()) {
      return redirectToDevLogin(req, { plane: 'citizen', idp: 'login_gov' });
    }
    return missingIdpResponse(req, {
      plane: 'citizen',
      idp: 'login_gov',
      error: e instanceof Error ? e.message : String(e),
      hint: 'Set LOGIN_GOV_CLIENT_ID and LOGIN_GOV_REDIRECT_URI (see .env.example).',
      docs: 'docs/LOGIN_GOV_INTEGRATION_2026.md',
    });
  }
}
