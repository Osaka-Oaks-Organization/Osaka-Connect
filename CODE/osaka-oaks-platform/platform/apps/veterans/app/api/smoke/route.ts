import { NextResponse } from 'next/server';
import { createProfileClient } from '@platform/profile-client';

export const dynamic = 'force-dynamic';

/** Preview smoke: resolve a fake Login.gov identity (IAL2). */
export async function GET() {
  const baseUrl = process.env.PROFILE_SERVICE_URL;
  if (!baseUrl) {
    return NextResponse.json(
      { ok: false, error: 'PROFILE_SERVICE_URL unset' },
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
      idp: 'login_gov',
      external_sub: `smoke-lg-${Date.now()}`,
      assurance_level: 'IAL2',
      aal: 'AAL2',
      display_name: 'Smoke Veteran',
      given_name: 'Smoke',
      family_name: 'Veteran',
      verified_email: 'smoke.veteran@example.com',
    });

    return NextResponse.json({
      ok: true,
      health,
      person_id: profile.person_id,
      active_link: profile.active_link,
      ial2: profile.active_link?.assurance_level === 'IAL2',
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
