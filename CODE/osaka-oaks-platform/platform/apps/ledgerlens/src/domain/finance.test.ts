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

  it('period totals scale from monthly run-rate', () => {
    const lines = [
      {
        id: '1',
        flow: 'income' as const,
        label: 'a',
        amount: 2097.22,
        category: 'x',
        date: new Date().toISOString().slice(0, 10),
      },
    ];
    const weekly = periodTotals(lines, 'weekly');
    const monthly = periodTotals(lines, 'monthly');
    expect(monthly.income).toBe(2097.22);
    expect(weekly.income).toBe(483.97);
    expect(weekly.income).not.toBe(monthly.income);
  });
});
