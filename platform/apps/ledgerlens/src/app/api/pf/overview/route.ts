import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { isMissingRelation, overview } from '@/lib/pf-db';

export const dynamic = 'force-dynamic';

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const data = await overview(session.user.id);
    return NextResponse.json({ ok: true, ...data });
  } catch (err) {
    if (isMissingRelation(err)) {
      return NextResponse.json({
        ok: true,
        missingSchema: true,
        netWorth: 0,
        month: {
          income: 0,
          expense: 0,
          net: 0,
          plannedRecurring: 0,
          projectedExpense: 0,
          projectedNet: 0,
        },
        bars: [],
        recurringCount: 0,
        recurring: [],
        recurringItems: [],
        recurringUpcoming: [],
        recent: [],
        goals: [],
        openTickets: 0,
        accounts: [],
      });
    }
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'overview failed' },
      { status: 500 }
    );
  }
}
