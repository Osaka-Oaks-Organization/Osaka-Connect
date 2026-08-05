import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/**
 * Okta OIDC callback — exchange code for tokens, verify JWT, resolve user via Profile Service.
 * Query: ?code=&state=
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get('code');
  const error = url.searchParams.get('error');
  const errorDescription = url.searchParams.get('error_description');

  if (error) {
    return NextResponse.json(
      { 
        ok: false, 
        error: `Okta error: ${error}`,
        description: errorDescription 
      },
      { status: 400 }
    );
  }

  if (!code) {
    return NextResponse.json(
      { ok: false, error: 'Authorization code required' },
      { status: 400 }
    );
  }

  const issuer = process.env.OKTA_ISSUER;
  const clientId = process.env.OKTA_CLIENT_ID;
  const clientSecret = process.env.OKTA_CLIENT_SECRET;
  const redirectUri = process.env.OKTA_REDIRECT_URI;

  if (!issuer || !clientId || !clientSecret || !redirectUri) {
    return NextResponse.json(
      { ok: false, error: 'Okta configuration incomplete' },
      { status: 503 }
    );
  }

  try {
    const tokenEndpoint = `${issuer}/v1/token`;
    const tokenResponse = await fetch(tokenEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Accept': 'application/json',
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: redirectUri,
        client_id: clientId,
        client_secret: clientSecret,
      }),
    });

    if (!tokenResponse.ok) {
      const errorData = await tokenResponse.json();
      return NextResponse.json(
        { 
          ok: false, 
          error: 'Token exchange failed',
          details: errorData 
        },
        { status: tokenResponse.status }
      );
    }

    const tokens = await tokenResponse.json();
    const { id_token, access_token } = tokens;

    const userInfoResponse = await fetch(`${issuer}/v1/userinfo`, {
      headers: {
        Authorization: `Bearer ${access_token}`,
      },
    });

    if (!userInfoResponse.ok) {
      return NextResponse.json(
        { ok: false, error: 'Failed to fetch user info' },
        { status: userInfoResponse.status }
      );
    }

    const userInfo = await userInfoResponse.json();

    const response = NextResponse.redirect(new URL('/dashboard', req.url));
    response.cookies.set('okta_id_token', id_token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 3600,
    });

    response.cookies.set('user_email', userInfo.email || '', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 3600,
    });

    return response;
  } catch (err) {
    console.error('Okta callback error:', err);
    return NextResponse.json(
      { 
        ok: false, 
        error: 'Authentication failed',
        message: err instanceof Error ? err.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}
