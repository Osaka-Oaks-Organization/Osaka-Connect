import { describe, expect, it } from 'vitest';
import { entryToLine } from './ledger-api';

describe('entryToLine', () => {
  it('maps API amounts and dates onto finance lines', () => {
    expect(
      entryToLine({
        id: '11111111-1111-4111-8111-111111111111',
        flow: 'income',
        label: 'Net pay',
        category: 'ocr',
        amount: '2097.22',
        date: '2026-08-31T00:00:00.000Z',
        source: 'ocr',
      }),
    ).toEqual({
      id: '11111111-1111-4111-8111-111111111111',
      flow: 'income',
      label: 'Net pay',
      category: 'ocr',
      amount: 2097.22,
      date: '2026-08-31',
      cadence: 'once',
      source: 'ocr',
      tags: [],
      vendor: undefined,
    });
  });

  it('reads cadence from metadata', () => {
    expect(
      entryToLine({
        id: '11111111-1111-4111-8111-111111111111',
        flow: 'expense',
        label: 'Netflix',
        category: 'Netflix',
        amount: '17.99',
        date: '2026-03-04',
        source: 'ocr',
        metadata: { cadence: 'monthly', vendor: 'Netflix', tags: ['streaming', '#fun'] },
      }),
    ).toMatchObject({
      vendor: 'Netflix',
      tags: ['streaming', 'fun'],
      cadence: 'monthly',
    });
  });

  it('reads cadence from metadata', () => {
    expect(
      entryToLine({
        id: '11111111-1111-4111-8111-111111111111',
        flow: 'income',
        label: 'Net pay',
        category: 'ocr',
        amount: '2139.20',
        date: '2026-08-31',
        source: 'ocr',
        metadata: { cadence: 'biweekly' },
      }).cadence,
    ).toBe('biweekly');
  });
});
