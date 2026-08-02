import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';

export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.email) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const accountId = searchParams.get('accountId');
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const limit = parseInt(searchParams.get('limit') || '100');

    // TODO: Query database with JOINs to get enriched data
    // SELECT 
    //   t.*,
    //   a.name as account_name,
    //   a.type as account_type,
    //   a.last4 as card_last4,
    //   a.network as card_network,
    //   m.name as merchant_name,
    //   m.category as merchant_category,
    //   m.city as merchant_city,
    //   m.state as merchant_state,
    //   m.country as merchant_country,
    //   array_agg(l.*) as labels,
    //   r.frequency as recurring_frequency,
    //   r.confidence as recurring_confidence
    // FROM transactions t
    // LEFT JOIN accounts a ON a.id = t.account_id
    // LEFT JOIN merchant_gazetteer m ON m.id = t.merchant_id
    // LEFT JOIN transaction_label_assignments tla ON tla.transaction_id = t.id
    // LEFT JOIN transaction_labels l ON l.id = tla.label_id
    // LEFT JOIN recurring_patterns r ON r.transaction_group_id = t.recurring_group_id
    // WHERE t.person_id = $1
    // GROUP BY t.id, a.id, m.id, r.id
    // ORDER BY t.date DESC
    // LIMIT $2

    const mockTransactions = [
      {
        id: 'txn_1',
        date: '2026-07-28',
        amount: -45.23,
        merchant: 'Walmart Supercenter',
        merchantCategory: 'Grocery',
        merchantLocation: {
          city: 'Georgetown',
          state: 'TX',
          country: 'US'
        },
        accountName: 'Chase Freedom Unlimited',
        accountType: 'credit',
        cardLast4: '4321',
        cardNetwork: 'Visa',
        labels: [
          { id: '1', name: 'Groceries', color: '#10b981' }
        ],
        isRecurring: false,
        pending: false
      },
      {
        id: 'txn_2',
        date: '2026-07-27',
        amount: -9.99,
        merchant: 'Netflix',
        merchantCategory: 'Entertainment',
        merchantLocation: {
          city: 'Los Gatos',
          state: 'CA',
          country: 'US'
        },
        accountName: 'Chase Freedom Unlimited',
        accountType: 'credit',
        cardLast4: '4321',
        cardNetwork: 'Visa',
        labels: [
          { id: '2', name: 'Subscriptions', color: '#f59e0b' }
        ],
        isRecurring: true,
        recurringFrequency: 'monthly',
        pending: false
      },
      {
        id: 'txn_3',
        date: '2026-07-25',
        amount: 2850.00,
        merchant: 'Direct Deposit - ACME CORP',
        merchantCategory: 'Income',
        accountName: 'Chase Checking',
        accountType: 'depository',
        labels: [
          { id: '3', name: 'Salary', color: '#3b82f6' }
        ],
        isRecurring: true,
        recurringFrequency: 'biweekly',
        pending: false
      },
      {
        id: 'txn_4',
        date: '2026-07-24',
        amount: -85.00,
        merchant: 'Shell Gas Station',
        merchantCategory: 'Gas',
        merchantLocation: {
          city: 'Austin',
          state: 'TX',
          country: 'US'
        },
        accountName: 'Chase Freedom Unlimited',
        accountType: 'credit',
        cardLast4: '4321',
        cardNetwork: 'Visa',
        labels: [],
        isRecurring: false,
        pending: false
      },
      {
        id: 'txn_5',
        date: '2026-07-23',
        amount: -12.50,
        merchant: 'Starbucks',
        merchantCategory: 'Coffee Shop',
        merchantLocation: {
          city: 'Georgetown',
          state: 'TX',
          country: 'US'
        },
        accountName: 'Chase Freedom Unlimited',
        accountType: 'credit',
        cardLast4: '4321',
        cardNetwork: 'Visa',
        labels: [
          { id: '3', name: 'Meals & Entertainment', color: '#f59e0b' }
        ],
        isRecurring: false,
        pending: false
      }
    ];

    return NextResponse.json({
      transactions: mockTransactions,
      count: mockTransactions.length,
      hasMore: false
    });
  } catch (error) {
    console.error('Failed to fetch enriched transactions:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
