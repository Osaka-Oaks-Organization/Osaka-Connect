import {
  CREDIT_PROXY_DISCLAIMER,
  FICO_FACTOR_WEIGHTS,
  type CreditEstimate,
  type FactorScore,
  type FicoFactorId,
  type LiabilityAccount,
  type PaydownScenario,
} from './types';

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

function bandFor(score: number): CreditEstimate['band'] {
  if (score < 580) return 'poor';
  if (score < 670) return 'fair';
  if (score < 740) return 'good';
  if (score < 800) return 'very_good';
  return 'exceptional';
}

function revolving(accounts: LiabilityAccount[]): LiabilityAccount[] {
  return accounts.filter((a) => a.kind === 'credit_card' && (a.limit ?? 0) > 0);
}

function utilizationOf(accounts: LiabilityAccount[]): {
  utilization: number;
  totalBalance: number;
  totalLimit: number;
} {
  const rev = revolving(accounts);
  const totalBalance = rev.reduce((s, a) => s + Math.max(0, a.balance), 0);
  const totalLimit = rev.reduce((s, a) => s + Math.max(0, a.limit ?? 0), 0);
  const utilization = totalLimit > 0 ? totalBalance / totalLimit : 0;
  return { utilization, totalBalance, totalLimit };
}

/** Map utilization → 0–100 (lower util is better). */
function scoreUtilization(util: number): number {
  if (util <= 0.1) return 98;
  if (util <= 0.3) return 85;
  if (util <= 0.5) return 65;
  if (util <= 0.7) return 45;
  if (util <= 0.9) return 25;
  return 10;
}

function scorePaymentHistory(accounts: LiabilityAccount[]): FactorScore {
  const delinquent = accounts.filter((a) => a.pastDue).length;
  const n = Math.max(1, accounts.length);
  const ratio = delinquent / n;
  const score = clamp(100 - ratio * 100 - delinquent * 15, 5, 100);
  return {
    id: 'payment_history',
    weight: FICO_FACTOR_WEIGHTS.payment_history,
    score,
    detail:
      delinquent === 0
        ? 'No past-due flags on linked liabilities'
        : `${delinquent} account(s) marked past due`,
  };
}

function scoreAge(accounts: LiabilityAccount[]): FactorScore {
  const ages = accounts
    .map((a) => a.ageMonths)
    .filter((m): m is number => typeof m === 'number' && m >= 0);
  const avg = ages.length ? ages.reduce((s, m) => s + m, 0) / ages.length : 24;
  // ~7 years average → strong
  const score = clamp((avg / (7 * 12)) * 100, 20, 100);
  return {
    id: 'age',
    weight: FICO_FACTOR_WEIGHTS.age,
    score,
    detail: ages.length
      ? `Avg account age ~${(avg / 12).toFixed(1)} years`
      : 'Age unknown — neutral assumption (~2y)',
  };
}

function scoreNewCredit(accounts: LiabilityAccount[]): FactorScore {
  const news = accounts.filter((a) => a.isNew).length;
  const score = clamp(100 - news * 18, 25, 100);
  return {
    id: 'new_credit',
    weight: FICO_FACTOR_WEIGHTS.new_credit,
    score,
    detail:
      news === 0
        ? 'No new-account flags'
        : `${news} recently opened account(s)`,
  };
}

function scoreMix(accounts: LiabilityAccount[]): FactorScore {
  const kinds = new Set(accounts.map((a) => a.kind));
  const score = clamp(kinds.size * 22, 25, 100);
  return {
    id: 'mix',
    weight: FICO_FACTOR_WEIGHTS.mix,
    score,
    detail: `${kinds.size} liability type(s): ${[...kinds].join(', ') || 'none'}`,
  };
}

/**
 * Build a directional 300–850 estimate from liability snapshot.
 * Does NOT call a bureau. Suitable for consumer education / "what if" UX.
 */
export function estimateFromLiabilities(
  accounts: LiabilityAccount[],
): CreditEstimate {
  const { utilization, totalBalance, totalLimit } = utilizationOf(accounts);

  const factors: FactorScore[] = [
    scorePaymentHistory(accounts),
    {
      id: 'utilization',
      weight: FICO_FACTOR_WEIGHTS.utilization,
      score: scoreUtilization(utilization),
      detail: totalLimit
        ? `Revolving utilization ${(utilization * 100).toFixed(0)}% ($${totalBalance.toFixed(0)} / $${totalLimit.toFixed(0)})`
        : 'No revolving limits — utilization neutral',
    },
    scoreAge(accounts),
    scoreNewCredit(accounts),
    scoreMix(accounts),
  ];

  const weighted =
    factors.reduce((s, f) => s + f.score * f.weight, 0) /
    factors.reduce((s, f) => s + f.weight, 0);

  // Map 0–100 → 300–850
  const score = Math.round(300 + (weighted / 100) * 550);

  return {
    score: clamp(score, 300, 850),
    band: bandFor(score),
    factors,
    utilization,
    totalBalance,
    totalLimit,
    disclaimer: CREDIT_PROXY_DISCLAIMER,
    source: 'liabilities_proxy',
  };
}

/** Simulate paying down revolving balances (highest utilization first). */
export function simulatePaydown(
  accounts: LiabilityAccount[],
  paydownUsd: number,
  options?: { accountId?: string },
): PaydownScenario {
  const before = estimateFromLiabilities(accounts);
  const remaining = Math.max(0, paydownUsd);
  const next = accounts.map((a) => ({ ...a }));

  let budget = remaining;
  const rev = next
    .filter((a) => {
      if (options?.accountId) return a.id === options.accountId;
      return a.kind === 'credit_card' && (a.limit ?? 0) > 0;
    })
    .sort((a, b) => {
      const ua = a.balance / (a.limit || 1);
      const ub = b.balance / (b.limit || 1);
      return ub - ua;
    });

  for (const acct of rev) {
    if (budget <= 0) break;
    const pay = Math.min(budget, Math.max(0, acct.balance));
    acct.balance -= pay;
    budget -= pay;
  }

  const after = estimateFromLiabilities(next);
  return {
    paydownUsd: remaining,
    before,
    after,
    scoreDelta: after.score - before.score,
    utilizationBefore: before.utilization,
    utilizationAfter: after.utilization,
  };
}

export function factorLabel(id: FicoFactorId): string {
  switch (id) {
    case 'payment_history':
      return 'Payment history';
    case 'utilization':
      return 'Credit utilization';
    case 'age':
      return 'Age of credit';
    case 'new_credit':
      return 'New credit';
    case 'mix':
      return 'Credit mix';
  }
}
