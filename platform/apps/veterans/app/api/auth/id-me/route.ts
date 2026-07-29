import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/** Stub — ID.me OIDC entry. */
export async function GET() {
  const authUrl = process.env.ID_ME_AUTHORIZATION_URL;
  if (!authUrl) {
    return NextResponse.json(
      {
        ok: false,
        error: 'ID_ME_AUTHORIZATION_URL unset.',
      },
      { status: 503 },
    );
  }
  return NextResponse.redirect(authUrl);
}
