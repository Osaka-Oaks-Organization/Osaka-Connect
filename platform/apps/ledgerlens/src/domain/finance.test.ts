import { describe, expect, it } from 'vitest';
import {
  debtToIncome,
  parseAmountsFromText,
  periodTotals,
} from './finance';

describe('finance domain', () => {
  it('parses dollar amounts from OCR-like text', () => {
    const hits = parseAmountsFromText('Rent $1,450.00 Pay 3200.50');
    expect(hits.length).toBeGreaterThanOrEqual(2);
    expect(hits.some((h) => h.amount === 1450)).toBe(true);
    expect(hits.some((h) => h.amount === 3200.5)).toBe(true);
  });

  it('computes DTI', () => {
    const dti = debtToIncome([
      {
        id: '1',
        flow: 'income',
        label: 'pay',
        amount: 4000,
        category: 'wages',
        date: '2026-07-01',
      },
      {
        id: '2',
        flow: 'debt',
        label: 'loan',
        amount: 1000,
        category: 'loan',
        date: '2026-07-01',
      },
    ]);
    expect(dti).toBeCloseTo(0.25);
  });

  it('period totals', () => {
    const t = periodTotals(
      [
        {
          id: '1',
          flow: 'income',
          label: 'a',
          amount: 100,
          category: 'x',
          date: new Date().toISOString().slice(0, 10),
        },
        {
          id: '2',
          flow: 'expense',
          label: 'b',
          amount: 40,
          category: 'y',
          date: new Date().toISOString().slice(0, 10),
        },
      ],
      'weekly',
    );
    expect(t.net).toBe(60);
  });
});
