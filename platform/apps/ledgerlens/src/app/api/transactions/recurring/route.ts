import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';

interface RecurringPattern {
  id: string;
  merchantName: string;
  amount: number;
  frequency: 'daily' | 'weekly' | 'biweekly' | 'monthly' | 'quarterly' | 'annual';
  confidence: number;
  lastOccurrence: string;
  nextExpected: string;
  occurrenceCount: number;
  transactionIds: string[];
  category?: string;
}

export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.email) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    // TODO: Implement recurring detection algorithm
    // 
    // Algorithm:
    // 1. Group transactions by normalized merchant name
    // 2. For each group, analyze date intervals
    // 3. Detect patterns:
    //    - Daily: ±1 day tolerance
    //    - Weekly: ±2 day tolerance (7 days)
    //    - Biweekly: ±3 day tolerance (14 days)
    //    - Monthly: ±5 day tolerance (28-31 days)
    //    - Quarterly: ±7 day tolerance (90 days)
    //    - Annual: ±14 day tolerance (365 days)
    // 4. Calculate confidence based on:
    //    - Interval consistency
    //    - Amount consistency (±10%)
    //    - Number of occurrences
    // 5. Predict next occurrence

    const mockPatterns: RecurringPattern[] = [
      {
        id: 'rec_1',
        merchantName: 'Netflix',
        amount: -9.99,
        frequency: 'monthly',
        confidence: 0.98,
        lastOccurrence: '2026-07-27',
        nextExpected: '2026-08-27',
        occurrenceCount: 12,
        transactionIds: ['txn_2'],
        category: 'Entertainment'
      },
      {
        id: 'rec_2',
        merchantName: 'Spotify',
        amount: -10.99,
        frequency: 'monthly',
        confidence: 0.95,
        lastOccurrence: '2026-07-15',
        nextExpected: '2026-08-15',
        occurrenceCount: 8,
        transactionIds: [],
        category: 'Entertainment'
      },
      {
        id: 'rec_3',
        merchantName: 'Direct Deposit - ACME CORP',
        amount: 2850.00,
        frequency: 'biweekly',
        confidence: 0.99,
        lastOccurrence: '2026-07-25',
        nextExpected: '2026-08-08',
        occurrenceCount: 24,
        transactionIds: ['txn_3'],
        category: 'Income'
      },
      {
        id: 'rec_4',
        merchantName: 'Electric Bill - Austin Energy',
        amount: -125.00,
        frequency: 'monthly',
        confidence: 0.92,
        lastOccurrence: '2026-07-10',
        nextExpected: '2026-08-10',
        occurrenceCount: 15,
        transactionIds: [],
        category: 'Utilities'
      },
      {
        id: 'rec_5',
        merchantName: 'Rent Payment',
        amount: -1800.00,
        frequency: 'monthly',
        confidence: 0.99,
        lastOccurrence: '2026-07-01',
        nextExpected: '2026-08-01',
        occurrenceCount: 18,
        transactionIds: [],
        category: 'Housing'
      }
    ];

    return NextResponse.json({
      patterns: mockPatterns,
      count: mockPatterns.length,
      totalRecurringExpenses: mockPatterns
        .filter(p => p.amount < 0)
        .reduce((sum, p) => sum + Math.abs(p.amount), 0),
      totalRecurringIncome: mockPatterns
        .filter(p => p.amount > 0)
        .reduce((sum, p) => sum + p.amount, 0)
    });
  } catch (error) {
    console.error('Failed to detect recurring patterns:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.email) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    // Manually mark transactions as recurring
    const { transactionIds, frequency } = await request.json();

    // TODO: Create recurring_patterns record
    // INSERT INTO recurring_patterns (person_id, merchant_name, frequency, confidence)
    // VALUES ($1, $2, $3, $4)
    // RETURNING *

    // TODO: Link transactions
    // UPDATE transactions SET recurring_group_id = $1 WHERE id = ANY($2)

    return NextResponse.json({
      success: true,
      patternId: 'rec_new_' + Date.now(),
      transactionCount: transactionIds.length
    });
  } catch (error) {
    console.error('Failed to create recurring pattern:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
