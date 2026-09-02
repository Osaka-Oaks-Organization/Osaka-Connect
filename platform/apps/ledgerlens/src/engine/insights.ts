/**
 * Stage 10 insight evaluation. Port of engine/app/insights/evaluate.py.
 * Consumes matrix periods only — never raw transactions.
 */
import { applyJsonLogic, type JsonLogic } from './jsonlogic';
import {
  percentileDisc50,
  renderTemplate,
  runwayMonthsLabel,
  TemplateFactsError,
} from './insight-math';

export type MatrixPeriod = {
  periodStart: string;
  periodEnd: string;
  inflowCents: number;
  outflowCents: number;
  liquidBalanceCents: number;
  reconciled: boolean;
  statementIds?: number[];
  matrixCellIds?: number[];
};

export type InsightRule = {
  ruleKey: string;
  severity: number;
  requires: string[];
  minPeriods: number;
  predicate: JsonLogic;
  template: string;
  evidence: string[];
  enabled?: boolean;
};

export type InsightResult = {
  ruleKey: string;
  emitted: boolean;
  suppressed:
    | 'insufficient_history'
    | 'zero_median_outflow'
    | 'predicate_false'
    | 'missing_required_fact'
    | 'invalid_predicate'
    | null;
  severity: number | null;
  facts: Record<string, unknown> | null;
  message: string | null;
  evidence: Array<{ sourceTable: string; sourceId: number }>;
  periodCount: number;
};

export const EMERGENCY_FUND_THIN: InsightRule = {
  ruleKey: 'emergency_fund_thin',
  severity: 2,
  requires: ['liquid_balance_cents', 'median_monthly_outflow_cents'],
  minPeriods: 3,
  predicate: {
    and: [
      { '>': [{ var: 'median_monthly_outflow_cents' }, 0] },
      {
        '<': [
          { '*': [{ var: 'liquid_balance_cents' }, 100] },
          { '*': [{ var: 'median_monthly_outflow_cents' }, 300] },
        ],
      },
    ],
  },
  template:
    'At {runway_months} months of coverage, your emergency fund is below the 3-month benchmark.',
  evidence: ['statement_ids'],
};

export const SEED_INSIGHT_RULES: InsightRule[] = [EMERGENCY_FUND_THIN];

export function evaluateInsights(
  periods: MatrixPeriod[],
  rules: InsightRule[] = SEED_INSIGHT_RULES,
): InsightResult[] {
  return rules.filter((r) => r.enabled !== false).map((rule) => evaluateRule(rule, periods));
}

export function evaluateRule(rule: InsightRule, periods: MatrixPeriod[]): InsightResult {
  const usable = periods.filter((p) => p.reconciled);
  if (usable.length < rule.minPeriods) {
    return blank(rule.ruleKey, 'insufficient_history', usable.length);
  }
  const latest = usable.reduce((a, b) => (a.periodEnd >= b.periodEnd ? a : b));
  const median = percentileDisc50(usable.map((p) => p.outflowCents));
  if (median == null || median === 0) {
    return blank(rule.ruleKey, 'zero_median_outflow', usable.length);
  }
  const facts: Record<string, unknown> = {
    liquid_balance_cents: latest.liquidBalanceCents,
    median_monthly_outflow_cents: median,
    runway_months: runwayMonthsLabel(latest.liquidBalanceCents, median),
    period_start: latest.periodStart,
    period_end: latest.periodEnd,
    statement_ids: latest.statementIds ?? [],
  };
  const missing = rule.requires.filter((name) => !(name in facts));
  if (missing.length) {
    return blank(rule.ruleKey, 'missing_required_fact', usable.length);
  }
  let fired = false;
  try {
    fired = Boolean(applyJsonLogic(rule.predicate, facts));
  } catch {
    return blank(rule.ruleKey, 'invalid_predicate', usable.length);
  }
  if (!fired) {
    return {
      ...blank(rule.ruleKey, 'predicate_false', usable.length),
      facts,
    };
  }
  const message = renderTemplate(rule.template, facts);
  const evidence = [
    ...(latest.statementIds ?? []).map((sourceId) => ({
      sourceTable: 'statement',
      sourceId,
    })),
    ...(latest.matrixCellIds ?? []).map((sourceId) => ({
      sourceTable: 'matrix_cell',
      sourceId,
    })),
  ];
  return {
    ruleKey: rule.ruleKey,
    emitted: true,
    suppressed: null,
    severity: rule.severity,
    facts,
    message,
    evidence,
    periodCount: usable.length,
  };
}

function blank(
  ruleKey: string,
  suppressed: NonNullable<InsightResult['suppressed']>,
  periodCount: number,
): InsightResult {
  return {
    ruleKey,
    emitted: false,
    suppressed,
    severity: null,
    facts: null,
    message: null,
    evidence: [],
    periodCount,
  };
}

export { TemplateFactsError };
