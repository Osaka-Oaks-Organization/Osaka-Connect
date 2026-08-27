import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getProfileClient } from '@/infra/profile';
import { ProfileClientError } from '@platform/profile-client';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const profile = await getProfileClient().getProfile(session.user.id);
    return NextResponse.json({
      ok: true,
      profile,
      session: {
        id: session.user.id,
        email: session.user.email,
        roles: session.user.roles,
        isDemo: session.user.isDemo,
      },
    });
  } catch (error) {
    const status = error instanceof ProfileClientError ? error.status : 502;
    return NextResponse.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : 'profile fetch failed',
        session: {
          id: session.user.id,
          email: session.user.email,
          name: session.user.name,
          givenName: session.user.givenName,
          familyName: session.user.familyName,
          roles: session.user.roles,
          oktaSub: session.user.oktaSub,
          isDemo: session.user.isDemo,
        },
      },
      { status: status === 404 ? 404 : 502 },
    );
  }
}

export async function PATCH(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  const body = (await req.json()) as {
    display_name?: string | null;
    given_name?: string | null;
    family_name?: string | null;
    locale?: 'en' | 'ja';
    timezone?: string | null;
  };

  try {
    const profile = await getProfileClient().patchProfile(session.user.id, {
      display_name: body.display_name,
      given_name: body.given_name,
      family_name: body.family_name,
      locale: body.locale,
      timezone: body.timezone,
    });
    return NextResponse.json({ ok: true, profile });
  } catch (error) {
    const status = error instanceof ProfileClientError ? error.status : 502;
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : 'profile save failed' },
      { status: status >= 400 && status < 600 ? status : 502 },
    );
  }
}
