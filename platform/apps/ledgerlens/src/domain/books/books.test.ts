import { describe, expect, it } from 'vitest';
import {
  UnbalancedEntryError,
  assertBalanced,
  cashSaleLines,
  microsToCents,
  reserveQuota,
  reversingLines,
} from './journal';

describe('double-entry journal', () => {
  it('rejects lines that do not sum to zero', () => {
    expect(() =>
      assertBalanced([
        { accountCode: 'cash', amountCents: 1000 },
        { accountCode: 'revenue:subscription', amountCents: -900 },
      ]),
    ).toThrow(UnbalancedEntryError);
  });

  it('accepts a cash sale and its reversal', () => {
    const lines = cashSaleLines(1999);
    expect(() => assertBalanced(lines)).not.toThrow();
    const reversed = reversingLines(lines);
    expect(() => assertBalanced(reversed)).not.toThrow();
    expect(reversed.map((l) => l.amountCents)).toEqual(lines.map((l) => -l.amountCents));
  });

  it('converts micro-dollars to cents without a float', () => {
    expect(microsToCents(19_990_000)).toBe(1999);
  });
});

describe('provider quota reservation', () => {
  it('refuses when the rung would exceed the period cap', () => {
    expect(reserveQuota({ usedUnits: 2490, limitUnits: 2500, addUnits: 20 })).toEqual({
      ok: false,
    });
  });

  it('reserves atomically when capacity remains', () => {
    expect(reserveQuota({ usedUnits: 10, limitUnits: 2500, addUnits: 12 })).toEqual({
      ok: true,
      usedUnits: 22,
    });
  });
});
