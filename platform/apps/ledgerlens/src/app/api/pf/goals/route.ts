import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { createGoal, isMissingRelation, listAccounts, listGoals } from '@/lib/pf-db';
import { goalProgress } from '@/domain/pf/net-worth';

export const dynamic = 'force-dynamic';

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const [goals, accounts] = await Promise.all([
      listGoals(session.user.id),
      listAccounts(session.user.id),
    ]);
    const byId = Object.fromEntries(accounts.map((a) => [a.id, a]));
    const items = (goals as Array<Record<string, unknown>>).map((g) => {
      const acct = g.account_id ? byId[String(g.account_id)] : undefined;
      const current = acct ? Number(acct.current_bal) : 0;
      return {
        ...g,
        progress: goalProgress({
          targetAmount: Number(g.target_amount),
          currentBalance: current,
          targetDate: String(g.target_date).slice(0, 10),
        }),
      };
    });
    return NextResponse.json({ ok: true, goals: items, accounts });
  } catch (err) {
    if (isMissingRelation(err)) {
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
