import { describe, expect, it } from 'vitest';
import {
  aggregateAmounts,
  isPrimaryAmountHit,
  labelFromContext,
  parseAmountsFromText,
} from './pdf-amounts';

describe('pdf-amounts', () => {
  it('parses dollar amounts and suggests expense for rent', () => {
    const hits = parseAmountsFromText('Monthly rent due $1,450.00 on the 1st');
    expect(hits.some((h) => h.amount === 1450)).toBe(true);
    const rent = hits.find((h) => h.amount === 1450);
    expect(rent?.suggestedFlow).toBe('expense');
  });

  it('suggests income for payroll deposit', () => {
    const hits = parseAmountsFromText('Direct deposit payroll $3,200.50');
    const pay = hits.find((h) => h.amount === 3200.5);
    expect(pay?.suggestedFlow).toBe('income');
  });

  it('aggregates by suggested flow', () => {
    const incomeHits = parseAmountsFromText('Direct deposit payroll $4,000.00');
    const expenseHits = parseAmountsFromText('Rent paid $1,200.00');
    const debtHits = parseAmountsFromText('Loan balance owed $300.00');
    expect(incomeHits[0]?.suggestedFlow).toBe('income');
    expect(expenseHits[0]?.suggestedFlow).toBe('expense');
    expect(debtHits[0]?.suggestedFlow).toBe('debt');
    const agg = aggregateAmounts([
      ...incomeHits,
      ...expenseHits,
      ...debtHits,
    ]);
    expect(agg.byFlow.income).toBeGreaterThan(0);
    expect(agg.byFlow.expense).toBeGreaterThan(0);
    expect(agg.byFlow.debt).toBeGreaterThan(0);
  });

  it('skips bare years', () => {
    const hits = parseAmountsFromText('Tax year 2024 summary');
    expect(hits.every((h) => h.amount !== 2024)).toBe(true);
  });

  it('treats paystub regular pay as income and federal tax as expense', () => {
    const pay = parseAmountsFromText('CURRENT EARNINGS REGULAR PAY $2,943.20');
    expect(pay[0]?.suggestedFlow).toBe('income');
    const tax = parseAmountsFromText('DEDUCTIONS FEDERAL TAX $143.30');
    expect(tax[0]?.suggestedFlow).toBe('expense');
  });

  it('builds a short label and flags primary hits', () => {
    expect(labelFromContext('REGULAR PAY $2,943.20 CURRENT EARNINGS')).toMatch(/REGULAR PAY/i);
    expect(
      isPrimaryAmountHit({
        amount: 2943.2,
        context: 'REGULAR PAY $2943.20',
        suggestedFlow: 'income',
        confidence: 0.75,
        date: '2026-08-31',
      }),
    ).toBe(true);
    expect(
      isPrimaryAmountHit({
        amount: 12,
        context: 'page 12 of 40',
        suggestedFlow: null,
        confidence: 0.2,
        date: null,
      }),
    ).toBe(false);
  });
});
