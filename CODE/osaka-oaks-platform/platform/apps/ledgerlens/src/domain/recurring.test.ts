import { describe, expect, it } from 'vitest';
import type { FinanceLine } from './finance';
import { detectRecurring } from './recurring';

function line(
  partial: Partial<FinanceLine> & Pick<FinanceLine, 'id' | 'label' | 'date'>,
): FinanceLine {
  return {
    flow: 'expense',
    amount: 12.5,
    category: 'food',
    source: 'import',
    metadata: { merchant: partial.label },
    ...partial,
  };
}

describe('detectRecurring', () => {
  it('finds monthly merchant repeats', () => {
    const lines = [
      line({ id: '1', label: 'Netflix', date: '2026-05-01', amount: 15.99 }),
      line({ id: '2', label: 'Netflix', date: '2026-06-01', amount: 15.99 }),
      line({ id: '3', label: 'Netflix', date: '2026-07-01', amount: 15.99 }),
      line({ id: '4', label: 'One-off Cafe', date: '2026-07-02', amount: 4 }),
    ];
    const patterns = detectRecurring(lines);
    expect(patterns.some((p) => p.label === 'Netflix' && p.occurrences === 3)).toBe(
      true,
    );
    expect(patterns.every((p) => p.occurrences >= 2)).toBe(true);
  });
});
