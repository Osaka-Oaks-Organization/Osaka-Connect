import { describe, expect, it } from 'vitest';
import { merchantNorm } from './merchant';
import {
  detectSubscriptions,
  projectRecurringExpenses,
  subscriptionPriceInsight,
  type TrackedRecurringExpense,
} from './subscriptions';

describe('merchant_norm', () => {
  it('strips phones, store numbers, and city/state', () => {
    expect(merchantNorm('NETFLIX.COM 866-579-7172 CA')).toBe('NETFLIX');
    expect(merchantNorm('SQ *COFFEE 4471')).toContain('COFFEE');
  });
});

describe('subscription detector', () => {
  it('needs three occurrences before asserting', () => {
    const found = detectSubscriptions(
      [
        { id: '1', merchantClean: 'Netflix', postedDate: '2026-01-04', amount: -15.49 },
        { id: '2', merchantClean: 'Netflix', postedDate: '2026-02-04', amount: -15.49 },
      ],
      '2026-03-01'
    );
    expect(found).toHaveLength(0);
  });

  it('classifies monthly cadence and a price increase without telling you to cancel', () => {
    const found = detectSubscriptions(
      [
        { id: '1', merchantClean: 'Netflix', postedDate: '2026-01-04', amount: -15.49 },
        { id: '2', merchantClean: 'Netflix', postedDate: '2026-02-04', amount: -15.49 },
        { id: '3', merchantClean: 'Netflix', postedDate: '2026-03-04', amount: -17.99 },
      ],
      '2026-03-10'
    );
    expect(found).toHaveLength(1);
    expect(found[0].cadence).toBe('monthly');
    expect(found[0].priceIncreased).toBe(true);
    const insight = subscriptionPriceInsight(found[0]);
    expect(insight?.message).toContain('$15.49');
    expect(insight?.message).toContain('$17.99');
    expect(insight?.message.toLowerCase()).not.toContain('cancel');
  });

  it('marks lapsed when the next expected date plus slack has passed', () => {
    const found = detectSubscriptions(
      [
        { id: '1', merchantClean: 'Hulu', postedDate: '2025-11-01', amount: -9.99 },
        { id: '2', merchantClean: 'Hulu', postedDate: '2025-12-01', amount: -9.99 },
        { id: '3', merchantClean: 'Hulu', postedDate: '2026-01-01', amount: -9.99 },
      ],
      '2026-03-01'
    );
    expect(found[0]?.status).toBe('lapsed');
  });
});

describe('projectRecurringExpenses', () => {
  it('projects monthly and weekly recurring charges into the current month', () => {
    const items: TrackedRecurringExpense[] = [
      {
        id: 'netflix',
        name: 'Netflix',
        merchantNorm: 'NETFLIX',
        categorySlug: 'subscriptions',
        amount: 17.99,
        cadence: 'monthly',
        nextDueDate: '2026-09-04',
        source: 'detected',
        status: 'active',
      },
      {
        id: 'gym',
        name: 'Gym',
        merchantNorm: 'GYM',
        categorySlug: 'healthcare',
        amount: 25,
        cadence: 'weekly',
        nextDueDate: '2026-09-03',
        source: 'manual',
        status: 'active',
      },
      {
        id: 'paused',
        name: 'Paused',
        merchantNorm: null,
        categorySlug: 'subscriptions',
        amount: 12,
        cadence: 'monthly',
        nextDueDate: '2026-09-10',
        source: 'manual',
        status: 'paused',
      },
    ];

    const projected = projectRecurringExpenses(items, '2026-09-01', '2026-09-30');

    expect(projected.total).toBe(117.99);
    expect(projected.byCategory).toEqual({ subscriptions: 17.99, healthcare: 100 });
    expect(projected.charges.map((charge) => charge.dueDate)).toEqual([
      '2026-09-03',
      '2026-09-04',
      '2026-09-10',
      '2026-09-17',
      '2026-09-24',
    ]);
  });

  it('advances stale due dates forward into the requested month', () => {
    const projected = projectRecurringExpenses(
      [
        {
          id: 'spotify',
          name: 'Spotify',
          merchantNorm: 'SPOTIFY',
          categorySlug: 'subscriptions',
          amount: 11.99,
          cadence: 'monthly',
          nextDueDate: '2026-08-15',
          source: 'manual',
          status: 'active',
        },
      ],
      '2026-09-01',
      '2026-09-30'
    );

    expect(projected.charges).toHaveLength(1);
    expect(projected.charges[0]?.dueDate).toBe('2026-09-15');
  });
});
