import { describe, expect, it } from 'vitest';
import { isStatementBoilerplate, looksLikeTransactionLine } from './statement-noise';
import { parseUsStatement } from './statement-txn-us';
import { parseStatementByCountry } from './statement-dispatch';

const NOISE = `
MARK "X" TO CHANGE
ADDRESS/ORDER
ITEMS ON REVERSE
(FOR MAIL USE ONLY. DO NOT SEND CASH THR
DEPOSITS MAY NOT BE AVAILABLE FOR IMMEDI
TOTAL
NFCU
PO BOX 3100
MERRIFIELD VA 22119-3100
DEPOSIT VOUCHER
ACCOUNT NUMBER ACCOUNT TYPE AMOUNT ENCLO
Say "Yes" to Paperless Statements
11-14 POS Debit - Debit Card 1685 Transaction 11-13-25 Trader Joe S #45 Austin TX 104.00- 1,244.58
11-18 Zelle CR Melvin Spiller TX 75.00 2,230.03
`;

describe('statement noise filter', () => {
  it('flags NFCU mailer chrome as boilerplate', () => {
    expect(isStatementBoilerplate('MARK "X" TO CHANGE')).toBe(true);
    expect(isStatementBoilerplate('DEPOSIT VOUCHER')).toBe(true);
    expect(isStatementBoilerplate('MERRIFIELD VA 22119-3100')).toBe(true);
    expect(isStatementBoilerplate('PO BOX 3100')).toBe(true);
  });

  it('keeps real POS / Zelle lines', () => {
    expect(
      looksLikeTransactionLine(
        '11-14 POS Debit - Debit Card 1685 Transaction 11-13-25 Trader Joe S Austin TX 104.00-',
      ),
    ).toBe(true);
  });

  it('does not emit hundreds of needs-LLM unparsed chrome rows', () => {
    const txns = parseUsStatement(NOISE, 2025);
    expect(txns.every((t) => t.kind !== 'unparsed' || /POS|Zelle/i.test(t.descriptorRaw))).toBe(
      true,
    );
    expect(txns.some((t) => /Trader Joe/i.test(t.merchantClean ?? ''))).toBe(true);
    const bundle = parseStatementByCountry(NOISE, { statementYear: 2025 });
    expect(bundle.needsLlmCount).toBeLessThan(5);
    expect(bundle.deterministicCount).toBeGreaterThanOrEqual(2);
    expect(
      bundle.transactions.every(
        (t) => !/MARK|VOUCHER|MERRIFIELD|PAPERLESS|ADDRESS\/ORDER/i.test(t.descriptorRaw),
      ),
    ).toBe(true);
  });
});
