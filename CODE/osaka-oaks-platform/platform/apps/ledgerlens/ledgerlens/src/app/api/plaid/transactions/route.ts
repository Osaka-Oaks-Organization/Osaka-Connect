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

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.personId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const accessToken = searchParams.get('access_token');
    const startDate = searchParams.get('start_date');
    const endDate = searchParams.get('end_date');

    if (!accessToken) {
      // TODO: Fetch from database
      // const items = await db.query(`
      //   SELECT access_token FROM plaid_items WHERE person_id = $1
      // `, [session.user.personId]);
      
      return NextResponse.json({ error: 'No linked accounts found' }, { status: 404 });
    }

    // Fetch transactions from Plaid
    const response = await plaidClient.transactionsGet({
      access_token: accessToken,
      start_date: startDate || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      end_date: endDate || new Date().toISOString().split('T')[0],
      options: {
        count: 500,
        offset: 0,
      },
    });

    const transactions = response.data.transactions.map(txn => ({
      transaction_id: txn.transaction_id,
      account_id: txn.account_id,
      date: txn.date,
      authorized_date: txn.authorized_date,
      name: txn.name,
      merchant_name: txn.merchant_name || null,
      amount: txn.amount,
      iso_currency_code: txn.iso_currency_code,
      category: txn.category,
      category_id: txn.category_id,
      pending: txn.pending,
      location: {
        address: txn.location?.address || null,
        city: txn.location?.city || null,
        region: txn.location?.region || null,
        postal_code: txn.location?.postal_code || null,
        country: txn.location?.country || null,
        lat: txn.location?.lat || null,
        lon: txn.location?.lon || null,
        store_number: txn.location?.store_number || null,
      },
      payment_channel: txn.payment_channel,
      transaction_type: txn.transaction_type,
    }));

    return NextResponse.json({
      success: true,
      transactions,
      total_transactions: response.data.total_transactions,
      accounts: response.data.accounts.map(acc => ({
        account_id: acc.account_id,
        name: acc.name,
        official_name: acc.official_name,
        type: acc.type,
        subtype: acc.subtype,
        mask: acc.mask,
      })),
    });
  } catch (error: any) {
    console.error('Transactions fetch error:', error.response?.data || error);
    return NextResponse.json(
      {
        error: 'Failed to fetch transactions',
        details: error.response?.data?.error_message || error.message,
      },
      { status: 500 }
    );
  }
}
