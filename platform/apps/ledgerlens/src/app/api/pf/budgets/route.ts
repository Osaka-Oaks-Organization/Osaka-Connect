import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { isMissingRelation, listBudgets, listTransactions, upsertBudget } from '@/lib/pf-db';
import { evaluateBudget, type BudgetModel } from '@/domain/pf/budget';

export const dynamic = 'force-dynamic';

function monthStart(): string {
  const n = new Date();
  return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-01`;
}

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }
  const month = monthStart();
  try {
    const [budgets, txns] = await Promise.all([
      listBudgets(session.user.id, month),
      listTransactions(session.user.id, 500),
    ]);
    const spent: Record<string, number> = {};
    for (const t of txns) {
      if (String(t.posted_date).slice(0, 7) !== month.slice(0, 7)) continue;
      if (t.is_transfer || Number(t.amount) >= 0) continue;
      spent[t.category_slug] = (spent[t.category_slug] ?? 0) + Math.abs(Number(t.amount));
    }
    const model = ((budgets[0]?.model as BudgetModel) || 'forecast') as BudgetModel;
    const bars = evaluateBudget(
      model,
      (budgets as Array<Record<string, unknown>>).map((b) => ({
        categorySlug: String(b.category_slug),
        assigned: Number(b.assigned),
        spent: spent[String(b.category_slug)] ?? 0,
        rolledIn: Number(b.rolled_in ?? 0),
      })),
    );
    return NextResponse.json({ ok: true, month, model, bars, budgets });
  } catch (err) {
    if (isMissingRelation(err)) {
      return NextResponse.json({ ok: true, missingSchema: true, month, bars: [], model: 'forecast' });
    }
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'budget failed' },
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
    category_slug?: string;
    assigned?: number;
    model?: BudgetModel;
  };
  if (!body.category_slug || body.assigned == null) {
    return NextResponse.json({ ok: false, error: 'category_slug and assigned required' }, { status: 400 });
  }
  const row = await upsertBudget(session.user.id, {
    category_slug: body.category_slug,
    assigned: Number(body.assigned),
    model: body.model ?? 'forecast',
    month: monthStart(),
  });
  return NextResponse.json({ ok: true, budget: row });
}
