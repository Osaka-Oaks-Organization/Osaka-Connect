import { NextResponse } from 'next/server';
import { getPlaidClient } from '@/lib/plaid/client';
import { plaidErrorPayload, withPlaidRetry } from '@/lib/plaid/errors';
import {
  draftsFromLiabilities,
  upsertLiabilityCalendarItems,
} from '@/lib/plaid/liabilities-to-calendar';
import { requirePersonId } from '@/lib/plaid/session';
import {
  accessTokenFromRow,
  getPlaidItemForPerson,
  markPlaidItemError,
} from '@/lib/plaid/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST { item_id }
 * Pull /liabilities/get and upsert calendar deadlines (source=plaid_liability).
 * Requires Liabilities enabled: Dashboard → Settings → Team → Products.
 */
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
    const res = await withPlaidRetry(() =>
      client.liabilitiesGet({ access_token: accessToken }),
    );

    const drafts = draftsFromLiabilities(
      (res.data.liabilities ?? {}) as Parameters<typeof draftsFromLiabilities>[0],
      (res.data.accounts ?? []).map((a) => ({
        account_id: a.account_id,
        name: a.name,
        official_name: a.official_name,
        mask: a.mask,
        subtype: a.subtype,
      })),
    );

    const upserted = await upsertLiabilityCalendarItems(
      personId,
      drafts,
      row.institution_name,
    );

    return NextResponse.json({
      ok: true,
      item_id: itemId,
      found: drafts.length,
      upserted,
      dues: drafts.map((d) => ({
        account_id: d.accountId,
        title: d.title,
        due_on: d.dueOn,
        amount_cents: d.amountCents,
        kind: d.kind,
      })),
    });
  } catch (err) {
    const payload = plaidErrorPayload(err);
    if (itemId && payload.error_code === 'PRODUCTS_NOT_SUPPORTED') {
      return NextResponse.json(
        {
          ...payload,
          hint: 'Enable Liabilities at https://dashboard.plaid.com/settings/team/products then re-link or wait for provisioning.',
        },
        { status: 502 },
      );
    }
    if (itemId && payload.error_code === 'ITEM_LOGIN_REQUIRED') {
      await markPlaidItemError(
        itemId,
        'login_required',
        payload.error_code,
        payload.error,
      );
    }
    console.error('[plaid liabilities/sync]', err);
    return NextResponse.json(payload, { status: 502 });
  }
}
