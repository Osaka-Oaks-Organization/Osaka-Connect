import { NextResponse } from 'next/server';
import { resolveAfterLineLogin } from '@/ports/profile';

export const dynamic = 'force-dynamic';

/**
 * BFF: browser sends LINE access token + profile from LIFF.
 * Server verifies token with LINE, then resolves person_id via Profile Service.
 *
 * POST /api/auth/line
 * body: { accessToken, profile: { userId, displayName?, pictureUrl? } }
 */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as {
    accessToken?: string;
    profile?: { userId?: string; displayName?: string; pictureUrl?: string };
  } | null;

  if (!body?.accessToken || !body?.profile?.userId) {
    return NextResponse.json(
      { ok: false, error: 'accessToken and profile.userId required' },
      { status: 400 },
    );
  }

  // Verify access token with LINE (do not trust browser-only userId)
  const verify = await fetch('https://api.line.me/oauth2/v2.1/userinfo', {
    headers: { Authorization: `Bearer ${body.accessToken}` },
  });

  if (!verify.ok) {
    return NextResponse.json(
      { ok: false, error: 'LINE token invalid' },
      { status: 401 },
    );
  }

  const lineUser = (await verify.json()) as { sub?: string; name?: string };
  const userId = lineUser.sub ?? body.profile.userId;

  if (lineUser.sub && lineUser.sub !== body.profile.userId) {
    return NextResponse.json(
      { ok: false, error: 'profile.userId does not match token' },
      { status: 401 },
    );
  }

  try {
    const profile = await resolveAfterLineLogin({
      userId,
      displayName: body.profile.displayName ?? lineUser.name,
      pictureUrl: body.profile.pictureUrl,
    });

    // Session cookie: person_id only (httpOnly). Apps never store LINE sub as PK.
    const res = NextResponse.json({
      ok: true,
      person_id: profile.person_id,
      display_name: profile.display_name,
      locale: profile.locale,
      active_link: profile.active_link,
    });

    res.cookies.set('person_id', profile.person_id, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });

    return res;
  } catch (e) {
    return NextResponse.json(
      {
        ok: false,
        error: e instanceof Error ? e.message : 'resolve failed',
      },
      { status: 502 },
    );
  }
}
