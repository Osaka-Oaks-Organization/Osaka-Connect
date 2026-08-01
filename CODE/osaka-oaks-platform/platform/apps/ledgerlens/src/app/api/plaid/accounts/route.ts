import { NextResponse } from 'next/server';
import { getPlaidClient } from '@/lib/plaid/client';
import { plaidErrorPayload, withPlaidRetry } from '@/lib/plaid/errors';
import { requirePersonId } from '@/lib/plaid/session';
import {
  accessTokenFromRow,
  getPlaidItemForPerson,
  markPlaidItemError,
  upsertPlaidAccounts,
} from '@/lib/plaid/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** GET ?item_id=… — real-time balances. Auth numbers are not fetched or exposed. */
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
    const accessToken = accessTokenFromRow(row);
    const client = getPlaidClient();

    const balance = await withPlaidRetry(() =>
      client.accountsBalanceGet({ access_token: accessToken }),
    );

    await upsertPlaidAccounts(
      row.id,
      balance.data.accounts.map((a) => ({
        account_id: a.account_id,
        name: a.name,
        official_name: a.official_name,
        mask: a.mask,
        type: a.type,
        subtype: a.subtype,
      })),
    );

    return NextResponse.json({
      item_id: itemId,
      environment: row.environment,
      accounts: balance.data.accounts,
      institution_name: row.institution_name,
    });
  } catch (err) {
    const payload = plaidErrorPayload(err);
    if (payload.error_code === 'ITEM_LOGIN_REQUIRED') {
      await markPlaidItemError(
        itemId,
        'login_required',
        payload.error_code,
        payload.error,
      );
    }
    console.error('[plaid accounts]', err);
    return NextResponse.json(payload, { status: 502 });
  }
}
