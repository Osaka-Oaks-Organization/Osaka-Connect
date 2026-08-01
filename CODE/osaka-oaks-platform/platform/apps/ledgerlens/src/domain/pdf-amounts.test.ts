import { describe, expect, it } from 'vitest';
import {
  extractDebtCandidates,
  formatMoney,
  parseAmountsFromText,
  parseRatesFromText,
  tagHitsWithDoc,
  toMonthlyAmount,
} from './pdf-amounts';

describe('financial document parsing', () => {
  it('normalizes currency and APR values', () => {
    const text = 'Statement balance $12,450.70. Minimum payment $315.00. Purchase APR 19.99%.';
    const amounts = tagHitsWithDoc(parseAmountsFromText(text), 'card.pdf');
    const rates = tagHitsWithDoc(parseRatesFromText(text), 'card.pdf');
    expect(amounts.some((hit) => formatMoney(hit.amount) === '$12,450.70')).toBe(true);
    expect(rates[0].rate).toBe(19.99);
    const debt = extractDebtCandidates(amounts, rates)[0];
    expect(debt.balance).toBe(12450.7);
    expect(debt.minPayment).toBe(315);
  });

  it('never pairs values from different documents', () => {
    const amounts = tagHitsWithDoc(parseAmountsFromText('Balance due $500.00'), 'a.pdf');
    const rates = tagHitsWithDoc(parseRatesFromText('APR 8.50%'), 'b.pdf');
    expect(extractDebtCandidates(amounts, rates)).toEqual([]);
  });

  it('suggests biweekly frequency from OCR context', () => {
    const hits = parseAmountsFromText('Biweekly payroll deposit $1,048.61');
    expect(hits[0]?.frequency).toBe('biweekly');
    expect(toMonthlyAmount(1048.61, 'biweekly')).toBe(2271.99);
  });
});
