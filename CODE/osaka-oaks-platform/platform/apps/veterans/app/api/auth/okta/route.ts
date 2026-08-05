import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/**
 * Okta OIDC authorization entry point.
 * Redirects to Okta's /authorize endpoint with required parameters.
 */
export async function GET() {
  const issuer = process.env.OKTA_ISSUER;
  const clientId = process.env.OKTA_CLIENT_ID;
  const redirectUri = process.env.OKTA_REDIRECT_URI;

  if (!issuer || !clientId || !redirectUri) {
    return NextResponse.json(
      {
        ok: false,
        error: 'Okta OIDC not configured. Set OKTA_ISSUER, OKTA_CLIENT_ID, and OKTA_REDIRECT_URI.',
        missing: {
          issuer: !issuer,
          clientId: !clientId,
          redirectUri: !redirectUri,
        },
      },
      { status: 503 },
    );
  }

  const state = crypto.randomUUID();
  const nonce = crypto.randomUUID();

  const authUrl = new URL(`${issuer}/v1/authorize`);
  authUrl.searchParams.set('client_id', clientId);
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('scope', 'openid profile email');
  authUrl.searchParams.set('redirect_uri', redirectUri);
  authUrl.searchParams.set('state', state);
  authUrl.searchParams.set('nonce', nonce);

  return NextResponse.redirect(authUrl.toString());
}
