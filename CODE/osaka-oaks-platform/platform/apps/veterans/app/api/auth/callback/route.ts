import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/**
 * OIDC callback stub — exchange code, call Profile /v1/resolve, set session.
 * Query: ?code=&state=
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get('code');
  if (!code) {
    return NextResponse.json({ ok: false, error: 'code required' }, { status: 400 });
  }
  return NextResponse.json({
    ok: false,
    error: 'Auth callback not fully wired — exchange code → Profile resolve next.',
    received: { code: code.slice(0, 8) + '…' },
  });
}
