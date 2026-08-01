import { NextResponse } from 'next/server';
import { requirePersonId } from '@/lib/plaid/session';
import { listPlaidItems } from '@/lib/plaid/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** List linked items for the signed-in person (never includes access_token). */
export async function GET() {
  const personId = await requirePersonId();
  if (!personId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const items = await listPlaidItems(personId);
    return NextResponse.json({ items });
  } catch (err) {
    console.error('[plaid items]', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to list items', items: [] },
      { status: 500 },
    );
  }
}
