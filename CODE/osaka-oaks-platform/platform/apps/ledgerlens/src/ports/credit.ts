import type {
  CreditEstimate,
  LiabilityAccount,
  PaydownScenario,
} from '@platform/credit-score';
import {
  estimateFromLiabilities,
  simulatePaydown,
} from '@platform/credit-score';

/**
 * Credit port — bureau-agnostic.
 * Today: liabilities proxy. Later: Array / Experian adapters behind same surface.
 */
export interface CreditPort {
  estimate(accounts: LiabilityAccount[]): CreditEstimate;
  simulate(
    accounts: LiabilityAccount[],
    paydownUsd: number,
    options?: { accountId?: string },
  ): PaydownScenario;
}

export function createLiabilitiesProxyCreditPort(): CreditPort {
  return {
    estimate: estimateFromLiabilities,
    simulate: simulatePaydown,
  };
}

/** Demo liabilities when Plaid is not linked yet. */
export const DEMO_LIABILITIES: LiabilityAccount[] = [
  {
    id: 'demo-card',
    name: 'Demo Visa',
    kind: 'credit_card',
    balance: 3200,
    limit: 8000,
    pastDue: false,
    ageMonths: 42,
    isNew: false,
  },
  {
    id: 'demo-auto',
    name: 'Demo Auto Loan',
    kind: 'auto',
    balance: 14500,
    limit: null,
    ageMonths: 18,
    isNew: false,
  },
  {
    id: 'demo-student',
    name: 'Demo Student Loan',
    kind: 'student',
    balance: 22000,
    limit: null,
    ageMonths: 60,
    isNew: false,
  },
];
