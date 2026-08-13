import { NextResponse } from 'next/server';
import { getProfileClient } from '@/infra/profile';

export const dynamic = 'force-dynamic';

/** Smoke test: resolve a fake Login.gov identity (IAL2) against Profile Service. */
export async function GET() {
  const baseUrl = process.env.PROFILE_SERVICE_URL ?? 'http://127.0.0.1:8787';
  const client = getProfileClient();

  try {
    const health = await fetch(`${baseUrl.replace(/\/$/, '')}/health`).then((r) => r.json());

    const profile = await client.resolve({
      idp: 'login_gov',
      external_sub: `smoke-lg-${Date.now()}`,
      assurance_level: 'IAL2',
      aal: 'AAL2',
      given_name: 'Smoke',
      family_name: 'Veteran',
      display_name: 'Smoke Veteran',
      verified_email: 'smoke.veteran@example.com',
    });

    return NextResponse.json({
      ok: true,
      health,
      person_id: profile.person_id,
      active_link: profile.active_link ?? null,
      ial2: profile.active_link?.assurance_level === 'IAL2',
      grants: profile.grants,
      firebase_project: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? null,
    });
  } catch (e) {
    return NextResponse.json(
      {
        ok: false,
        error: e instanceof Error ? e.message : String(e),
        hint: 'Start Profile Service: cd platform/services/profile && pnpm start',
      },
      { status: 502 }
    );
  }
}
