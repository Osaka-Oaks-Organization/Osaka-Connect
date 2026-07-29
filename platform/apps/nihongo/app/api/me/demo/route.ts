import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { PERSON_COOKIE } from '@/lib/session';

export const dynamic = 'force-dynamic';

const DEMO_PERSON = '00000000-0000-4000-8000-00000000demo';

/**
 * POST /api/me/demo — local/dev guest session mapped to a stable person_id
 * so learn/games/curriculum can be tested without LINE.
 * Disabled in production unless ALLOW_DEMO_LOGIN=true.
 */
export async function POST() {
  const allow =
    process.env.NODE_ENV !== 'production' ||
    process.env.ALLOW_DEMO_LOGIN === 'true';

  if (!allow) {
    return NextResponse.json(
      { ok: false, error: 'Demo login disabled' },
      { status: 403 },
    );
  }

  const res = NextResponse.json({
    ok: true,
    signedIn: true,
    person_id: DEMO_PERSON,
    demo: true,
  });

  res.cookies.set(PERSON_COOKIE, DEMO_PERSON, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });

  // touch cookies() so Next tracks mutation in some runtimes
  void cookies();

  return res;
}
