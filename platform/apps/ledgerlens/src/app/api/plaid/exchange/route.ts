import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { Configuration, PlaidApi, PlaidEnvironments } from 'plaid';

const configuration = new Configuration({
  basePath: PlaidEnvironments[process.env.PLAID_ENV as keyof typeof PlaidEnvironments] || PlaidEnvironments.sandbox,
  baseOptions: {
    headers: {
      'PLAID-CLIENT-ID': process.env.PLAID_CLIENT_ID,
      'PLAID-SECRET': process.env.PLAID_SECRET,
    },
  },
});

const plaidClient = new PlaidApi(configuration);

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.personId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { public_token, institution_id, institution_name } = await request.json();

    if (!public_token) {
      return NextResponse.json({ error: 'Missing public_token' }, { status: 400 });
    }

    // Exchange public token for access token
    const exchangeResponse = await plaidClient.itemPublicTokenExchange({
      public_token,
    });

    const accessToken = exchangeResponse.data.access_token;
    const itemId = exchangeResponse.data.item_id;

    // Get account information
    const accountsResponse = await plaidClient.accountsGet({
      access_token: accessToken,
    });

    const accounts = accountsResponse.data.accounts;

    // TODO: Save to database
    // await db.query(`
    //   INSERT INTO plaid_items (person_id, item_id, access_token, institution_id, institution_name)
    //   VALUES ($1, $2, $3, $4, $5)
    //   RETURNING id
    // `, [session.user.personId, itemId, accessToken, institution_id, institution_name]);
    //
    // for (const account of accounts) {
    //   await db.query(`
    //     INSERT INTO plaid_accounts (person_id, item_id, account_id, name, official_name, type, subtype, mask)
    //     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
    //   `, [
    //     session.user.personId,
    //     itemId,
    //     account.account_id,
    //     account.name,
    //     account.official_name,
    //     account.type,
    //     account.subtype,
    //     account.mask
    //   ]);
    // }

    console.log(`✅ Connected ${accounts.length} accounts from ${institution_name || 'bank'}`);

    // Trigger initial transaction sync
    try {
      const now = new Date();
      const startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000); // 30 days ago

      const transactionsResponse = await plaidClient.transactionsGet({
        access_token: accessToken,
        start_date: startDate.toISOString().split('T')[0],
        end_date: now.toISOString().split('T')[0],
      });

      console.log(`✅ Fetched ${transactionsResponse.data.transactions.length} transactions`);
    } catch (syncError) {
      console.error('Initial sync error:', syncError);
      // Don't fail the connection if sync fails
    }

    return NextResponse.json({
      success: true,
      item_id: itemId,
      accounts: accounts.map(acc => ({
        account_id: acc.account_id,
        name: acc.name,
        official_name: acc.official_name,
        type: acc.type,
        subtype: acc.subtype,
        mask: acc.mask,
        current_balance: acc.balances.current,
        available_balance: acc.balances.available,
      })),
    });
  } catch (error: any) {
    console.error('Token exchange error:', error.response?.data || error);
    return NextResponse.json(
      {
        error: 'Failed to exchange token',
        details: error.response?.data?.error_message || error.message,
      },
      { status: 500 }
    );
  }
}
