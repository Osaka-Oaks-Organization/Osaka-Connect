import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import {
  createRecurringExpense,
  isMissingColumn,
  isMissingRelation,
  listRecurringExpenses,
} from '@/lib/pf-db';
import { detectAndStoreSubscriptions } from '@/lib/pf-subscriptions';
import type { SubscriptionCadence } from '@/domain/pf/subscriptions';

export const dynamic = 'force-dynamic';

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const result = await detectAndStoreSubscriptions(session.user.id);
    const tracked = await listRecurringExpenses(session.user.id);
    return NextResponse.json({ ok: true, ...result, tracked });
  } catch (err) {
    if (isMissingRelation(err) || isMissingColumn(err)) {
      return NextResponse.json({
        ok: true,
        missingSchema: true,
        subscriptions: [],
        priceInsights: [],
        tracked: [],
      });
    }
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'subscriptions failed' },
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
    name?: string;
    category_slug?: string;
    amount?: number;
    cadence?: SubscriptionCadence;
    next_due_date?: string;
    notes?: string;
  };
  if (
    !body.name ||
    !body.category_slug ||
    body.amount == null ||
    !body.cadence ||
    !body.next_due_date
  ) {
    return NextResponse.json(
      { ok: false, error: 'name, category_slug, amount, cadence, next_due_date required' },
      { status: 400 }
    );
  }
  if (Number(body.amount) <= 0) {
    return NextResponse.json(
      { ok: false, error: 'amount must be greater than 0' },
      { status: 400 }
    );
  }
  try {
    const recurring = await createRecurringExpense(session.user.id, {
      name: body.name,
      category_slug: body.category_slug,
      amount: Number(body.amount),
      cadence: body.cadence,
      next_due_date: body.next_due_date,
      notes: body.notes,
    });
    return NextResponse.json({ ok: true, recurring }, { status: 201 });
  } catch (err) {
    if (isMissingRelation(err) || isMissingColumn(err)) {
      return NextResponse.json(
        { ok: false, error: 'Recurring-expense tables are not installed yet' },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'create recurring expense failed' },
      { status: 500 }
    );
  }
}
