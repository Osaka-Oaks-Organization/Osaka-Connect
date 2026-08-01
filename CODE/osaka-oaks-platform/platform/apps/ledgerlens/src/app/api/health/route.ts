import { NextResponse } from 'next/server';
import { sql } from '@/lib/db';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET() {
  const profileUrl = process.env.PROFILE_SERVICE_URL;

  try {
    const [database, profile] = await Promise.all([
      sql`SELECT 1 AS ok`,
      profileUrl
        ? fetch(`${profileUrl}/health`, { cache: 'no-store' })
        : Promise.resolve(null),
    ]);
    const profileBody = profile?.ok
      ? await profile.json() as { ok?: boolean; service?: string }
      : null;
    const checks = {
      database: database[0]?.ok === 1,
      profile: profileBody?.ok === true && profileBody.service === 'profile',
    };
    const ok = checks.database && checks.profile;

    return NextResponse.json(
      { ok, service: 'ledgerlens', checks },
      { status: ok ? 200 : 503 },
    );
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        service: 'ledgerlens',
        checks: { database: false, profile: false },
        error: error instanceof Error ? error.message : 'Health check failed',
      },
      { status: 503 },
    );
  }
}
