import { describe, expect, it } from 'vitest';
import { applyJsonLogic } from './jsonlogic';
import {
  percentileDisc50,
  requiredMonthlyCents,
  renderTemplate,
  runwayBarFill,
  runwayMonthsLabel,
  TemplateFactsError,
} from './insight-math';
import { EMERGENCY_FUND_THIN, evaluateInsights, type MatrixPeriod } from './insights';
import { detectContributions, projectGoal } from './goals';

function month(n: number, outflow: number, liquid: number, reconciled = true): MatrixPeriod {
  const mm = String(n).padStart(2, '0');
  return {
    periodStart: `2026-${mm}-01`,
    periodEnd: `2026-${mm}-28`,
    inflowCents: 400000,
    outflowCents: outflow,
    liquidBalanceCents: liquid,
    reconciled,
    statementIds: [n],
  };
}

describe('stage 10 insights', () => {
  it('uses percentile_disc rather than a mean', () => {
    expect(percentileDisc50([10, 100, 20])).toBe(20);
  });

  it('ceiling-divides required contributions in cents', () => {
    expect(requiredMonthlyCents(500_000, 120_000, 8)).toBe(47_500);
    expect(requiredMonthlyCents(500_000, 120_000, 0)).toBeNull();
  });

  it('formats runway without floats', () => {
    expect(runwayMonthsLabel(169_472, 317_666)).toBe('0.53');
    expect(runwayBarFill(169_472, 317_666)).toBe(53);
  });

  it('refuses a template with a missing placeholder', () => {
    expect(() =>
      renderTemplate('Based on your {label} and {amount}', { amount: '1' }),
    ).toThrow(TemplateFactsError);
  });

  it('evaluates emergency_fund_thin in integers', () => {
    expect(
      applyJsonLogic(EMERGENCY_FUND_THIN.predicate, {
        liquid_balance_cents: 169_472,
        median_monthly_outflow_cents: 317_666,
      }),
    ).toBe(true);
    expect(
      applyJsonLogic(EMERGENCY_FUND_THIN.predicate, {
        liquid_balance_cents: 1_000_000,
        median_monthly_outflow_cents: 317_666,
      }),
    ).toBe(false);
  });

  it('suppresses unless three reconciled periods exist', () => {
    const short = evaluateInsights([month(1, 1000, 100), month(2, 1000, 100)]);
    expect(short[0]?.suppressed).toBe('insufficient_history');
    const dropped = evaluateInsights([
      month(1, 300_000, 50_000),
      month(2, 300_000, 50_000),
      month(3, 300_000, 50_000, false),
    ]);
    expect(dropped[0]?.suppressed).toBe('insufficient_history');
  });

  it('emits a thin-runway insight with evidence ids', () => {
    const hit = evaluateInsights([
      month(1, 317_666, 169_472),
      month(2, 317_666, 169_472),
      month(3, 317_666, 169_472),
    ])[0];
    expect(hit?.emitted).toBe(true);
    expect(hit?.facts?.runway_months).toBe('0.53');
    expect(hit?.message).toContain('0.53 months');
    expect(hit?.evidence).toEqual([{ sourceTable: 'statement', sourceId: 3 }]);
  });

  it('never projects a negative contribution after the target date', () => {
    const proj = projectGoal({
      targetCents: 500_000,
      savedCents: 10_000,
      targetDate: new Date(2020, 0, 1),
      today: new Date(2026, 8, 2),
    });
    expect(proj.status).toBe('abandoned');
    expect(proj.requiredCents).toBeNull();
  });

  it('detects contributions from ledger rows', () => {
    const hits = detectContributions({
      goalName: 'Emergency fund',
      fundingEntityId: 9,
      transactions: [
        {
          id: 1,
          entityId: 9,
          descriptionNorm: 'TRANSFER TO EMERGENCY FUND',
          amountCents: 25_000,
          categoryKind: 'transfer',
        },
        {
          id: 2,
          entityId: 9,
          descriptionNorm: 'STARBUCKS',
          amountCents: -650,
          categoryKind: 'expense',
        },
      ],
    });
    expect(hits).toHaveLength(1);
    expect(hits[0]?.transactionId).toBe(1);
  });
});
