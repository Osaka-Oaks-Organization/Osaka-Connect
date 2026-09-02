import { describe, expect, it } from 'vitest';
import { applyJsonLogic, JsonLogicError } from './json-logic';
import { ceilDiv, formatRunwayMonths, requiredMonthlyCents, runwayHundredths } from './cents';
import { EMERGENCY_FUND_THIN, assertTemplateFacts, renderInsightTemplate } from './rules';
import { buildMatrixPeriods, evaluateInsights, projectGoal } from './evaluate';
import { detectGoalContributions } from './contributions';

describe('integer cents', () => {
  it('ceiling-divides remaining contribution', () => {
    expect(ceilDiv(100, 3)).toBe(34);
    expect(requiredMonthlyCents(500_000, 125_000, 5)).toBe(75_000);
  });

  it('runway is hundredths with no float in the comparison', () => {
    // $1,694.72 / $3,176.66 ≈ 0.53 months
    expect(runwayHundredths(169_472, 317_666)).toBe(53);
    expect(formatRunwayMonths(53)).toBe('0.53');
  });
});

describe('JSONLogic', () => {
  it('fires emergency_fund_thin on the NFCU screenshot numbers', () => {
    const fired = applyJsonLogic(EMERGENCY_FUND_THIN.predicate, {
      liquid_balance_cents: 169_472,
      median_monthly_outflow_cents: 317_666,
    });
    expect(fired).toBe(true);
  });

  it('does not fire at a 3-month runway', () => {
    const fired = applyJsonLogic(EMERGENCY_FUND_THIN.predicate, {
      liquid_balance_cents: 900_000,
      median_monthly_outflow_cents: 300_000,
    });
    expect(fired).toBe(false);
  });

  it('rejects unknown operators instead of evaluating strings', () => {
    expect(() => applyJsonLogic({ eval: '1+1' } as never, {})).toThrow(JsonLogicError);
  });
});

describe('template gating', () => {
  it('refuses to render when a placeholder has no fact', () => {
    expect(() =>
      assertTemplateFacts(EMERGENCY_FUND_THIN.template, {
        liquid_balance_cents: 1,
        median_monthly_outflow_cents: 1,
      }),
    ).toThrow(/runway_months/);
  });

  it('renders a complete card copy string', () => {
    expect(
      renderInsightTemplate(EMERGENCY_FUND_THIN.template, { runway_months: '0.53' }),
    ).toBe(
      'At 0.53 months of coverage, your emergency fund is below the 3-month benchmark.',
    );
  });
});

describe('evaluateInsights gating', () => {
  it('suppresses with insufficient_history under 3 periods', () => {
    const out = evaluateInsights(
      [
        {
          periodStart: '2026-07-01',
          periodEnd: '2026-07-31',
          inflowCents: 0,
          outflowCents: 100_000,
          liquidEndCents: 50_000,
          continuityOk: true,
          txnIds: ['a'],
        },
      ],
      50_000,
    );
    expect(out.insights).toEqual([]);
    expect(out.suppressions[0]?.reason).toBe('insufficient_history');
  });

  it('excludes failed continuity and suppresses if that drops under 3', () => {
    const periods = [1, 2, 3, 4].map((n) => ({
      periodStart: `2026-0${n}-01`,
      periodEnd: `2026-0${n}-28`,
      inflowCents: 0,
      outflowCents: 300_000,
      liquidEndCents: 50_000,
      continuityOk: n !== 2,
      txnIds: [`t${n}`],
    }));
    const out = evaluateInsights(periods, 50_000);
    expect(out.insights).toHaveLength(1);
    expect(out.insights[0]?.facts.runway_months).toBe('0.16');
    expect(out.insights[0]?.evidence[0]?.sourceTable).toBe('transaction');
  });

  it('builds month buckets from the ledger then fires the rule', () => {
    const periods = buildMatrixPeriods(
      [
        { id: '1', postedDate: '2026-01-05', amount: -3100 },
        { id: '2', postedDate: '2026-02-05', amount: -3200 },
        { id: '3', postedDate: '2026-03-05', amount: -3176.66 },
        { id: '4', postedDate: '2026-03-20', amount: 200 },
      ],
      169_472,
    );
    expect(periods).toHaveLength(3);
    const out = evaluateInsights(periods, 169_472);
    expect(out.insights[0]?.ruleKey).toBe('emergency_fund_thin');
    expect(out.insights[0]?.message).toContain('0.53');
  });
});

describe('goal projection', () => {
  it('never projects a negative contribution after the target date', () => {
    const p = projectGoal({
      targetCents: 500_000,
      savedCents: 100_000,
      targetDate: '2026-01-01',
      today: '2026-09-02',
    });
    expect(p.status).toBe('abandoned');
    expect(p.requiredMonthlyCents).toBe(400_000);
  });

  it('marks met when saved >= target', () => {
    const p = projectGoal({
      targetCents: 100_000,
      savedCents: 100_000,
      targetDate: '2026-12-01',
      today: '2026-09-02',
    });
    expect(p.status).toBe('met');
    expect(p.requiredMonthlyCents).toBe(0);
  });
});

describe('contribution detector', () => {
  it('links inbound funding-account rows, not typed amounts', () => {
    const hits = detectGoalContributions('acct-1', [
      { id: 't1', accountId: 'acct-1', amount: 200, isTransfer: true },
      { id: 't2', accountId: 'acct-1', amount: -50 },
      { id: 't3', accountId: 'acct-2', amount: 200 },
    ]);
    expect(hits).toEqual([
      {
        transactionId: 't1',
        amountCents: 20_000,
        matchRule: 'transfer_to_funding_account',
        confidence: 90,
      },
    ]);
  });
});
