import { describe, expect, it } from 'vitest';
import { applyJsonLogic } from './json-logic';
import { detectSubscriptions, merchantNorm } from './subscriptions';

describe('merchantNorm', () => {
  it('strips phones, store numbers, and trailing state', () => {
    expect(merchantNorm('NETFLIX.COM 866-579-7172 CA')).toBe('NETFLIX.COM');
    expect(merchantNorm('SQ *COFFEE 4471')).toBe('SQ COFFEE');
  });
});

describe('detectSubscriptions', () => {
  it('asserts nothing until three charges', () => {
    expect(
      detectSubscriptions(
        [
          { id: '1', postedDate: '2026-01-04', amountCents: -1599, description: 'NETFLIX' },
          { id: '2', postedDate: '2026-02-04', amountCents: -1599, description: 'NETFLIX' },
        ],
        new Date(2026, 2, 1),
      ),
    ).toEqual([]);
  });

  it('flags a price increase as a fact, not advice to cancel', () => {
    const found = detectSubscriptions(
      [
        {
          id: '1',
          postedDate: '2026-01-04',
          amountCents: -1549,
          description: 'NETFLIX.COM 866-579-7172 CA',
        },
        {
          id: '2',
          postedDate: '2026-02-04',
          amountCents: -1549,
          description: 'NETFLIX.COM 866-579-7172 CA',
        },
        {
          id: '3',
          postedDate: '2026-03-04',
          amountCents: -1799,
          description: 'NETFLIX.COM 866-579-7172 CA',
        },
      ],
      new Date(2026, 2, 10),
    );
    expect(found).toHaveLength(1);
    expect(found[0]?.merchantNorm).toBe('NETFLIX.COM');
    expect(found[0]?.cadence).toBe('monthly');
    expect(found[0]?.typicalCents).toBe(1549);
    expect(found[0]?.lastCents).toBe(1799);
    expect(found[0]?.priceIncreased).toBe(true);
    expect(
      applyJsonLogic(
        {
          and: [
            { '>': [{ var: 'last_cents' }, { var: 'typical_cents' }] },
            { '>': [{ var: 'typical_cents' }, 0] },
          ],
        },
        { last_cents: found[0]!.lastCents, typical_cents: found[0]!.typicalCents },
      ),
    ).toBe(true);
  });
});
