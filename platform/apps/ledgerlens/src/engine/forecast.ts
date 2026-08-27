/**
 * Daily cash projection + utilization paydown.
 * No score projection — show the lever, not a fabricated outcome.
 * Port of engine/app/pipeline/forecast.py
 */

import type { Cadence, RecurringStream } from './types';

const STEP_DAYS: Partial<Record<Cadence, number>> = {
  weekly: 7,
  biweekly: 14,
  semimonthly: 15,
  monthly: 30,
  quarterly: 91,
};

function addDays(d: Date, n: number): Date {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

function iso(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function occurrences(
  start: Date,
  horizonEnd: Date,
  cadence: Cadence,
  anchor: Date,
): Date[] {
  const step = STEP_DAYS[cadence];
  if (!step) return [];
  const out: Date[] = [];
  let d = new Date(anchor);
  while (d < start) d = addDays(d, step);
  while (d <= horizonEnd) {
    out.push(new Date(d));
    d = addDays(d, step);
  }
  return out;
}

export type DayPoint = {
  date: string;
  openingCents: number;
  inflowCents: number;
  outflowCents: number;
  closingCents: number;
  belowZero: boolean;
};

export function projectCashflow(
  income: RecurringStream[],
  debts: RecurringStream[],
  expenses: RecurringStream[],
  startingBalanceCents: number,
  months = 6,
  today = new Date(),
): DayPoint[] {
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const end = addDays(start, 30 * months);
  const ledger = new Map<string, number[]>();

  const push = (streams: RecurringStream[], sign: 1 | -1) => {
    for (const s of streams) {
      for (const d of occurrences(start, end, s.cadence, new Date(s.lastSeen))) {
        const key = iso(d);
        const list = ledger.get(key) ?? [];
        list.push(sign * Math.abs(s.medianCents));
        ledger.set(key, list);
      }
    }
  };
  push(income, 1);
  push(debts, -1);
  push(expenses, -1);

  const points: DayPoint[] = [];
  let balance = startingBalanceCents;
  for (let d = new Date(start); d <= end; d = addDays(d, 1)) {
    const moves = ledger.get(iso(d)) ?? [];
    const inflow = moves.filter((m) => m > 0).reduce((s, m) => s + m, 0);
    const outflow = moves.filter((m) => m < 0).reduce((s, m) => s + -m, 0);
    const opening = balance;
    balance = balance + inflow - outflow;
    points.push({
      date: iso(d),
      openingCents: opening,
      inflowCents: inflow,
      outflowCents: outflow,
      closingCents: balance,
      belowZero: balance < 0,
    });
  }
  return points;
}

export type Runway = {
  firstShortfall: string | null;
  daysUntilShortfall: number | null;
  worstBalanceCents: number;
  worstDate: string | null;
  shortfallDays: number;
  medianMonthlySurplusCents: number;
};

export function runway(points: DayPoint[], today = new Date()): Runway {
  const negatives = points.filter((p) => p.belowZero);
  const worst = points.reduce<DayPoint | null>(
    (acc, p) => (!acc || p.closingCents < acc.closingCents ? p : acc),
    null,
  );

  const byMonth = new Map<string, number>();
  for (const p of points) {
    const m = p.date.slice(0, 7);
    byMonth.set(m, (byMonth.get(m) ?? 0) + (p.inflowCents - p.outflowCents));
  }
  const monthly = [...byMonth.values()].sort((a, b) => a - b);
  const median = monthly.length ? monthly[Math.floor(monthly.length / 2)] : 0;

  const first = negatives[0];
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  return {
    firstShortfall: first?.date ?? null,
    daysUntilShortfall: first
      ? Math.round((new Date(first.date).getTime() - start.getTime()) / 86400000)
      : null,
    worstBalanceCents: worst?.closingCents ?? 0,
    worstDate: worst?.date ?? null,
    shortfallDays: negatives.length,
    medianMonthlySurplusCents: median,
  };
}

export type UtilPoint = {
  month: string;
  balanceCents: number;
  utilization: number;
  crosses30: boolean;
  crosses10: boolean;
};

export function projectUtilization(
  balanceCents: number,
  creditLimitCents: number,
  aprBps: number,
  monthlyPaymentCents: number,
  months = 12,
  start = new Date(),
): UtilPoint[] {
  const out: UtilPoint[] = [];
  let bal = Math.abs(balanceCents);
  const monthlyRate = (aprBps || 0) / 10000 / 12;
  let prevUtil = creditLimitCents ? bal / creditLimitCents : 0;

  for (let m = 1; m <= months; m++) {
    const interest = Math.trunc(bal * monthlyRate);
    bal = Math.max(0, bal + interest - monthlyPaymentCents);
    const util = creditLimitCents ? bal / creditLimitCents : 0;
    const month = new Date(start.getFullYear(), start.getMonth() + m, 1)
      .toISOString()
      .slice(0, 7);
    out.push({
      month,
      balanceCents: bal,
      utilization: Math.round(util * 10000) / 10000,
      crosses30: prevUtil > 0.3 && util <= 0.3,
      crosses10: prevUtil > 0.1 && util <= 0.1,
    });
    prevUtil = util;
    if (bal === 0) break;
  }
  return out;
}

export function monthsToThreshold(
  balanceCents: number,
  creditLimitCents: number,
  aprBps: number,
  monthlyPaymentCents: number,
  threshold = 0.29,
): number | null {
  const pts = projectUtilization(
    balanceCents,
    creditLimitCents,
    aprBps,
    monthlyPaymentCents,
    120,
  );
  const hit = pts.findIndex((p) => p.utilization <= threshold);
  return hit >= 0 ? hit + 1 : null;
}
