import { describe, expect, it } from 'vitest';
import { parseStatementByCountry } from './statement-dispatch';

describe('statement country dispatcher', () => {
  it('routes Japanese statements and preserves whole-yen amounts', () => {
    const parsed = parseStatementByCountry('令和8年6月1日 振込 ｶ)ﾆﾎﾝｼﾖｳｼﾞ 1,250円');
    expect(parsed.country).toBe('JP');
    expect(parsed.currency).toBe('JPY');
    expect(parsed.transactions[0]).toMatchObject({ amount: 1250, transactionDate: '2026-06-01' });
    expect(parsed.transactions[0]?.merchantClean).toContain('株式会社');
  });

  it('extracts the credit balance and rate table', () => {
    const parsed = parseStatementByCountry(
      `Credit Limit $2,000.00\nAvailable Credit $214.59\nPurchases APR 17.90% Daily Periodic Rate 0.04904% Interest Charge $27.56`,
    );
    expect(parsed.creditCardSummary).toMatchObject({ creditLimit: 2000, availableCredit: 214.59 });
    expect(parsed.creditCardSummary?.rateRows[0]).toMatchObject({
      balanceType: 'purchases',
      aprPercent: 17.9,
      dailyPeriodicRate: 0.04904,
      interestCharge: 27.56,
    });
  });
});
