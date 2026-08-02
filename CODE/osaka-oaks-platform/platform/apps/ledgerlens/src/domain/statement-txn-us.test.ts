import { describe, expect, it } from 'vitest';
import { parseUsStatement, splitCity } from './statement-txn-us';

describe('US statement descriptor grammar', () => {
  it('splits merchant from city with gazetteer (not Wells | Fargo Ban Austin)', () => {
    const { rest, city } = splitCity('Wells Fargo Ban Austin'.split(' '), 'TX');
    expect(city?.toLowerCase()).toBe('austin');
    expect(rest.join(' ')).toBe('Wells Fargo Ban');
  });

  it('parses POS debit line with aggregator + city', () => {
    const lines = [
      '06-14 POS Debit - Debit Card 1685 06-13-26 SQ *JOES COFFEE Austin TX',
    ].join('\n');
    const txns = parseUsStatement(lines, 2026);
    expect(txns).toHaveLength(1);
    expect(txns[0].kind).toBe('pos');
    expect(txns[0].aggregator).toBe('Square');
    expect(txns[0].city?.toLowerCase()).toBe('austin');
    expect(txns[0].region).toBe('TX');
    expect(txns[0].needsLlm).toBe(false);
  });
});
