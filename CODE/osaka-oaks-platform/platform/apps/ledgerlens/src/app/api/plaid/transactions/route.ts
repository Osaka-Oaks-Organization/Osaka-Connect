import { NextResponse } from 'next/server';
import { requirePersonId } from '@/lib/plaid/session';
import { listPlaidTransactions } from '@/lib/plaid/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const personId = await requirePersonId();
  if (!personId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const limit = Number(new URL(req.url).searchParams.get('limit') ?? 500);
  return NextResponse.json({ transactions: await listPlaidTransactions(personId, limit) });
}
