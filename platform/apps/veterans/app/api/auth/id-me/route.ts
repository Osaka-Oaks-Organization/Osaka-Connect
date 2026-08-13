import { NextResponse } from 'next/server';
import { buildAuthorizationUrl } from '@/lib/auth-federal';
import { getIdMeConfig, pkcePair, randomState } from '@/infra/oidc';
import {
  hasIdMeCredentials,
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

/** Start ID.me OIDC (IAL2) — Authorization Code + PKCE. */
export async function GET(req: Request) {
  if (!hasIdMeCredentials()) {
    return missingIdpResponse(req, {
      plane: 'citizen',
      idp: 'id_me',
      error: 'ID_ME_CLIENT_ID (or IDME_CLIENT_ID) is unset',
      hint: 'Set ID_ME_CLIENT_ID and ID_ME_REDIRECT_URI (see .env.example).',
    });
  }

  try {
    const config = getIdMeConfig();
    const { verifier, challenge } = pkcePair();
    const state = randomState();
    const nonce = randomState();

    const url = buildAuthorizationUrl(config, {
      state,
      nonce,
      codeChallenge: challenge,
    });

    const res = NextResponse.redirect(url);
    res.cookies.set('vc_oauth_idp', 'id_me', COOKIE);
    res.cookies.set('vc_oauth_state', state, COOKIE);
    res.cookies.set('vc_oauth_nonce', nonce, COOKIE);
    res.cookies.set('vc_oauth_verifier', verifier, COOKIE);
    return res;
  } catch (e) {
    if (isDevAuthAllowed()) {
      return redirectToDevLogin(req, { plane: 'citizen', idp: 'id_me' });
    }
    return missingIdpResponse(req, {
      plane: 'citizen',
      idp: 'id_me',
      error: e instanceof Error ? e.message : String(e),
      hint: 'Set ID_ME_CLIENT_ID and ID_ME_REDIRECT_URI (see .env.example).',
    });
  }
}
