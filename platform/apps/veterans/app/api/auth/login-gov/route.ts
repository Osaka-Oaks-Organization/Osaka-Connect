import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/** Stub — redirect to Login.gov OIDC when credentials are configured. */
export async function GET() {
  const authUrl = process.env.LOGIN_GOV_AUTHORIZATION_URL;
  if (!authUrl) {
    return NextResponse.json(
      {
        ok: false,
        error:
          'LOGIN_GOV_AUTHORIZATION_URL unset. Configure Federal IdP OIDC to enable sign-in.',
      },
      { status: 503 },
    );
  }
  return NextResponse.redirect(authUrl);
}
