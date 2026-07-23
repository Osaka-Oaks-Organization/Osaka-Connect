import { NextResponse } from 'next/server';
import { createProfileClient } from '@platform/profile-client';

export const dynamic = 'force-dynamic';

/** Preview smoke: resolve a fake LINE identity against Profile Service. */
export async function GET() {
  const baseUrl =
    process.env.PROFILE_SERVICE_URL ||
    process.env.NEXT_PUBLIC_PROFILE_SERVICE_URL;
  if (!baseUrl) {
    return NextResponse.json(
      {
        ok: false,
        error:
          'PROFILE_SERVICE_URL unset (also checked NEXT_PUBLIC_PROFILE_SERVICE_URL)',
      },
      { status: 500 },
    );
  }

  const client = createProfileClient({
    baseUrl,
    token: process.env.PROFILE_SERVICE_TOKEN,
  });

  try {
    const health = await fetch(`${baseUrl.replace(/\/$/, '')}/health`).then((r) =>
      r.json(),
    );
    const profile = await client.resolve({
      idp: 'line',
      external_sub: `smoke-line-${Date.now()}`,
      assurance_level: 'IAL1',
      display_name: 'Smoke LINE User',
      locale_hint: 'ja',
      allow_standalone_consumer: true,
    });

    return NextResponse.json({
      ok: true,
      health,
      person_id: profile.person_id,
      active_link: profile.active_link,
      firebase_project: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? null,
    });
  } catch (e) {
    return NextResponse.json(
      {
        ok: false,
        error: e instanceof Error ? e.message : String(e),
      },
      { status: 502 },
    );
  }
}
