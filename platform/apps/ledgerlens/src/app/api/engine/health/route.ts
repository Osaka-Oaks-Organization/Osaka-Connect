import { NextResponse } from 'next/server';
import { ENGINE_URL, engineAvailable } from '@/lib/statement-engine';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET() {
  const up = await engineAvailable();
  return NextResponse.json({
    ok: true,
    engine: up,
    url: ENGINE_URL,
  });
}
