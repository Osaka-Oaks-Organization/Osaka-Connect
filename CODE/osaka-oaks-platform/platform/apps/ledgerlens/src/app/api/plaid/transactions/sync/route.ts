import { NextResponse } from 'next/server';
import { getPlaidClient } from '@/lib/plaid/client';
import { plaidErrorPayload, withPlaidRetry } from '@/lib/plaid/errors';
import { requirePersonId } from '@/lib/plaid/session';
import {
  accessTokenFromRow,
  applyPlaidTransactionUpdates,
  getPlaidItemForPerson,
  markPlaidItemError,
  updatePlaidCursor,
} from '@/lib/plaid/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** POST { item_id } — incremental /transactions/sync; updates stored cursor. */
export async function POST(req: Request) {
  const personId = await requirePersonId();
  if (!personId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let itemId: string | undefined;
  try {
    const body = (await req.json()) as { item_id?: string };
    itemId = body.item_id;
    if (!itemId) {
      return NextResponse.json({ error: 'item_id required' }, { status: 400 });
    }

    const row = await getPlaidItemForPerson(personId, itemId);
    if (!row) {
      return NextResponse.json({ error: 'Item not found' }, { status: 404 });
    }

    const client = getPlaidClient();
    const accessToken = accessTokenFromRow(row);
    let cursor = row.cursor ?? undefined;
    const added = [];
    const modified = [];
    const removed = [];
    let hasMore = true;

    while (hasMore) {
      const res = await withPlaidRetry(() =>
        client.transactionsSync({
          access_token: accessToken,
          cursor,
        }),
      );
      added.push(...res.data.added);
      modified.push(...res.data.modified);
      removed.push(...res.data.removed);
      hasMore = res.data.has_more;
      cursor = res.data.next_cursor;
    }

    await applyPlaidTransactionUpdates(row.id, added, modified, removed);
    await updatePlaidCursor(itemId, cursor ?? null);

    return NextResponse.json({
      item_id: itemId,
      added,
      modified,
      removed,
      cursor,
      counts: {
        added: added.length,
        modified: modified.length,
        removed: removed.length,
      },
    });
  } catch (err) {
    const payload = plaidErrorPayload(err);
    if (itemId && payload.error_code === 'ITEM_LOGIN_REQUIRED') {
      await markPlaidItemError(
        itemId,
        'login_required',
        payload.error_code,
        payload.error,
      );
    }
    console.error('[plaid transactions/sync]', err);
    return NextResponse.json(payload, { status: 502 });
  }
}
