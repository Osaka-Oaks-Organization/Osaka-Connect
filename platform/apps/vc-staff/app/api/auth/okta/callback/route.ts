import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/** Okta OIDC callback stub → Profile resolve → redirect /dashboard */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get('code');
  if (!code) {
    return NextResponse.redirect(new URL('/auth/callback?error=missing_code', url.origin));
  }
  return NextResponse.redirect(
    new URL(`/auth/callback?person_id=pending&code=${encodeURIComponent(code.slice(0, 8))}`, url.origin),
  );
}
