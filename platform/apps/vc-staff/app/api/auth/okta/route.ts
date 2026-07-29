import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  const authUrl = process.env.OKTA_AUTHORIZATION_URL;
  if (!authUrl) {
    return NextResponse.json(
      {
        ok: false,
        error: 'OKTA_AUTHORIZATION_URL unset. Configure Okta OIDC for workforce login.',
      },
      { status: 503 },
    );
  }
  return NextResponse.redirect(authUrl);
}
