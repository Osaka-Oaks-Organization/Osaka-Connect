import { NextResponse } from 'next/server';
import { engineAvailable, enginePost } from '@/lib/statement-engine';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(req: Request) {
  if (!(await engineAvailable())) {
    return NextResponse.json(
      { ok: false, error: 'Statement engine is not running. Start it with docker compose --profile engine up' },
      { status: 503 },
    );
  }
  try {
    const body = await req.json();
    const data = await enginePost('/forecast', body);
    return NextResponse.json(data);
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: e instanceof Error ? e.message : 'forecast failed' },
      { status: 502 },
    );
  }
}
