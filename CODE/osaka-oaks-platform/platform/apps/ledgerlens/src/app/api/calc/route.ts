import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const CALC_URL = (
  process.env.CALC_SERVICE_URL ?? 'http://127.0.0.1:8001'
).replace(/\/$/, '');

/**
 * Proxy to the Python Decimal calc service.
 * POST { lines, horizonDays? } → period totals, DTI, forecast
 */
export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON' }, { status: 400 });
  }

  try {
    const res = await fetch(`${CALC_URL}/v1/summary`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      cache: 'no-store',
    });
    const data = await res.json();
    if (!res.ok) {
      return NextResponse.json(
        { ok: false, error: data?.detail ?? 'Calc service error', data },
        { status: res.status },
      );
    }
    return NextResponse.json({ ok: true, engine: 'python-decimal', ...data });
  } catch (e) {
    return NextResponse.json(
      {
        ok: false,
        error:
          e instanceof Error
            ? `Calc service unreachable: ${e.message}`
            : 'Calc service unreachable',
      },
      { status: 503 },
    );
  }
}
