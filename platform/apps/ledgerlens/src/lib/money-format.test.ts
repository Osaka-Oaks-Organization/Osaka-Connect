import { describe, expect, it } from 'vitest';
import { formatDecimalsAsUsd, labelAmountPhrase, money, splitUsdPhrases, suggestLedgerLabel } from './money-format';

describe('formatDecimalsAsUsd', () => {
  it('turns paystub decimals into USD', () => {
    expect(formatDecimalsAsUsd('REGULAR PAY 2943.20 FEDERAL 143.30')).toBe(
      'REGULAR PAY $2,943.20 FEDERAL $143.30',
    );
  });

  it('does not double an existing dollar sign', () => {
    expect(formatDecimalsAsUsd('Rent $1450.00')).toBe('Rent $1,450.00');
  });

  it('formats grouped thousands', () => {
    expect(formatDecimalsAsUsd('2,645.92 DENTAL')).toBe('$2,645.92 DENTAL');
  });
});

describe('money', () => {
  it('formats as a USD string', () => {
    expect(money(2943.2)).toBe('$2,943.20');
  });
});

describe('splitUsdPhrases', () => {
  it('bolds the word before the dollar amount', () => {
    const parts = splitUsdPhrases('REGULAR PAY 2943.20 FEDERAL 143.30');
    const bold = parts.filter((p) => p.bold).map((p) => p.text);
    expect(bold).toContain('PAY $2,943.20');
    expect(bold).toContain('FEDERAL $143.30');
  });

  it('bolds a leading dollar amount with no label word', () => {
    const parts = splitUsdPhrases('2,645.92 DENTAL');
    expect(parts.some((p) => p.bold && p.text.includes('$2,645.92'))).toBe(true);
  });
});

describe('labelAmountPhrase', () => {
  it('returns the word before the matching amount plus $ and digits', () => {
    expect(labelAmountPhrase('REGULAR PAY 2943.20 FEDERAL 143.30', 2943.2)).toBe(
      'PAY $2,943.20',
    );
    expect(labelAmountPhrase('REGULAR PAY 2943.20 FEDERAL 143.30', 143.3)).toBe(
      'FEDERAL $143.30',
    );
  });

  it('returns the dollar amount when there is no label word', () => {
    expect(labelAmountPhrase('2,645.92 DENTAL', 2645.92)).toBe('$2,645.92');
  });
});

describe('suggestLedgerLabel', () => {
  it('names net pay from noisy OCR context', () => {
    expect(
      suggestLedgerLabel(
        '$2,645.92 DEDUCTIONS $845.98 $15,179.66 AEIC NET PAY $2,097.22 $37,738.74 22. TS',
        2097.22,
      ),
    ).toBe('Net pay');
  });

  it('names gross pay', () => {
    expect(suggestLedgerLabel('Current Year to Date GROSS PAY $2,943.20', 2943.2)).toBe(
      'Gross pay',
    );
  });
});
