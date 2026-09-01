import {
  parseAmountsFromText as parsePdfAmounts,
  type AmountHit,
} from './pdf-amounts';

export type { AmountHit };
export type MoneyFlow = 'income' | 'expense' | 'debt';

export type BudgetPeriod = 'weekly' | 'monthly' | 'quarterly' | 'yearly';

export interface FinanceLine {
  id: string;
  flow: MoneyFlow;
  label: string;
  amount: number;
  category: string;
  date: string; // ISO date
  source?: 'manual' | 'ocr' | 'import';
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
  quarterly: 90,
  yearly: 365,
};

export const PERIOD_LABEL: Record<BudgetPeriod, string> = {
  weekly: 'Weekly',
  monthly: 'Monthly',
  quarterly: 'Quarterly',
  yearly: 'Yearly',
};

export const PERIOD_SUBTITLE: Record<BudgetPeriod, string> = {
  weekly: 'Last 7 days',
  monthly: 'Last 30 days',
  quarterly: 'Month × 3',
  yearly: 'Month × 12',
};

const PROJECT_FACTOR: Partial<Record<BudgetPeriod, number>> = {
  quarterly: 3,
  yearly: 12,
};

/** YYYY-MM-DD as a local calendar day (avoids UTC shifting the date back). */
export function parseLedgerDate(iso: string): Date {
  const [year, month, day] = iso.slice(0, 10).split('-').map(Number);
  if (!year || !month || !day) return new Date(NaN);
  return new Date(year, month - 1, day);
}

export function localIsoDate(d = new Date()): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function roundUsd(n: number): number {
  return Math.round(n * 100) / 100;
}

export function sumByFlow(lines: FinanceLine[], flow: MoneyFlow): number {
  const total = lines
    .filter((l) => l.flow === flow)
    .reduce((s, l) => s + l.amount, 0);
  return roundUsd(total);
}

/** Cash left after expenses and debt payments. */
export function cashNet(income: number, expense: number, debt: number): number {
  return roundUsd(income - expense - debt);
}

export type PeriodTotals = {
  income: number;
  expense: number;
  debt: number;
  net: number;
  days: number;
  lineCount: number;
  projected: boolean;
};

/** Debt-to-income using the last 30 days (payments vs pay). */
export function debtToIncome(lines: FinanceLine[]): number | null {
  const monthly = periodTotals(lines, 'monthly');
  if (monthly.income <= 0) return null;
  return monthly.debt / monthly.income;
}

function scaleTotals(base: PeriodTotals, factor: number, days: number): PeriodTotals {
  const income = roundUsd(base.income * factor);
  const expense = roundUsd(base.expense * factor);
  const debt = roundUsd(base.debt * factor);
  return {
    income,
    expense,
    debt,
    net: cashNet(income, expense, debt),
    days,
    lineCount: base.lineCount,
    projected: true,
  };
}

export function periodTotals(
  lines: FinanceLine[],
  period: BudgetPeriod,
): PeriodTotals {
  const factor = PROJECT_FACTOR[period];
  if (factor) {
    return scaleTotals(periodTotals(lines, 'monthly'), factor, PERIOD_DAYS[period]);
  }
  const windowed = filterLinesByPeriod(lines, period);
  const income = sumByFlow(windowed, 'income');
  const expense = sumByFlow(windowed, 'expense');
  const debt = sumByFlow(windowed, 'debt');
  return {
    income,
    expense,
    debt,
    net: cashNet(income, expense, debt),
    days: PERIOD_DAYS[period],
    lineCount: windowed.length,
    projected: false,
  };
}

export function filterLinesByPeriod(
  lines: FinanceLine[],
  period: BudgetPeriod,
): FinanceLine[] {
  const days = PERIOD_DAYS[period];
  const start = parseLedgerDate(localIsoDate());
  start.setDate(start.getDate() - (days - 1));
  const cutoff = start.getTime();
  return lines.filter((l) => {
    const t = parseLedgerDate(l.date).getTime();
    return Number.isFinite(t) && t >= cutoff;
  });
}

/**
 * Project last-30-day net across a horizon.
 * Uses the 30-day window length (not “one busy day”) so a paycheck is treated
 * as part of a month, not as a $2,000 day.
 */
export function forecastNet(
  lines: FinanceLine[],
  horizonDays: number,
): { avgDailyNet: number; projected: number } {
  const last30 = periodTotals(lines, 'monthly');
  const avgDailyNet = roundUsd(last30.net / last30.days);
  return {
    avgDailyNet,
    projected: roundUsd(last30.net * (horizonDays / last30.days)),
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
    map[key] = (map[key] ?? 0) + l.amount;
  }
  return map;
}

export function formatUsd(n: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(n);
}

export function formatPct(n: number | null): string {
  if (n === null) return '—';
  return `${(n * 100).toFixed(1)}%`;
}
