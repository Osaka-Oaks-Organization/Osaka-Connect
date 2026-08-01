import { NextResponse } from 'next/server';
import { getPlaidClient } from '@/lib/plaid/client';
import { plaidProducts } from '@/lib/plaid/config';
import { plaidErrorPayload, withPlaidRetry } from '@/lib/plaid/errors';
import { requirePersonId } from '@/lib/plaid/session';
import { upsertPlaidItem } from '@/lib/plaid/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Exchange public_token → access_token. Never returns the access_token to the browser.
 */
export async function POST(req: Request) {
  const personId = await requirePersonId();
  if (!personId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      public_token?: string;
      institution?: { institution_id?: string; name?: string };
      accounts?: Array<{ id?: string; name?: string; mask?: string; type?: string }>;
    };
    if (!body.public_token) {
      return NextResponse.json({ error: 'public_token required' }, { status: 400 });
    }

    const client = getPlaidClient();
    const exchanged = await withPlaidRetry(() =>
      client.itemPublicTokenExchange({ public_token: body.public_token! }),
    );

    const item = await upsertPlaidItem({
      personId,
      itemId: exchanged.data.item_id,
      accessToken: exchanged.data.access_token,
      institutionId: body.institution?.institution_id ?? null,
      institutionName: body.institution?.name ?? null,
      products: plaidProducts().map(String),
    });

    return NextResponse.json({
      ok: true,
      item: {
        item_id: item.item_id,
        institution_id: item.institution_id,
        institution_name: item.institution_name,
        status: item.status,
        accounts: body.accounts ?? [],
      },
    });
  } catch (err) {
    console.error('[plaid exchange]', err);
    return NextResponse.json(plaidErrorPayload(err), { status: 502 });
  }
}
