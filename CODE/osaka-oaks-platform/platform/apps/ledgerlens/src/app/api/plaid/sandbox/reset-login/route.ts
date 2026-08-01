import { NextResponse } from 'next/server';
import { getPlaidClient } from '@/lib/plaid/client';
import { plaidEnvName } from '@/lib/plaid/config';
import { plaidErrorPayload, withPlaidRetry } from '@/lib/plaid/errors';
import { requirePersonId } from '@/lib/plaid/session';
import {
  accessTokenFromRow,
  getPlaidItemForPerson,
  markPlaidItemError,
} from '@/lib/plaid/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Sandbox-only: force ITEM_LOGIN_REQUIRED via /sandbox/item/reset_login.
 * Then use Link update mode (Re-authenticate on /workspace/plaid).
 */
export async function POST(req: Request) {
  if (plaidEnvName() !== 'sandbox') {
    return NextResponse.json({ error: 'Sandbox only' }, { status: 403 });
  }
  const personId = await requirePersonId();
  if (!personId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await req.json()) as { item_id?: string };
    if (!body.item_id) {
      return NextResponse.json({ error: 'item_id required' }, { status: 400 });
    }
    const row = await getPlaidItemForPerson(personId, body.item_id);
    if (!row) {
      return NextResponse.json({ error: 'Item not found' }, { status: 404 });
    }

    const client = getPlaidClient();
    const res = await withPlaidRetry(() =>
      client.sandboxItemResetLogin({
        access_token: accessTokenFromRow(row),
      }),
    );

    await markPlaidItemError(
      body.item_id,
      'login_required',
      'ITEM_LOGIN_REQUIRED',
      'Forced via sandbox/item/reset_login',
    );

    return NextResponse.json({
      ok: true,
      reset_login: res.data.reset_login,
      item_id: body.item_id,
      next: 'Use Re-authenticate (Link update mode) on /workspace/plaid',
    });
  } catch (err) {
    console.error('[plaid sandbox reset-login]', err);
    return NextResponse.json(plaidErrorPayload(err), { status: 502 });
  }
}
