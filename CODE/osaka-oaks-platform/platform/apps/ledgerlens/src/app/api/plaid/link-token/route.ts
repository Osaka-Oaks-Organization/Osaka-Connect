import { NextResponse } from 'next/server';
import { getPlaidClient } from '@/lib/plaid/client';
import { linkTokenBaseRequest } from '@/lib/plaid/config';
import { plaidErrorPayload, withPlaidRetry } from '@/lib/plaid/errors';
import { plaidClientUserId, requirePersonId } from '@/lib/plaid/session';
import {
  accessTokenFromRow,
  getPlaidItemForPerson,
} from '@/lib/plaid/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST { updateItemId?: string }
 * Creates a Link token. Pass updateItemId for ITEM_LOGIN_REQUIRED re-auth.
 */
export async function POST(req: Request) {
  const personId = await requirePersonId();
  if (!personId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await req.json().catch(() => ({}))) as {
      updateItemId?: string;
    };
    const client = getPlaidClient();
    const clientUserId = plaidClientUserId(personId);

    let request;
    if (body.updateItemId) {
      const item = await getPlaidItemForPerson(personId, body.updateItemId);
      if (!item) {
        return NextResponse.json({ error: 'Item not found' }, { status: 404 });
      }
      request = linkTokenBaseRequest(clientUserId, {
        updateMode: true,
        accessToken: accessTokenFromRow(item),
      });
    } else {
      request = linkTokenBaseRequest(clientUserId);
    }

    const res = await withPlaidRetry(() => client.linkTokenCreate(request));
    return NextResponse.json({
      link_token: res.data.link_token,
      expiration: res.data.expiration,
    });
  } catch (err) {
    console.error('[plaid link-token]', err);
    return NextResponse.json(plaidErrorPayload(err), { status: 502 });
  }
}
