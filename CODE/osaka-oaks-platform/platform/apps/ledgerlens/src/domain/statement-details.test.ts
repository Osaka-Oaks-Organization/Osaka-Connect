import { describe, expect, it } from 'vitest';
import {
  normalizeJapaneseText,
  parseJapaneseDate,
  parseStatementDetails,
} from './statement-details';

describe('country-aware statement details', () => {
  it('normalizes half-width kana and Japanese eras', () => {
    expect(normalizeJapaneseText('ｶ)ﾆﾎﾝｼﾖｳｼﾞ')).toBe('カ)ニホンシヨウジ');
    expect(parseJapaneseDate('令和8年6月1日')).toBe('2026-06-01');
    expect(parseJapaneseDate('R8.6.4')).toBe('2026-06-04');
  });
  it('extracts requested credit fields', () => {
    const value = parseStatementDetails(
      `Type of Balance: Purchases\nAPR: 17.90%\nDaily Periodic Rate: 0.04904%\nCredit Limit $2,000.00\nOutstanding Principal Balance $1,747.85\nOutstanding Interest Charge $27.56\nOutstanding Fees $10.00\nTotal Outstanding Balance $1,785.41\nAvailable Credit $214.59`,
    );
    expect(value).toMatchObject({
      country: 'US',
      apr: 17.9,
      dailyPeriodicRate: 0.04904,
      creditLimit: 2000,
      outstandingPrincipalBalance: 1747.85,
      outstandingInterestCharge: 27.56,
      outstandingFees: 10,
      totalOutstandingBalance: 1785.41,
      availableCredit: 214.59,
    });
  });
  it('keeps JPY amounts as whole yen', () => {
    const value = parseStatementDetails(
      '令和8年6月1日 振込 カ)ニホンショウジ 1,250\n利用可能額 50,000円',
    );
    expect(value.currencyCode).toBe('JPY');
    expect(value.transactions[0]?.amount).toBe(1250);
  });
  it('links account, card, amount, running balance and verifies the tie-out', () => {
    const value = parseStatementDetails(`
EveryDay Checking - 7155519809
11-14 POS Debit - Debit Card 1685 Transaction 11-13-25 Trader Joe S Austin TX 16.18- 1,123.40
11-14 POS Debit - Debit Card 1685 Transaction 11-13-25 Trader Joe S Austin TX 19.93- 1,103.47
`);
    expect(value.accountNumbers).toContain('7155519809');
    expect(value.transactions[0]).toMatchObject({
      cardLast4: '1685',
      amount: 16.18,
      balance: 1123.4,
      direction: 'debit',
    });
    expect(value.reconciliation).toMatchObject({ checked: 1, matched: 1, status: 'matched' });
  });
});
