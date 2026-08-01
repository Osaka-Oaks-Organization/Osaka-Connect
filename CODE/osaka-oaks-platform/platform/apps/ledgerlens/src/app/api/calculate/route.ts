import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

type LineIn = {
  flow: 'income' | 'expense' | 'debt';
  amount: number | string;
  frequency?: 'weekly' | 'biweekly' | 'monthly' | 'quarterly' | 'yearly';
  date?: string;
  label?: string;
  category?: string;
  id?: string;
};

/**
 * Python Decimal finance summary for Track & forecast cards.
 * POST { lines, horizonDays? }
 */
export async function POST(req: Request) {
  let body: { lines?: LineIn[]; horizonDays?: number };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const lines = Array.isArray(body.lines) ? body.lines : [];
  const horizonDays = Number(body.horizonDays ?? 90) || 90;

  try {
    const configuredUrl = process.env.CALC_SERVICE_URL?.replace(/\/$/, '');
    const target = configuredUrl
      ? `${configuredUrl}/v1/summary`
      : `${new URL(req.url).origin}/api/python-calculate`;
    const res = await fetch(target, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lines, horizonDays }),
      cache: 'no-store',
    });
    const data = await res.json();
    if (!res.ok) {
      return NextResponse.json(
        { error: data?.detail ?? 'Calc service error' },
        { status: res.status },
      );
    }

    const periods = data.periods ?? {};
    const dti = data.dti ?? {};
    const forecast = data.forecast ?? {};

    return NextResponse.json({
      basis: 'monthly',
      engine: 'python-decimal',
      periods: {
        weekly: periods.weekly,
        monthly: periods.monthly,
        quarterly: periods.quarterly,
        yearly: periods.yearly,
      },
      debtToIncomePct: dti.pct ?? null,
      forecast: {
        days: forecast.horizonDays ?? horizonDays,
        averageDailyNet: forecast.avgDailyNet ?? '0.00',
        projectedNet: forecast.projected ?? '0.00',
      },
    });
  } catch (e) {
    return NextResponse.json(
      {
        error:
          e instanceof Error
            ? `Python calc unreachable: ${e.message}`
            : 'Python calc unreachable',
      },
      { status: 503 },
    );
  }
}
