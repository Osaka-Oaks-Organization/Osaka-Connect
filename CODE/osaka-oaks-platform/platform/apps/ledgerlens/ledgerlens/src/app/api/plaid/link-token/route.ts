import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { Configuration, PlaidApi, PlaidEnvironments, Products, CountryCode } from 'plaid';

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

    const response = await plaidClient.linkTokenCreate({
      user: {
        client_user_id: session.user.personId,
      },
      client_name: 'LedgerLens',
      products: (process.env.PLAID_PRODUCTS?.split(',') || ['transactions']) as Products[],
      country_codes: (process.env.PLAID_COUNTRY_CODES?.split(',') || ['US']) as CountryCode[],
      language: 'en',
      redirect_uri: process.env.PLAID_REDIRECT_URI,
      webhook: process.env.PLAID_WEBHOOK_URL,
    });

    return NextResponse.json({
      link_token: response.data.link_token,
      expiration: response.data.expiration,
      request_id: response.data.request_id,
    });
  } catch (error: any) {
    console.error('Link token creation error:', error.response?.data || error);
    return NextResponse.json(
      {
        error: 'Failed to create link token',
        details: error.response?.data?.error_message || error.message,
      },
      { status: 500 }
    );
  }
}
