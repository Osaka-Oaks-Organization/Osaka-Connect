import { NextResponse } from 'next/server';
import { getPlaidClient } from '@/lib/plaid/client';
import { plaidErrorPayload, withPlaidRetry } from '@/lib/plaid/errors';
import { requirePersonId } from '@/lib/plaid/session';
import {
  accessTokenFromRow,
  getPlaidItemForPerson,
} from '@/lib/plaid/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** GET ?item_id=… — /identity/get for linked accounts. */
export async function GET(req: Request) {
  const personId = await requirePersonId();
  if (!personId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const itemId = new URL(req.url).searchParams.get('item_id');
  if (!itemId) {
    return NextResponse.json({ error: 'item_id required' }, { status: 400 });
  }

  try {
    const row = await getPlaidItemForPerson(personId, itemId);
    if (!row) {
      return NextResponse.json({ error: 'Item not found' }, { status: 404 });
    }
    const client = getPlaidClient();
    const res = await withPlaidRetry(() =>
      client.identityGet({ access_token: accessTokenFromRow(row) }),
    );
    return NextResponse.json({
      item_id: itemId,
      accounts: res.data.accounts,
    });
  } catch (err) {
    console.error('[plaid identity]', err);
    return NextResponse.json(plaidErrorPayload(err), { status: 502 });
  }
}
