import { NextResponse } from 'next/server';
import { requirePersonId } from '@/lib/plaid/session';
import { labelPlaidTransaction, listPlaidTransactions } from '@/lib/plaid/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const personId = await requirePersonId();
  if (!personId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const limit = Number(new URL(req.url).searchParams.get('limit') ?? 500);
  return NextResponse.json({ transactions: await listPlaidTransactions(personId, limit) });
}

export async function PATCH(req: Request) {
  const personId = await requirePersonId();
  if (!personId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const body = (await req.json()) as {
    transactionId?: string;
    category?: string;
    labels?: string[];
  };
  if (!body.transactionId || !body.category)
    return NextResponse.json({ error: 'transactionId and category required' }, { status: 400 });
  const labels = Array.isArray(body.labels)
    ? body.labels.map(String).slice(0, 12)
    : [body.category];
  const updated = await labelPlaidTransaction(
    personId,
    body.transactionId,
    body.category.slice(0, 80),
    labels,
  );
  return NextResponse.json({ ok: updated }, { status: updated ? 200 : 404 });
}
