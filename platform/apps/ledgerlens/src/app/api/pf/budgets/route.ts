import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import {
  isMissingColumn,
  isMissingRelation,
  listBudgets,
  listRecurringExpenses,
  listTransactions,
  upsertBudget,
  type PfRecurringExpense,
} from '@/lib/pf-db';
import { evaluateBudget, type BudgetModel } from '@/domain/pf/budget';
import { projectRecurringExpenses } from '@/domain/pf/subscriptions';

export const dynamic = 'force-dynamic';

function monthWindow(now = new Date()) {
  const start = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  const end = `${monthEnd.getFullYear()}-${String(monthEnd.getMonth() + 1).padStart(2, '0')}-${String(monthEnd.getDate()).padStart(2, '0')}`;
  return { start, end };
}

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }
  const { start: month, end: monthEnd } = monthWindow();
  try {
    const [budgets, txns] = await Promise.all([
      listBudgets(session.user.id, month),
      listTransactions(session.user.id, 500),
    ]);
    let recurring: PfRecurringExpense[] = [];
    try {
      recurring = await listRecurringExpenses(session.user.id);
    } catch (err) {
      if (!isMissingRelation(err) && !isMissingColumn(err)) throw err;
    }
    const spent: Record<string, number> = {};
    for (const t of txns) {
      if (String(t.posted_date).slice(0, 7) !== month.slice(0, 7)) continue;
      if (t.is_transfer || Number(t.amount) >= 0) continue;
      spent[t.category_slug] = (spent[t.category_slug] ?? 0) + Math.abs(Number(t.amount));
    }
    const projectedRecurring = projectRecurringExpenses(recurring, month, monthEnd);
    const model = ((budgets[0]?.model as BudgetModel) || 'forecast') as BudgetModel;
    const rows = new Map<string, { assigned: number; rolledIn: number }>();
    for (const budget of budgets as Array<Record<string, unknown>>) {
      rows.set(String(budget.category_slug), {
        assigned: Number(budget.assigned),
        rolledIn: Number(budget.rolled_in ?? 0),
      });
    }
    for (const categorySlug of Object.keys(spent)) {
      if (!rows.has(categorySlug)) rows.set(categorySlug, { assigned: 0, rolledIn: 0 });
    }
    for (const categorySlug of Object.keys(projectedRecurring.byCategory)) {
      if (!rows.has(categorySlug)) rows.set(categorySlug, { assigned: 0, rolledIn: 0 });
    }
    const bars = evaluateBudget(
      model,
      [...rows.entries()].map(([categorySlug, row]) => ({
        categorySlug,
        assigned: row.assigned,
        spent: spent[categorySlug] ?? 0,
        committed: projectedRecurring.byCategory[categorySlug] ?? 0,
        rolledIn: row.rolledIn,
      }))
    );
    return NextResponse.json({
      ok: true,
      month,
      model,
      bars,
      budgets,
      recurring,
      recurringTotal: projectedRecurring.total,
      recurringCharges: projectedRecurring.charges,
    });
  } catch (err) {
    if (isMissingRelation(err)) {
      return NextResponse.json({
        ok: true,
        missingSchema: true,
        month,
        bars: [],
        model: 'forecast',
      });
    }
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'budget failed' },
      { status: 500 }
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
    return NextResponse.json(
      { ok: false, error: 'category_slug and assigned required' },
      { status: 400 }
    );
  }
  const row = await upsertBudget(session.user.id, {
    category_slug: body.category_slug,
    assigned: Number(body.assigned),
    model: body.model ?? 'forecast',
    month: monthWindow().start,
  });
  return NextResponse.json({ ok: true, budget: row });
}
