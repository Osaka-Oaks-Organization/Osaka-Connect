import { NextResponse } from 'next/server';
import { SandboxItemFireWebhookRequestWebhookCodeEnum } from 'plaid';
import { getPlaidClient } from '@/lib/plaid/client';
import { plaidEnvName } from '@/lib/plaid/config';
import { plaidErrorPayload, withPlaidRetry } from '@/lib/plaid/errors';
import { requirePersonId } from '@/lib/plaid/session';
import { accessTokenFromRow, getPlaidItemForPerson } from '@/lib/plaid/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Sandbox-only: POST { item_id, webhook_code? } → /sandbox/item/fire_webhook */
export async function POST(req: Request) {
  if (plaidEnvName() !== 'sandbox') {
    return NextResponse.json({ error: 'Sandbox only' }, { status: 403 });
  }
  const personId = await requirePersonId();
  if (!personId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      item_id?: string;
      webhook_code?: string;
    };
    if (!body.item_id) {
      return NextResponse.json({ error: 'item_id required' }, { status: 400 });
    }
    const row = await getPlaidItemForPerson(personId, body.item_id);
    if (!row) {
      return NextResponse.json({ error: 'Item not found' }, { status: 404 });
    }

    const code =
      (body.webhook_code as SandboxItemFireWebhookRequestWebhookCodeEnum) ||
      SandboxItemFireWebhookRequestWebhookCodeEnum.SyncUpdatesAvailable;

    const client = getPlaidClient();
    const res = await withPlaidRetry(() =>
      client.sandboxItemFireWebhook({
        access_token: accessTokenFromRow(row),
        webhook_code: code,
      }),
    );

    return NextResponse.json({
      ok: true,
      webhook_fired: res.data.webhook_fired,
      item_id: body.item_id,
      webhook_code: code,
    });
  } catch (err) {
    console.error('[plaid sandbox fire-webhook]', err);
    return NextResponse.json(plaidErrorPayload(err), { status: 502 });
  }
}
