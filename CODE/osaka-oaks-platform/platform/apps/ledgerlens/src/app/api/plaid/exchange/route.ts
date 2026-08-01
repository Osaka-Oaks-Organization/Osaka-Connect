import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getPlaidClient } from '@/lib/plaid/client';
import { plaidEnvName, plaidOptionalProducts, plaidProducts } from '@/lib/plaid/config';
import { plaidErrorPayload, withPlaidRetry } from '@/lib/plaid/errors';
import { requirePersonId } from '@/lib/plaid/session';
import { upsertPlaidAccounts, upsertPlaidItem } from '@/lib/plaid/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const Body = z.object({
  public_token: z.string().min(1),
  institution_id: z.string().nullish(),
  institution_name: z.string().nullish(),
  institution: z
    .object({
      institution_id: z.string().optional(),
      name: z.string().optional(),
    })
    .optional(),
});

/**
 * Exchange public_token → access_token.
 * Persist encrypted token FIRST, then fetch/store accounts.
 * Never returns the access_token to the browser.
 */
export async function POST(req: Request) {
  const personId = await requirePersonId();
  if (!personId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const parsed = Body.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const client = getPlaidClient();
    const exchanged = await withPlaidRetry(() =>
      client.itemPublicTokenExchange({ public_token: parsed.data.public_token }),
    );

    const institutionId =
      parsed.data.institution_id ??
      parsed.data.institution?.institution_id ??
      null;
    const institutionName =
      parsed.data.institution_name ?? parsed.data.institution?.name ?? null;

    // Persist FIRST — on Trial plan a lost token permanently burns an Item slot.
    const item = await upsertPlaidItem({
      personId,
      itemId: exchanged.data.item_id,
      accessToken: exchanged.data.access_token,
      institutionId,
      institutionName,
      products: [
        ...plaidProducts().map(String),
        ...plaidOptionalProducts().map(String),
      ],
    });

    let accountCount = 0;
    try {
      const acct = await withPlaidRetry(() =>
        client.accountsGet({ access_token: exchanged.data.access_token }),
      );
      accountCount = await upsertPlaidAccounts(
        item.id,
        acct.data.accounts.map((a) => ({
          account_id: a.account_id,
          name: a.name,
          official_name: a.official_name,
          mask: a.mask,
          type: a.type,
          subtype: a.subtype,
        })),
      );
    } catch (acctErr) {
      // Token is already saved — accounts can be retried from Balances.
      console.warn('[plaid exchange] accountsGet deferred', plaidErrorPayload(acctErr));
    }

    return NextResponse.json({
      ok: true,
      item_id: item.item_id,
      environment: plaidEnvName(),
      accounts: accountCount,
      item: {
        item_id: item.item_id,
        institution_id: item.institution_id,
        institution_name: item.institution_name,
        status: item.status,
        environment: item.environment,
      },
    });
  } catch (err) {
    console.error('[plaid exchange]', err);
    return NextResponse.json(plaidErrorPayload(err), { status: 502 });
  }
}
