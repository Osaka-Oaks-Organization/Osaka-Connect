/**
 * Liability shapes compatible with Plaid `/liabilities/get` (subset).
 * Keep vendor-agnostic so Array / Experian adapters can map into this later.
 */

export type LiabilityKind =
  | 'credit_card'
  | 'mortgage'
  | 'student'
  | 'auto'
  | 'personal'
  | 'other';

export interface LiabilityAccount {
  id: string;
  name: string;
  kind: LiabilityKind;
  /** Outstanding balance in USD */
  balance: number;
  /** Credit limit (revolving). Null for installment. */
  limit: number | null;
  /** APR as percent, e.g. 19.9 — optional */
  apr?: number | null;
  /** True if currently delinquent / past due */
  pastDue?: boolean;
  /** Months since opened — optional age signal */
  ageMonths?: number | null;
  /** Soft signal: recent inquiry / new account */
  isNew?: boolean;
}

export type FicoFactorId =
  | 'payment_history'
  | 'utilization'
  | 'age'
  | 'new_credit'
  | 'mix';

/** Public FICO 8-style weights (directional only — not licensed FICO). */
export const FICO_FACTOR_WEIGHTS: Record<FicoFactorId, number> = {
  payment_history: 0.35,
  utilization: 0.3,
  age: 0.15,
  new_credit: 0.1,
  mix: 0.1,
};

export interface FactorScore {
  id: FicoFactorId;
  weight: number;
  /** 0–100 component score before weighting */
  score: number;
  detail: string;
}

export interface CreditEstimate {
  /** 300–850 directional band */
  score: number;
  band: 'poor' | 'fair' | 'good' | 'very_good' | 'exceptional';
  factors: FactorScore[];
  utilization: number;
  totalBalance: number;
  totalLimit: number;
  disclaimer: string;
  source: 'liabilities_proxy';
}

export interface PaydownScenario {
  paydownUsd: number;
  before: CreditEstimate;
  after: CreditEstimate;
  scoreDelta: number;
  utilizationBefore: number;
  utilizationAfter: number;
}

export const CREDIT_PROXY_DISCLAIMER =
  'Directional estimate only — not a FICO® Score or consumer report. Real bureau scores require FCRA permissible purpose and a bureau/reseller contract (e.g. Array, Experian).';
