import { describe, expect, it } from 'vitest';
import {
  extractDescriptorCandidates,
  parseDescriptor,
  parseDescriptors,
} from './descriptor-parser';
import { parseStatementLedgerLines } from './pdf-amounts';
import { parseUsStatement } from './statement-txn-us';

const SAMPLE = `
EveryDay Checking - 7155519809
11-14 POS Debit - Debit Card 1685 Transaction 11-13-25 Trader Joe S #45 211 W Austin TX 104.00- 1,244.58
11-14 POS Debit - Debit Card 1685 11-14-25 The Ups Store 5573 512-8686398 TX 12.50- 1,232.08
11-17 POS Debit - Debit Card 1685 11-15-25 Apple Cash Balance 1infiniteloop CA 50.00- 5,855.03
11-17 Transfer To Shares
Osaka Oaks LLC 3,700.00- 2,155.03
11-18 Zelle CR Melvin Spiller TX 75.00 2,230.03
11-14 Deposit - ACH Paid From DFAS-Cleveland Dcps Spcls 01Afd3 4,893.28 5,996.75
11-14 ATM Withdrawal 11-14-25 Wells Fargo Ban Austin TX 100.00- 5,896.75
11-15 POS Credit - Debit Card 1685 Transaction 11-14-25 Trader Joe S Austin TX 10.00 5,906.75
`;

describe('credit-union statement ledger population', () => {
  it('extracts dated POS lines as descriptor candidates', () => {
    const cands = extractDescriptorCandidates(SAMPLE);
    expect(cands.length).toBeGreaterThanOrEqual(5);
    expect(cands.some((l) => /Trader Joe/i.test(l))).toBe(true);
  });

  it('parses POS Debit with Transaction keyword + merchant/city', () => {
    const r = parseDescriptor(
      '11-14 POS Debit - Debit Card 1685 Transaction 11-13-25 Trader Joe S #45 211 W Austin TX 104.00-',
    );
    expect(r.channel).toBe('pos_debit');
    expect(r.cardLast4).toBe('1685');
    expect(r.city?.toLowerCase()).toBe('austin');
    expect(r.state).toBe('TX');
    expect(r.merchantName || r.merchantBlob).toMatch(/Trader Joe/i);
  });

  it('builds review amounts from trailing-minus rows', () => {
    const hits = parseStatementLedgerLines(SAMPLE);
    expect(hits.length).toBeGreaterThanOrEqual(5);
    const tj = hits.find((h) => /Trader Joe/i.test(h.context));
    expect(tj?.amount).toBe(104);
    expect(tj?.suggestedFlow).toBe('expense');
    const dep = hits.find((h) => /DFAS/i.test(h.context));
    expect(dep?.suggestedFlow).toBe('income');
  });

  it('US Stage-2 fills merchant + amount + transfer counterparty', () => {
    const txns = parseUsStatement(SAMPLE, 2025).filter((t) => t.kind !== 'unparsed');
    expect(txns.length).toBeGreaterThanOrEqual(5);
    const pos = txns.find((t) => /Trader Joe/i.test(t.merchantClean ?? ''));
    expect(pos?.amount).toBe(104);
    expect(pos?.city?.toLowerCase()).toBe('austin');
    const xfer = txns.find((t) => t.kind.startsWith('transfer'));
    expect(xfer?.counterparty).toMatch(/Osaka Oaks/i);
    expect(xfer?.amount).toBe(3700);
    const refund = txns.find((t) => t.kind === 'pos_credit');
    expect(refund?.direction).toBe('credit');
    expect(refund?.amount).toBe(10);
    const batch = parseDescriptors(extractDescriptorCandidates(SAMPLE));
    expect(batch.records.filter((r) => r.channel === 'pos_debit').length).toBeGreaterThanOrEqual(
      2,
    );
  });
});
