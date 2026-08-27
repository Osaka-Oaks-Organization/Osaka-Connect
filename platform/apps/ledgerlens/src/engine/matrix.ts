/**
 * Recurrence, DTI, utilization, payoff.
 * Port of engine/app/pipeline/matrix.py — arithmetic only, no model.
 */

import type { Cadence, CardSnapshot, RecurringStream, StatementTxn } from './types';

export const CADENCE_BANDS: Record<
  Exclude<Cadence, 'irregular'>,
  { minDays: number; maxDays: number; periodsPerYear: number }
> = {
  weekly: { minDays: 6, maxDays: 8, periodsPerYear: 52 },
  biweekly: { minDays: 12, maxDays: 16, periodsPerYear: 26 },
  semimonthly: { minDays: 14, maxDays: 17, periodsPerYear: 24 },
  monthly: { minDays: 27, maxDays: 34, periodsPerYear: 12 },
  quarterly: { minDays: 85, maxDays: 96, periodsPerYear: 4 },
};

export function detectCadence(dates: Date[]): { cadence: Cadence; regularity: number } {
  if (dates.length < 3) return { cadence: 'irregular', regularity: 0 };
  const ds = [...dates].sort((a, b) => a.getTime() - b.getTime());
  const gaps = ds.slice(1).map((b, i) => Math.round((b.getTime() - ds[i].getTime()) / 86400000));
  const medianGap = [...gaps].sort((a, b) => a - b)[Math.floor(gaps.length / 2)];

  for (const [name, band] of Object.entries(CADENCE_BANDS) as Array<
    [Exclude<Cadence, 'irregular'>, (typeof CADENCE_BANDS)['weekly']]
  >) {
    if (medianGap >= band.minDays && medianGap <= band.maxDays) {
      const inband = gaps.filter((g) => g >= band.minDays && g <= band.maxDays).length;
      return { cadence: name, regularity: Math.round((inband / gaps.length) * 1000) / 1000 };
    }
  }
  return { cadence: 'irregular', regularity: 0 };
}

/** Biweekly is 26/12 periods/month, not 2. */
export function monthlyEquivalent(amountCents: number, cadence: Cadence): number {
  const perYear = CADENCE_BANDS[cadence as Exclude<Cadence, 'irregular'>]?.periodsPerYear ?? 12;
  return Math.round((amountCents * perYear) / 12);
}

