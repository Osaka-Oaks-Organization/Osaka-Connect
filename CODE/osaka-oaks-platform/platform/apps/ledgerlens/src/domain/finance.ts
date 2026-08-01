import {
  parseAmountsFromText as parsePdfAmounts,
  toMonthlyAmount,
  type AmountFrequency,
  type AmountHit,
} from './pdf-amounts';

export type { AmountHit, AmountFrequency };
export {
  toMonthlyAmount,
  AMOUNT_FREQUENCIES,
  formatFrequency,
} from './pdf-amounts';

export type MoneyFlow = 'income' | 'expense' | 'debt';

export type BudgetPeriod = 'weekly' | 'monthly' | 'quarterly' | 'yearly';

export interface FinanceLine {
  id: string;
  flow: MoneyFlow;
  label: string;
  /** Stated amount for the given frequency (not always monthly). */
  amount: number;
  /** Recurrence of `amount`. Defaults to monthly when missing (legacy lines). */
  frequency?: AmountFrequency;
  category: string;
  date: string; // ISO date
  source?: 'manual' | 'ocr' | 'import';
  /** Routing labels shown consistently across workspace views. */
  tags?: string[];
  /** Original statement filename when routed from Documents. */
  sourceDoc?: string;
  /** Owner-scoped audit/provenance data persisted with the server ledger row. */
  metadata?: Record<string, unknown>;
}

export interface ActivityEvent {
  id: string;
  at: string;
  kind: string;
  summary: string;
}

const PERIOD_DAYS: Record<BudgetPeriod, number> = {
  weekly: 7,
  monthly: 30,
  quarterly: 91,
  yearly: 365,
};

// retained for callers that need day counts
export function periodDays(period: BudgetPeriod): number {
  return PERIOD_DAYS[period];
}

export function sumByFlow(lines: FinanceLine[], flow: MoneyFlow): number {
  return lines
    .filter((l) => l.flow === flow)
    .reduce(
      (s, l) => s + toMonthlyAmount(l.amount, l.frequency ?? 'monthly'),
      0,
    );
}

/** Debt-to-income ratio (monthly basis). Returns null if income is 0. */
export function debtToIncome(lines: FinanceLine[]): number | null {
  const income = sumByFlow(lines, 'income');
  const debt = sumByFlow(lines, 'debt');
  if (income <= 0) return null;
  return debt / income;
}

export function periodTotals(
  lines: FinanceLine[],
  period: BudgetPeriod,
): { income: number; expense: number; debt: number; net: number } {
  // Monthly run-rate scaling (matches Python Decimal service).
  // Keeps weekly/monthly/quarterly/yearly distinct even when OCR stamps one day.
  const now = Date.now();
  const cutoff = now - 30 * 86400000;
  const recent = lines.filter((l) => {
    const t = new Date(l.date).getTime();
    return Number.isFinite(t) ? t >= cutoff : true;
  });
  const sample = recent.length ? recent : lines;
  const income = sumByFlow(sample, 'income');
  const expense = sumByFlow(sample, 'expense');
  const debt = sumByFlow(sample, 'debt');
  const net = income - expense - debt;
  const factor: Record<BudgetPeriod, number> = {
    weekly: 12 / 52,
    monthly: 1,
    quarterly: 3,
    yearly: 12,
  };
  const f = factor[period];
  const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
  return {
    income: round2(income * f),
    expense: round2(expense * f),
    debt: round2(debt * f),
    net: round2(net * f),
  };
}

/** Local fallback only; Python Decimal is authoritative. */
export function forecastNet(
  lines: FinanceLine[],
  horizonDays: number,
): { avgDailyNet: number; projected: number } {
  const last30 = periodTotals(lines, 'monthly');
  const exactDailyNet = last30.net / 30;
  return {
    avgDailyNet: Math.round((exactDailyNet + Number.EPSILON) * 100) / 100,
    projected: Math.round((exactDailyNet * horizonDays + Number.EPSILON) * 100) / 100,
  };
}

/** Parse dollar amounts from OCR / paste text (shared with PDF pipeline). */
export function parseAmountsFromText(text: string): AmountHit[] {
  return parsePdfAmounts(text);
}

export function aggregateByCategory(
  lines: FinanceLine[],
): Record<string, number> {
  const map: Record<string, number> = {};
  for (const l of lines) {
    const key = `${l.flow}:${l.category || 'uncategorized'}`;
    map[key] =
      (map[key] ?? 0) + toMonthlyAmount(l.amount, l.frequency ?? 'monthly');
  }
  return map;
}

export function formatUsd(n: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n);
}

export function formatPct(n: number | null): string {
  if (n === null) return '—';
  return `${(n * 100).toFixed(2)}%`;
}
