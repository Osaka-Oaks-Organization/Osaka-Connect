import { describe, expect, it } from 'vitest';
import { findRecurringPatterns } from './transaction-patterns';
describe('transaction patterns', () => {
  it('detects recurring monthly merchants', () => {
    const result = findRecurringPatterns([
      {
        id: '1',
        merchant: 'Netflix',
        amount: 15.49,
        date: '2026-05-01',
        flow: 'expense',
        category: 'subscription',
      },
      {
        id: '2',
        merchant: 'NETFLIX.COM',
        amount: 15.49,
        date: '2026-06-01',
        flow: 'expense',
        category: 'subscription',
      },
      {
        id: '3',
        merchant: 'Netflix',
        amount: 15.49,
        date: '2026-07-01',
        flow: 'expense',
        category: 'subscription',
      },
    ]);
    expect(result[0]).toMatchObject({ cadence: 'monthly', count: 3, averageAmount: 15.49 });
  });
});
