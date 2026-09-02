import { describe, expect, it } from 'vitest';
import { merchantNorm } from './merchant';
import { detectSubscriptions, subscriptionPriceInsight } from './subscriptions';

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
      '2026-03-01',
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
      '2026-03-10',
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
      '2026-03-01',
    );
    expect(found[0]?.status).toBe('lapsed');
  });
});
