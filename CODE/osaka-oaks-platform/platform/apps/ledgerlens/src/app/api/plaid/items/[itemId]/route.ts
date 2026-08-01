import { NextResponse } from 'next/server';
import { getPlaidClient } from '@/lib/plaid/client';
import { plaidErrorPayload } from '@/lib/plaid/errors';
import { requirePersonId } from '@/lib/plaid/session';
import {
  accessTokenFromRow,
  deletePlaidItem,
  getPlaidItemForPerson,
} from '@/lib/plaid/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Unlink item: remove from Plaid + local DB. */
export async function DELETE(
  _req: Request,
  context: { params: Promise<{ itemId: string }> | { itemId: string } },
) {
  const personId = await requirePersonId();
  if (!personId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { itemId } = await Promise.resolve(context.params);
  try {
    const row = await getPlaidItemForPerson(personId, itemId);
    if (!row) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }
    try {
      const client = getPlaidClient();
      await client.itemRemove({ access_token: accessTokenFromRow(row) });
    } catch (err) {
      console.warn('[plaid itemRemove]', plaidErrorPayload(err));
    }
    await deletePlaidItem(personId, itemId);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[plaid DELETE item]', err);
    return NextResponse.json(plaidErrorPayload(err), { status: 502 });
  }
}
