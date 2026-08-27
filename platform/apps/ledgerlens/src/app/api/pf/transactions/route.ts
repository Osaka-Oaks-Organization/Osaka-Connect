import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import {
  createTransaction,
  isMissingRelation,
  listTransactions,
  recategorize,
} from '@/lib/pf-db';

export const dynamic = 'force-dynamic';

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const transactions = await listTransactions(session.user.id);
    return NextResponse.json({ ok: true, transactions });
  } catch (err) {
    if (isMissingRelation(err)) {
      return NextResponse.json({ ok: true, missingSchema: true, transactions: [] });
    }
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'list failed' },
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
    merchant_raw?: string;
    amount?: number;
    posted_date?: string;
    account_id?: string;
    provider_txn_id?: string;
  };
  if (!body.merchant_raw || body.amount == null || !body.posted_date) {
    return NextResponse.json({ ok: false, error: 'merchant_raw, amount, posted_date required' }, { status: 400 });
  }
  try {
    const txn = await createTransaction(session.user.id, {
      merchant_raw: body.merchant_raw,
      amount: Number(body.amount),
      posted_date: body.posted_date,
      account_id: body.account_id,
      provider_txn_id: body.provider_txn_id,
    });
    return NextResponse.json({ ok: true, transaction: txn });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'create failed' },
      { status: 500 },
    );
  }
}

export async function PATCH(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }
  const body = (await req.json()) as { id?: string; category_slug?: string };
  if (!body.id || !body.category_slug) {
    return NextResponse.json({ ok: false, error: 'id and category_slug required' }, { status: 400 });
  }
  const txn = await recategorize(session.user.id, body.id, body.category_slug);
  if (!txn) {
    return NextResponse.json({ ok: false, error: 'Not found' }, { status: 404 });
  }
  return NextResponse.json({ ok: true, transaction: txn });
}
