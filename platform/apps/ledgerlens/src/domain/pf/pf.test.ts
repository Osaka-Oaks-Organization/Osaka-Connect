import { describe, expect, it } from 'vitest';
import { classifyLine, rememberOverride } from './categorize';
import { cleanMerchant, resolveVendorBrand } from './merchant';
import { detectRecurring } from './recurring';
import { evaluateBudget, safeToSpend } from './budget';
import { netWorthFromAccounts, goalProgress } from './net-worth';
import { matchReceiptToTransaction } from './receipt';
import { firstMatchingRule } from './rules';

describe('merchant clean', () => {
  it('turns POS garbage into a display name', () => {
    expect(cleanMerchant('SQ *BLUE BOTTLE 8829 OAKLAND CA')).toBe(
      'Blue Bottle Coffee',
    );
    expect(cleanMerchant('STARBUCKS STORE 1234')).toBe('Starbucks');
  });

  it('attaches a logo domain for a known vendor', () => {
    const brand = resolveVendorBrand('NETFLIX.COM');
    expect(brand?.name).toBe('Netflix');
    expect(brand?.domain).toBe('netflix.com');
    expect(brand?.logoUrl).toContain('netflix.com');
  });
});

describe('categorize pipeline', () => {
  it('never overwrites a user category on re-sync', () => {
    const v = classifyLine({
      merchantRaw: 'SQ *BLUE BOTTLE 8829',
      amount: -6.5,
      existingSource: 'user',
      existingCategorySlug: 'dining',
    });
    expect(v.categorySlug).toBe('dining');
    expect(v.categorySource).toBe('user');
  });

  it('applies first-match user rules then stores training', () => {
    const v = classifyLine(
      { merchantRaw: 'SQ *BLUE BOTTLE 8829', amount: -6.5 },
      {
        userRules: [
          {
            match: { merchant_contains: 'BLUE BOTTLE', amount_lt: 25 },
            set: { category: 'Coffee Shops' },
          },
        ],
      },
    );
    expect(v.categorySlug).toBe('coffee_shops');
    expect(v.categorySource).toBe('rule');
    const mem = rememberOverride('SQ *BLUE BOTTLE 8829', 'dining');
    const learned = classifyLine(
      { merchantRaw: 'SQ *BLUE BOTTLE 8829', amount: -4 },
      { memory: [mem] },
    );
    expect(learned.categorySource).toBe('user');
    expect(learned.categorySlug).toBe('dining');
  });

  it('marks own-account moves as transfers', () => {
    const hit = firstMatchingRule(
      [
        {
          match: { account_type: 'depository', counter_account: 'own' },
          set: { is_transfer: true, category: 'Transfer' },
        },
      ],
      {
        merchantRaw: 'ONLINE TRANSFER TO SAVINGS',
        merchantClean: 'Online Transfer To Savings',
        amount: -500,
        accountType: 'depository',
        counterAccountOwn: true,
      },
    );
    expect(hit?.set.is_transfer).toBe(true);
  });

  it('classifies Starbucks as coffee via merchant map', () => {
    const v = classifyLine({ merchantRaw: 'STARBUCKS STORE 4417', amount: -5.25 });
    expect(v.merchantClean).toBe('Starbucks');
    expect(v.categorySlug).toBe('coffee_shops');
  });
});

describe('recurring detection', () => {
  it('clusters monthly subscriptions by merchant + amount + 28–32d', () => {
    const series = detectRecurring([
      { id: '1', merchantClean: 'Netflix', postedDate: '2026-01-04', amount: -15.99 },
      { id: '2', merchantClean: 'Netflix', postedDate: '2026-02-04', amount: -15.99 },
      { id: '3', merchantClean: 'Netflix', postedDate: '2026-03-04', amount: -16.49 },
    ]);
    expect(series).toHaveLength(1);
    expect(series[0].cadence).toBe('monthly');
    expect(series[0].observations).toBe(3);
  });
});

describe('budget models', () => {
  it('forecast leftover does not affect next month; envelope rolls negative', () => {
    const forecast = evaluateBudget('forecast', [
      { categorySlug: 'groceries', assigned: 400, spent: 320 },
    ]);
    expect(forecast[0].state).toBe('under');
    expect(forecast[0].remaining).toBe(80);

    const envelope = evaluateBudget('envelope', [
      { categorySlug: 'groceries', assigned: 400, spent: 450, rolledIn: 0 },
    ]);
    expect(envelope[0].state).toBe('over');
    expect(envelope[0].remaining).toBe(-50);
  });

  it('safe-to-spend sums leftover envelopes', () => {
    const bars = evaluateBudget('envelope', [
      { categorySlug: 'groceries', assigned: 400, spent: 300 },
      { categorySlug: 'dining', assigned: 100, spent: 100 },
    ]);
    expect(safeToSpend(bars, 0)).toBe(100);
  });
});

describe('net worth and goals', () => {
  it('assets minus liabilities', () => {
    expect(
      netWorthFromAccounts([
        { type: 'depository', currentBal: 2400 },
        { type: 'investment', currentBal: 10000 },
        { type: 'credit', currentBal: 1200 },
        { type: 'loan', currentBal: 8000 },
      ]),
    ).toBe(3200);
  });

  it('goal progress is current ÷ target', () => {
    const g = goalProgress({
      targetAmount: 5000,
      currentBalance: 1250,
      targetDate: '2026-06-30',
      today: new Date('2026-03-01'),
    });
    expect(g.ratio).toBeCloseTo(0.25);
    expect(g.remaining).toBe(3750);
  });
});

describe('receipt match', () => {
  it('fuzzy-matches amount + date window', () => {
    const hit = matchReceiptToTransaction(
      { total: 12.47, date: '2026-04-12', merchantHint: 'Blue Bottle' },
      [
        { id: 'a', postedDate: '2026-04-11', amount: -12.47, merchantClean: 'Blue Bottle Coffee' },
        { id: 'b', postedDate: '2026-04-01', amount: -12.47, merchantClean: 'Other' },
      ],
    );
    expect(hit?.id).toBe('a');
  });
});
