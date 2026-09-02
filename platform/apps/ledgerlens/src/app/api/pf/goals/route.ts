import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { createGoal, isMissingRelation, listAccounts } from '@/lib/pf-db';
import { enrichGoals, isMissingColumn } from '@/lib/pf-insights';
import { centsToDollars } from '@/domain/insights/cents';

export const dynamic = 'force-dynamic';

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const [goals, accounts] = await Promise.all([
      enrichGoals(session.user.id),
      listAccounts(session.user.id),
    ]);
    const items = goals.map((g) => ({
      ...g,
      progress: {
        ratio:
          g.target_cents > 0 ? g.projection.savedCents / g.target_cents : 0,
        remaining: centsToDollars(g.projection.remainingCents),
        currentBalance: centsToDollars(g.projection.savedCents),
        requiredMonthly: centsToDollars(g.projection.requiredMonthlyCents),
        monthsRemaining: g.projection.monthsRemaining,
        status: g.projection.status,
      },
    }));
    return NextResponse.json({ ok: true, goals: items, accounts });
  } catch (err) {
    if (isMissingRelation(err) || isMissingColumn(err)) {
      return NextResponse.json({ ok: true, missingSchema: true, goals: [], accounts: [] });
    }
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'goals failed' },
      { status: 500 },
    );
  }
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }
  const body = (await req.json()) as {
    name?: string;
    target_amount?: number;
    target_date?: string;
    account_id?: string;
  };
  if (!body.name || body.target_amount == null || !body.target_date) {
    return NextResponse.json({ ok: false, error: 'name, target_amount, target_date required' }, { status: 400 });
  }
  const goal = await createGoal(session.user.id, {
    name: body.name,
    target_amount: Number(body.target_amount),
    target_date: body.target_date,
    account_id: body.account_id,
  });
  return NextResponse.json({ ok: true, goal });
}
