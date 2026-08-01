import { NextResponse } from 'next/server';
import { Products } from 'plaid';
import { getPlaidClient } from '@/lib/plaid/client';
import { plaidEnvName } from '@/lib/plaid/config';
import { plaidErrorPayload, withPlaidRetry } from '@/lib/plaid/errors';
import { requirePersonId } from '@/lib/plaid/session';
import { upsertPlaidAccounts, upsertPlaidItem } from '@/lib/plaid/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Sandbox-only: /sandbox/public_token/create → exchange → encrypt/store.
 * Skips Link UI so you can prove persist/decrypt without opening a browser.
 *
 * Default institution: First Platypus Bank (ins_109508)
 * Default user: user_transactions_dynamic (richer txn history)
 */
export async function POST(req: Request) {
  if (plaidEnvName() !== 'sandbox') {
    return NextResponse.json(
      { error: 'Sandbox endpoint disabled when PLAID_ENV=production' },
      { status: 403 },
    );
  }

  const personId = await requirePersonId();
  if (!personId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await req.json().catch(() => ({}))) as {
      institution_id?: string;
      username?: string;
      products?: string[];
    };

    const institutionId = body.institution_id ?? 'ins_109508';
    const username = body.username ?? 'user_transactions_dynamic';
    const products = (body.products ?? ['transactions', 'liabilities']).map((p) => {
      const map: Record<string, Products> = {
        transactions: Products.Transactions,
        liabilities: Products.Liabilities,
        auth: Products.Auth,
        identity: Products.Identity,
        investments: Products.Investments,
      };
      return map[p] ?? Products.Transactions;
    });

    const client = getPlaidClient();
    const created = await withPlaidRetry(() =>
      client.sandboxPublicTokenCreate({
        institution_id: institutionId,
        initial_products: products,
        options: { override_username: username },
      }),
    );

    const exchanged = await withPlaidRetry(() =>
      client.itemPublicTokenExchange({
        public_token: created.data.public_token,
      }),
    );

    const item = await upsertPlaidItem({
      personId,
      itemId: exchanged.data.item_id,
      accessToken: exchanged.data.access_token,
      institutionId,
      institutionName: 'Sandbox Bank',
      products: products.map(String),
    });

    const acct = await withPlaidRetry(() =>
      client.accountsGet({ access_token: exchanged.data.access_token }),
    );
    const accountCount = await upsertPlaidAccounts(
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

    // Prove decrypt round-trip without returning the token
    const { accessTokenFromRow } = await import('@/lib/plaid/store');
    const decrypted = accessTokenFromRow(item);
    const verify = await withPlaidRetry(() =>
      client.accountsBalanceGet({ access_token: decrypted }),
    );

    return NextResponse.json({
      ok: true,
      item_id: item.item_id,
      accounts: accountCount,
      balances: verify.data.accounts.length,
      environment: 'sandbox',
      username,
      institution_id: institutionId,
    });
  } catch (err) {
    console.error('[plaid sandbox public-token]', err);
    return NextResponse.json(plaidErrorPayload(err), { status: 502 });
  }
}
