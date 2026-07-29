import { NextResponse } from 'next/server';
import { resolveAfterLineLogin } from '@/ports/profile';

export const dynamic = 'force-dynamic';

/**
 * LINE Login OAuth callback (Pacific Bridge Login channel 2010571572).
 * Matches console Callback URL:
 *   https://nihonpractice-z5ms.vercel.app/api/auth/line/callback
 *
 * Env: LINE_CHANNEL_ID, LINE_CHANNEL_SECRET, LINE_REDIRECT_URI, PROFILE_SERVICE_*
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get('code');
  const error = url.searchParams.get('error');
  const state = url.searchParams.get('state');

  if (error) {
    return NextResponse.redirect(
      new URL(`/?line_error=${encodeURIComponent(error)}`, url.origin),
    );
  }
  if (!code) {
    return NextResponse.json({ ok: false, error: 'missing code' }, { status: 400 });
  }

  const channelId = process.env.LINE_CHANNEL_ID;
  const channelSecret = process.env.LINE_CHANNEL_SECRET;
  const redirectUri =
    process.env.LINE_REDIRECT_URI ??
    `${url.origin}/api/auth/line/callback`;

  if (!channelId || !channelSecret) {
    return NextResponse.json(
      { ok: false, error: 'LINE_CHANNEL_ID / LINE_CHANNEL_SECRET unset' },
      { status: 500 },
    );
  }

  const tokenRes = await fetch('https://api.line.me/oauth2/v2.1/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: redirectUri,
      client_id: channelId,
      client_secret: channelSecret,
    }),
  });

  if (!tokenRes.ok) {
    const detail = await tokenRes.text();
    console.error('[line-callback] token exchange failed', detail);
    return NextResponse.redirect(new URL('/?line_error=token', url.origin));
  }

  const tokens = (await tokenRes.json()) as {
    access_token: string;
    id_token?: string;
  };

  const userinfoRes = await fetch('https://api.line.me/oauth2/v2.1/userinfo', {
    headers: { Authorization: `Bearer ${tokens.access_token}` },
  });
  if (!userinfoRes.ok) {
    return NextResponse.redirect(new URL('/?line_error=userinfo', url.origin));
  }

  const user = (await userinfoRes.json()) as {
    sub: string;
    name?: string;
    picture?: string;
  };

  try {
    const profile = await resolveAfterLineLogin({
      userId: user.sub,
      displayName: user.name,
      pictureUrl: user.picture,
    });

    const res = NextResponse.redirect(new URL('/?line=ok', url.origin));
    res.cookies.set('person_id', profile.person_id, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });
    if (state) {
      res.cookies.set('oauth_state', state, { httpOnly: true, path: '/', maxAge: 60 });
    }
    return res;
  } catch (e) {
    console.error('[line-callback] profile resolve failed', e);
    return NextResponse.redirect(new URL('/?line_error=profile', url.origin));
  }
}
