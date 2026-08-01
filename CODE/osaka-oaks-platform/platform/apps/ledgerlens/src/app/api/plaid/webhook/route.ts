import { NextResponse } from 'next/server';
import { getPlaidClient } from '@/lib/plaid/client';
import { withPlaidRetry } from '@/lib/plaid/errors';
import {
  accessTokenFromRow,
  applyPlaidTransactionUpdates,
  getPlaidItemByItemId,
  markPlaidItemError,
  updatePlaidCursor,
} from '@/lib/plaid/store';
import { verifyPlaidWebhook } from '@/lib/plaid/webhook';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type WebhookBody = {
  webhook_type?: string;
  webhook_code?: string;
  item_id?: string;
  error?: { error_code?: string; error_message?: string } | null;
};

/**
 * Plaid webhooks: TRANSACTIONS / ITEM / ASSETS.
 * Register PLAID_WEBHOOK_URL under Developers → Webhooks.
 */
export async function POST(req: Request) {
  const raw = await req.text();
  const verified = await verifyPlaidWebhook(
    raw,
    req.headers.get('plaid-verification'),
  );

  // In sandbox without a registered webhook secret path, allow unsigned only when
  // explicitly opted in — never in production.
  const allowUnsigned =
    process.env.PLAID_ENV !== 'production' &&
    process.env.PLAID_ALLOW_UNSIGNED_WEBHOOKS === '1';

  if (!verified && !allowUnsigned) {
    return NextResponse.json({ error: 'Invalid webhook signature' }, { status: 401 });
  }

  let body: WebhookBody;
  try {
    body = JSON.parse(raw) as WebhookBody;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const itemId = body.item_id;
  const type = body.webhook_type ?? '';
  const code = body.webhook_code ?? '';

  console.info('[plaid webhook]', { type, code, itemId, verified });

  try {
    if (type === 'ITEM' && itemId) {
      if (
        code === 'USER_PERMISSION_REVOKED' ||
        code === 'USER_ACCOUNT_REVOKED'
      ) {
        await markPlaidItemError(
          itemId,
          'revoked',
          body.error?.error_code ?? code,
          body.error?.error_message ?? code,
        );
      } else if (
        code === 'ERROR' ||
        code === 'PENDING_EXPIRATION' ||
        code === 'PENDING_DISCONNECT' ||
        body.error?.error_code === 'ITEM_LOGIN_REQUIRED'
      ) {
        await markPlaidItemError(
          itemId,
          'login_required',
          body.error?.error_code ?? code,
          body.error?.error_message ?? code,
        );
      }
    }

    if (
      type === 'TRANSACTIONS' &&
      (code === 'SYNC_UPDATES_AVAILABLE' ||
        code === 'DEFAULT_UPDATE' ||
        code === 'INITIAL_UPDATE' ||
        code === 'HISTORICAL_UPDATE') &&
      itemId
    ) {
      const row = await getPlaidItemByItemId(itemId);
      if (row) {
        const client = getPlaidClient();
        const accessToken = accessTokenFromRow(row);
        let cursor = row.cursor ?? undefined;
        const added = [];
        const modified = [];
        const removed = [];
        let hasMore = true;
        while (hasMore) {
          const res = await withPlaidRetry(() =>
            client.transactionsSync({ access_token: accessToken, cursor }),
          );
          hasMore = res.data.has_more;
          cursor = res.data.next_cursor;
          added.push(...res.data.added);
          modified.push(...res.data.modified);
          removed.push(...res.data.removed);
        }
        await applyPlaidTransactionUpdates(row.id, added, modified, removed);
        await updatePlaidCursor(itemId, cursor ?? null);
      }
    }

    // ASSETS events acknowledged; product-specific handling can extend later.
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[plaid webhook] handler error', err);
    // Still 200 so Plaid does not hammer retries for app bugs after verify passed.
    return NextResponse.json({ ok: false });
  }
}
