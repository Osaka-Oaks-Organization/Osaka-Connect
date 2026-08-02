import { describe, expect, it } from 'vitest';
import { classifyStatement, parseMoneyCents, reconcileDeposit } from './statement-pipeline';

describe('statement pipeline', () => {
  it('classifies normalized credit-card fingerprints', () => {
    expect(classifyStatement('Trans Date\nPost Date\tDescription NEW BALANCE')).toBe('credit_card');
  });

  it('parses financial signs into exact cents', () => {
    expect(parseMoneyCents('$1,234.56')).toBe(123456n);
    expect(parseMoneyCents('(1,234.56)')).toBe(-123456n);
    expect(parseMoneyCents('1,234.56-')).toBe(-123456n);
    expect(parseMoneyCents('1,250', 'JPY')).toBe(1250n);
  });

  it('requires reconciliation to tie to the cent', () => {
    expect(
      reconcileDeposit({
        previousBalanceCents: 10000n,
        creditsCents: 5000n,
        debitsCents: 2000n,
        endingBalanceCents: 13000n,
      }).confidence,
    ).toBe('high');
    expect(
      reconcileDeposit({
        previousBalanceCents: 10000n,
        creditsCents: 5000n,
        debitsCents: 2000n,
        endingBalanceCents: 12999n,
      }).confidence,
    ).toBe('review');
  });
});
