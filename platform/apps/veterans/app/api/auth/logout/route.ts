import { NextResponse } from 'next/server';
import { endSession, getSession } from '@/lib/auth/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Clears the local session, then hands off to the IdP's end-session endpoint
 * for Okta so the workforce SSO session is dropped too.
 */
export async function GET(request: Request) {
  const session = await getSession();
  await endSession();

  const origin = new URL(request.url).origin;

  if (session?.idp === 'okta' && process.env.OKTA_ISSUER) {
    const logout = new URL(`${process.env.OKTA_ISSUER}/v1/logout`);
    logout.searchParams.set('post_logout_redirect_uri', origin);
    if (process.env.OKTA_CLIENT_ID) {
      logout.searchParams.set('client_id', process.env.OKTA_CLIENT_ID);
    }
    return NextResponse.redirect(logout);
  }

  return NextResponse.redirect(origin);
}

export async function POST(request: Request) {
  return GET(request);
}
