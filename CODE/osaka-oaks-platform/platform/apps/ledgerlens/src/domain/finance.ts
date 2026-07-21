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
  quarterly: 91,
  yearly: 365,
};

export function sumByFlow(lines: FinanceLine[], flow: MoneyFlow): number {
  return lines
    .filter((l) => l.flow === flow)
    .reduce((s, l) => s + l.amount, 0);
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
  const days = PERIOD_DAYS[period];
  const cutoff = Date.now() - days * 86400000;
  const windowed = lines.filter((l) => new Date(l.date).getTime() >= cutoff);
  const income = sumByFlow(windowed, 'income');
  const expense = sumByFlow(windowed, 'expense');
  const debt = sumByFlow(windowed, 'debt');
  return { income, expense, debt, net: income - expense };
}

/** Simple forward forecast: average daily net × horizon days. */
export function forecastNet(
  lines: FinanceLine[],
  horizonDays: number,
): { avgDailyNet: number; projected: number } {
  const last30 = periodTotals(lines, 'monthly');
  const avgDailyNet = last30.net / 30;
  return { avgDailyNet, projected: avgDailyNet * horizonDays };
}

export function parseAmountsFromText(text: string): Array<{
  amount: number;
  context: string;
}> {
  const re =
    /(?:USD|\$)?\s*(-?\d{1,3}(?:,\d{3})*(?:\.\d{2})?|\d+\.\d{2})\b/g;
  const out: Array<{ amount: number; context: string }> = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const raw = m[1].replace(/,/g, '');
    const amount = Number(raw);
    if (!Number.isFinite(amount) || amount === 0) continue;
    const start = Math.max(0, m.index - 40);
    const end = Math.min(text.length, m.index + m[0].length + 40);
    out.push({
      amount,
      context: text.slice(start, end).replace(/\s+/g, ' ').trim(),
    });
  }
  return out.slice(0, 80);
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
