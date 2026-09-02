import type { JsonLogic } from './json-logic';

export type InsightRule = {
  ruleKey: string;
  severity: number;
  requires: string[];
  minPeriods: number;
  predicate: JsonLogic;
  template: string;
  evidence: string[];
};

/** Seed row — same JSON as schema/004_insights_goals.sql. Integers, no division. */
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
  evidence: ['statement_ids', 'outflow_transaction_ids'],
};

export const SUBSCRIPTION_PRICE_INCREASE: InsightRule = {
  ruleKey: 'subscription_price_increase',
  severity: 2,
  requires: ['typical_cents', 'last_cents', 'merchant_norm'],
  minPeriods: 3,
  predicate: {
    and: [
      { '>': [{ var: 'last_cents' }, { var: 'typical_cents' }] },
      { '>': [{ var: 'typical_cents' }, 0] },
    ],
  },
  template: '{merchant_norm} went from {typical_display} to {last_display}.',
  evidence: ['transaction_ids'],
};

export const INSIGHT_RULES: InsightRule[] = [EMERGENCY_FUND_THIN];

export function templatePlaceholders(template: string): string[] {
  return [...template.matchAll(/\{([a-z0-9_]+)\}/gi)].map((m) => m[1]!);
}

export function assertTemplateFacts(
  template: string,
  facts: Record<string, string | number | boolean | null>,
): void {
  const missing = templatePlaceholders(template).filter(
    (key) => facts[key] === undefined || facts[key] === null || facts[key] === '',
  );
  if (missing.length) {
    throw new Error(`insight template missing keys: ${missing.join(', ')}`);
  }
}

export function renderInsightTemplate(
  template: string,
  facts: Record<string, string | number | boolean | null>,
): string {
  assertTemplateFacts(template, facts);
  return template.replace(/\{([a-z0-9_]+)\}/gi, (_, key: string) => String(facts[key]));
}
