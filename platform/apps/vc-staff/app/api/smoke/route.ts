import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  const base = process.env.PROFILE_SERVICE_URL;
  if (!base) {
    return NextResponse.json({ ok: false, error: 'PROFILE_SERVICE_URL unset' }, { status: 503 });
  }
  try {
    const res = await fetch(`${base.replace(/\/$/, '')}/health`, { cache: 'no-store' });
    const body = await res.text();
    return NextResponse.json({ ok: res.ok, profile: body });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: e instanceof Error ? e.message : String(e) },
      { status: 502 },
    );
  }
}
