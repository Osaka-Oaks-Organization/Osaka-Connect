import { NextResponse } from 'next/server';
import { getProfileClient } from '@/infra/profile';
import { getPersonIdFromCookies, PERSON_COOKIE } from '@/lib/session';
import { getProgress } from '@/infra/progress-store';

export const dynamic = 'force-dynamic';

/**
 * GET /api/me — current learner session + profile + progress snapshot.
 * Auth: httpOnly person_id cookie from LINE BFF.
 */
export async function GET() {
  const personId = getPersonIdFromCookies();
  if (!personId) {
    return NextResponse.json({
      ok: true,
      signedIn: false,
      person_id: null,
      profile: null,
      progress: null,
    });
  }

  try {
    const [profile, progress] = await Promise.all([
      getProfileClient().getProfile(personId).catch(() => null),
      getProgress(personId),
    ]);

    return NextResponse.json({
      ok: true,
      signedIn: true,
      person_id: personId,
      profile: profile
        ? {
            person_id: profile.person_id,
            display_name: profile.display_name,
            locale: profile.locale,
            avatar_uri: profile.avatar_uri,
            prefs: profile.prefs,
            active_link: profile.active_link,
          }
        : { person_id: personId },
      progress,
    });
  } catch (e) {
    return NextResponse.json(
      {
        ok: false,
        error: e instanceof Error ? e.message : 'me failed',
      },
      { status: 502 },
    );
  }
}

/**
 * DELETE /api/me — sign out (clear person_id cookie).
 */
export async function DELETE() {
  const res = NextResponse.json({ ok: true, signedIn: false });
  res.cookies.set(PERSON_COOKIE, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  });
  return res;
}
