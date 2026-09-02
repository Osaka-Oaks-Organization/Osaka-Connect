import { applyJsonLogic } from './json-logic';
import {
  dollarsToCents,
  formatRunwayMonths,
  localIsoDate,
  medianInt,
  monthsRemaining,
  requiredMonthlyCents,
  runwayHundredths,
} from './cents';
import {
  assertTemplateFacts,
  INSIGHT_RULES,
  renderInsightTemplate,
  type InsightRule,
} from './rules';

export type MatrixPeriod = {
  periodStart: string;
  periodEnd: string;
  inflowCents: number;
  outflowCents: number;
  liquidEndCents: number;
  continuityOk: boolean;
  txnIds: string[];
};

export type InsightSuppression = {
  ruleKey: string;
  reason: 'insufficient_history' | 'zero_median_outflow' | 'missing_facts';
  details: Record<string, string | number | boolean | null>;
};

export type InsightResult = {
  ruleKey: string;
  periodStart: string;
  periodEnd: string;
  severity: number;
  facts: Record<string, string | number>;
  message: string;
  evidence: { sourceTable: string; sourceId: string }[];
};

export type EvaluateInsightsOutput = {
  insights: InsightResult[];
  suppressions: InsightSuppression[];
};

export function buildMatrixPeriods(
  txns: Array<{
    id: string;
    postedDate: string;
    amount: number;
    isTransfer?: boolean;
  }>,
  liquidBalanceCents: number,
  today = localIsoDate(),
): MatrixPeriod[] {
  const byMonth = new Map<string, { outflow: number; inflow: number; ids: string[] }>();
  for (const t of txns) {
    if (t.isTransfer) continue;
    const month = t.postedDate.slice(0, 7);
    const bucket = byMonth.get(month) ?? { outflow: 0, inflow: 0, ids: [] };
    const cents = dollarsToCents(t.amount);
    if (cents < 0) bucket.outflow += Math.abs(cents);
    if (cents > 0) bucket.inflow += cents;
    bucket.ids.push(t.id);
    byMonth.set(month, bucket);
  }

  const months = [...byMonth.keys()].sort();
  return months.map((month, index) => {
    const [y, m] = month.split('-').map(Number);
    const periodStart = `${month}-01`;
    const lastDay = new Date(y!, m!, 0).getDate();
    const periodEnd = `${month}-${String(lastDay).padStart(2, '0')}`;
    const bucket = byMonth.get(month)!;
    return {
      periodStart,
      periodEnd: periodEnd > today ? today : periodEnd,
      inflowCents: bucket.inflow,
      outflowCents: bucket.outflow,
      liquidEndCents: index === months.length - 1 ? liquidBalanceCents : 0,
      continuityOk: true,
      txnIds: bucket.ids,
    };
  });
}

export function evaluateInsights(
  periods: MatrixPeriod[],
  liquidBalanceCents: number,
  rules: InsightRule[] = INSIGHT_RULES,
): EvaluateInsightsOutput {
  const insights: InsightResult[] = [];
  const suppressions: InsightSuppression[] = [];
  const usable = periods.filter((p) => p.continuityOk && p.outflowCents > 0);

  for (const rule of rules) {
    if (usable.length < rule.minPeriods) {
      suppressions.push({
        ruleKey: rule.ruleKey,
        reason: 'insufficient_history',
        details: { usable_periods: usable.length, min_periods: rule.minPeriods },
      });
      continue;
    }

    const window = usable.slice(-Math.max(rule.minPeriods, usable.length));
    const medianOutflow = medianInt(window.map((p) => p.outflowCents));
    if (medianOutflow == null || medianOutflow === 0) {
      suppressions.push({
        ruleKey: rule.ruleKey,
        reason: 'zero_median_outflow',
        details: { usable_periods: window.length },
      });
      continue;
    }

    const facts: Record<string, number> = {
      liquid_balance_cents: liquidBalanceCents,
      median_monthly_outflow_cents: medianOutflow,
    };
    const missing = rule.requires.find((key) => facts[key] == null);
    if (missing) {
      suppressions.push({
        ruleKey: rule.ruleKey,
        reason: 'missing_facts',
        details: { missing },
      });
      continue;
    }

    const fired = applyJsonLogic(rule.predicate, facts);
    if (fired !== true) continue;

    const hundredths = runwayHundredths(liquidBalanceCents, medianOutflow);
    if (hundredths == null) {
      suppressions.push({
        ruleKey: rule.ruleKey,
        reason: 'zero_median_outflow',
        details: {},
      });
      continue;
    }

    const displayFacts: Record<string, string | number> = {
      ...facts,
      runway_months: formatRunwayMonths(hundredths),
    };
    assertTemplateFacts(rule.template, displayFacts);

    const last = window[window.length - 1]!;
    const first = window[0]!;
    insights.push({
      ruleKey: rule.ruleKey,
      periodStart: first.periodStart,
      periodEnd: last.periodEnd,
      severity: rule.severity,
      facts: displayFacts,
      message: renderInsightTemplate(rule.template, displayFacts),
      evidence: last.txnIds.map((id) => ({ sourceTable: 'transaction', sourceId: id })),
    });
  }

  return { insights, suppressions };
}

export type GoalProjection = {
  status: 'active' | 'met' | 'abandoned';
  savedCents: number;
  remainingCents: number;
  monthsRemaining: number;
  requiredMonthlyCents: number;
  onTrack: boolean;
};

export function projectGoal(input: {
  targetCents: number;
  savedCents: number;
  targetDate: string;
  today?: string;
}): GoalProjection {
  const today = input.today ?? localIsoDate();
  const remaining = Math.max(input.targetCents - input.savedCents, 0);
  const months = monthsRemaining(today, input.targetDate);

  if (remaining === 0) {
    return {
      status: 'met',
      savedCents: input.savedCents,
      remainingCents: 0,
      monthsRemaining: Math.max(months, 0),
      requiredMonthlyCents: 0,
      onTrack: true,
    };
  }

  if (months <= 0) {
    return {
      status: 'abandoned',
      savedCents: input.savedCents,
      remainingCents: remaining,
      monthsRemaining: 0,
      requiredMonthlyCents: remaining,
      onTrack: false,
    };
  }

  const required = requiredMonthlyCents(input.targetCents, input.savedCents, months);
  return {
    status: 'active',
    savedCents: input.savedCents,
    remainingCents: remaining,
    monthsRemaining: months,
    requiredMonthlyCents: required,
    onTrack: true,
  };
}
