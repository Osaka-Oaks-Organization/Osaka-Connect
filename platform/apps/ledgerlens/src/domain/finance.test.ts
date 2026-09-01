import { describe, expect, it } from 'vitest';
import {
  debtToIncome,
  filterLinesByPeriod,
  forecastNet,
  localIsoDate,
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

  it('computes DTI from last 30 days', () => {
    const date = localIsoDate();
    const dti = debtToIncome([
      {
        id: '1',
        flow: 'income',
        label: 'pay',
        amount: 4000,
        category: 'wages',
        date,
      },
      {
        id: '2',
        flow: 'debt',
        label: 'loan',
        amount: 1000,
        category: 'loan',
        date,
      },
    ]);
    expect(dti).toBeCloseTo(0.25);
  });

  it('filters lines to the selected period', () => {
    const oldLine = {
      id: 'old',
      flow: 'income' as const,
      label: 'old',
      amount: 50,
      category: 'x',
      date: '2020-01-01',
    };
    const nowLine = {
      id: 'now',
      flow: 'income' as const,
      label: 'now',
      amount: 100,
      category: 'x',
      date: localIsoDate(),
    };
    expect(filterLinesByPeriod([oldLine, nowLine], 'weekly')).toEqual([nowLine]);
  });

  it('period net subtracts expenses and debt', () => {
    const date = localIsoDate();
    const t = periodTotals(
      [
        {
          id: '1',
          flow: 'income',
          label: 'a',
          amount: 2139.2,
          category: 'x',
          date,
        },
        {
          id: '2',
          flow: 'expense',
          label: 'b',
          amount: 40,
          category: 'y',
          date,
        },
        {
          id: '3',
          flow: 'debt',
          label: 'c',
          amount: 3624.43,
          category: 'z',
          date,
        },
      ],
      'weekly',
    );
    expect(t.income).toBe(2139.2);
    expect(t.expense).toBe(40);
    expect(t.debt).toBe(3624.43);
    expect(t.net).toBeCloseTo(2139.2 - 40 - 3624.43);
    expect(t.projected).toBe(false);
  });

  it('projects quarter and year from the 30-day actual', () => {
    const date = localIsoDate();
    const lines = [
      {
        id: '1',
        flow: 'income' as const,
        label: 'pay',
        amount: 2139.2,
        category: 'x',
        date,
      },
      {
        id: '2',
        flow: 'debt' as const,
        label: 'loan',
        amount: 3624.43,
        category: 'z',
        date,
      },
    ];
    const month = periodTotals(lines, 'monthly');
    const quarter = periodTotals(lines, 'quarterly');
    const year = periodTotals(lines, 'yearly');
    expect(month.net).toBeCloseTo(2139.2 - 3624.43);
    expect(quarter.income).toBeCloseTo(2139.2 * 3);
    expect(quarter.debt).toBeCloseTo(3624.43 * 3);
    expect(quarter.net).toBeCloseTo((2139.2 - 3624.43) * 3);
    expect(year.income).toBeCloseTo(2139.2 * 12);
    expect(year.net).toBeCloseTo((2139.2 - 3624.43) * 12);
    expect(quarter.projected).toBe(true);
    expect(year.projected).toBe(true);
  });

  it('forecasts 90 days from monthly net including debt', () => {
    const date = localIsoDate();
    const forecast = forecastNet(
      [
        {
          id: '1',
          flow: 'income',
          label: 'pay',
          amount: 2139.2,
          category: 'x',
          date,
        },
        {
          id: '2',
          flow: 'debt',
          label: 'loan',
          amount: 3624.43,
          category: 'z',
          date,
        },
      ],
      90,
    );
    const monthlyNet = 2139.2 - 3624.43;
    expect(forecast.avgDailyNet).toBeCloseTo(Math.round((monthlyNet / 30) * 100) / 100);
    expect(forecast.projected).toBeCloseTo(Math.round(monthlyNet * 3 * 100) / 100);
  });
});