function iso(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function buildStreams(
  txns: StatementTxn[],
  kind: StatementTxn['categoryKind'],
): RecurringStream[] {
  const grouped = new Map<string, StatementTxn[]>();
  for (const t of txns.filter((x) => x.categoryKind === kind)) {
    const list = grouped.get(t.descriptionNorm) ?? [];
    list.push(t);
    grouped.set(t.descriptionNorm, list);
  }

  const rows: RecurringStream[] = [];
  for (const [name, g] of grouped) {
    if (g.length < 3) continue;
    const amts = g.map((t) => Math.abs(t.amountCents)).sort((a, b) => a - b);
    const q1 = amts[Math.floor((amts.length - 1) * 0.25)];
    const q3 = amts[Math.floor((amts.length - 1) * 0.75)];
    const iqr = q3 - q1;
    let core = g.filter((t) => {
      const a = Math.abs(t.amountCents);
      return a >= q1 - 1.5 * iqr && a <= q3 + 1.5 * iqr;
    });
    if (core.length < 3) core = g;

    const dates = core.map((t) => new Date(t.postDate));
    const { cadence, regularity } = detectCadence(dates);
    const absAmts = core.map((t) => Math.abs(t.amountCents)).sort((a, b) => a - b);
    const median = absAmts[Math.floor(absAmts.length / 2)];
    const mean = absAmts.reduce((s, n) => s + n, 0) / absAmts.length;
    const variance =
      absAmts.reduce((s, n) => s + (n - mean) ** 2, 0) / Math.max(absAmts.length - 1, 1);
    const std = Math.sqrt(variance);
    const cv = median ? std / median : 1;

    rows.push({
      name,
      cadence,
      regularity,
      medianCents: median,
      monthlyEquivCents: monthlyEquivalent(median, cadence),
      observations: core.length,
      stability: Math.round(Math.max(0, 1 - cv) * 1000) / 1000,
      firstSeen: iso(new Date(Math.min(...dates.map((d) => d.getTime())))),
      lastSeen: iso(new Date(Math.max(...dates.map((d) => d.getTime())))),
    });
  }
  return rows.sort((a, b) => b.monthlyEquivCents - a.monthlyEquivCents);
}

export type MonthBucket = {
  month: string;
  incomeCents: number;
  debtCents: number;
  expenseCents: number;
  netCents: number;
};

export function cashflowMatrix(txns: StatementTxn[]): MonthBucket[] {
  const map = new Map<string, MonthBucket>();
  for (const t of txns) {
    if (t.categoryKind === 'transfer') continue;
    const month = t.postDate.slice(0, 7);
    const row = map.get(month) ?? {
      month,
      incomeCents: 0,
      debtCents: 0,
      expenseCents: 0,
      netCents: 0,
    };
    const abs = Math.abs(t.amountCents);
    if (t.categoryKind === 'income') row.incomeCents += abs;
    else if (t.categoryKind === 'debt_payment') row.debtCents += abs;
    else row.expenseCents += abs;
    row.netCents = row.incomeCents - row.debtCents - row.expenseCents;
    map.set(month, row);
  }
  return [...map.values()].sort((a, b) => a.month.localeCompare(b.month));
}

export type Scorecard = {
  grossMonthlyIncomeCents: number;
  totalMonthlyDebtCents: number;
  dti: number;
  frontEndDti: number;
  utilizationOverall: number | null;
  utilizationMaxCard: number | null;
  cardsOver30pct: number;
  nsfCount12mo: number;
  lateFeeCount12mo: number;
  monthsVerified: number;
  incomeStability: number;
};

export function scorecard(
  income: RecurringStream[],
  debts: RecurringStream[],
  txns: StatementTxn[],
  cards: CardSnapshot[],
): Scorecard {
  const gross = income.reduce((s, i) => s + i.monthlyEquivCents, 0);
  const debt = debts.reduce((s, d) => s + d.monthlyEquivCents, 0);
  const housing = debts
    .filter((d) => /MORTGAGE|RENT|HOA/i.test(d.name))
    .reduce((s, d) => s + d.monthlyEquivCents, 0);

  const limited = cards.filter((c) => c.creditLimitCents);
  const totalBal = limited.reduce((s, c) => s + Math.abs(c.balanceCents), 0);
  const totalLim = limited.reduce((s, c) => s + c.creditLimitCents, 0);
  const perCard = limited.map((c) => Math.abs(c.balanceCents) / c.creditLimitCents);

  const cutoff = Date.now() - 365 * 86400000;
  const recent = txns.filter((t) => new Date(t.postDate).getTime() >= cutoff);
  const months = new Set(txns.map((t) => t.postDate.slice(0, 7))).size;
  const stability =
    income.length === 0
      ? 0
      : Math.round(
          (income.reduce((s, i) => s + i.stability, 0) / income.length) * 1000,
        ) / 1000;

  return {
    grossMonthlyIncomeCents: gross,
    totalMonthlyDebtCents: debt,
    dti: gross ? Math.round((debt / gross) * 10000) / 10000 : 0,
    frontEndDti: gross ? Math.round((housing / gross) * 10000) / 10000 : 0,
    utilizationOverall: totalLim ? Math.round((totalBal / totalLim) * 10000) / 10000 : null,
    utilizationMaxCard: perCard.length
      ? Math.round(Math.max(...perCard) * 10000) / 10000
      : null,
    cardsOver30pct: perCard.filter((u) => u > 0.3).length,
    nsfCount12mo: recent.filter((t) => t.categoryCode === 'nsf_fee').length,
    lateFeeCount12mo: recent.filter((t) => t.categoryCode === 'late_fee').length,
    monthsVerified: months,
    incomeStability: stability,
  };
}

export type PayoffStep = {
  creditor: string;
  balanceCents: number;
  aprBps?: number;
  utilization: number | null;
  centsToReach29pct: number | null;
  applyExtraCents: number;
};

export function payoffPlan(
  cards: CardSnapshot[],
  extraMonthlyCents: number,
  method: 'avalanche' | 'snowball' | 'utilization' = 'avalanche',
): PayoffStep[] {
  const order = (c: CardSnapshot) => {
    if (method === 'avalanche') return -(c.aprBps ?? 0);
    if (method === 'snowball') return Math.abs(c.balanceCents);
    const lim = c.creditLimitCents;
    if (!lim) return 1e12;
    return Math.abs(Math.abs(c.balanceCents) - 0.29 * lim);
  };

  let budget = extraMonthlyCents;
  return [...cards]
    .sort((a, b) => order(a) - order(b))
    .map((c) => {
      const target = c.creditLimitCents || 0;
      const to30 = target
        ? Math.max(0, Math.abs(c.balanceCents) - Math.trunc(0.29 * target))
        : null;
      const apply = Math.min(budget, Math.abs(c.balanceCents));
      budget -= apply;
      return {
        creditor: c.name,
        balanceCents: c.balanceCents,
        aprBps: c.aprBps,
        utilization: target ? Math.round((Math.abs(c.balanceCents) / target) * 10000) / 10000 : null,
        centsToReach29pct: to30,
        applyExtraCents: apply,
      };
    });
}
