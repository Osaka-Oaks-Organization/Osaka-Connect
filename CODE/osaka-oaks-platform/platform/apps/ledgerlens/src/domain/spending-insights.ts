/** Aggregate ledger / Plaid-like rows for spending charts. */

export type InsightTxn = {
  id: string;
  date: string;
  label: string;
  amount: number;
  flow: 'income' | 'expense' | 'debt' | string;
  category?: string | null;
  merchant?: string | null;
};

export type CatSlice = { category: string; amount: number; count: number; share: number };
export type DayFlow = { date: string; inflow: number; outflow: number };
export type MerchantBar = { merchant: string; amount: number; category: string };

export function spendingInsights(txns: InsightTxn[]) {
  const expenses = txns.filter((t) => t.flow === 'expense' && t.amount > 0);
  const income = txns.filter((t) => t.flow === 'income' && t.amount > 0);

  const byCat = new Map<string, { amount: number; count: number }>();
  for (const t of expenses) {
    const c = (t.category || t.merchant || 'Other').trim() || 'Other';
    const cur = byCat.get(c) ?? { amount: 0, count: 0 };
    cur.amount += Math.abs(t.amount);
    cur.count += 1;
    byCat.set(c, cur);
  }
  const totalOut = [...byCat.values()].reduce((a, b) => a + b.amount, 0);
  const categories: CatSlice[] = [...byCat.entries()]
    .map(([category, v]) => ({
      category,
      amount: v.amount,
      count: v.count,
      share: totalOut > 0 ? v.amount / totalOut : 0,
    }))
    .sort((a, b) => b.amount - a.amount);

  const byMerch = new Map<string, { amount: number; category: string }>();
  for (const t of expenses) {
    const m = (t.merchant || t.label || '(unnamed)').trim();
    const cur = byMerch.get(m) ?? { amount: 0, category: t.category || 'Other' };
    cur.amount += Math.abs(t.amount);
    byMerch.set(m, cur);
  }
  const merchants: MerchantBar[] = [...byMerch.entries()]
    .map(([merchant, v]) => ({ merchant, amount: v.amount, category: v.category }))
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 10);

  const byDay = new Map<string, DayFlow>();
  for (const t of txns) {
    if (!t.date) continue;
    const d = byDay.get(t.date) ?? { date: t.date, inflow: 0, outflow: 0 };
    if (t.flow === 'income') d.inflow += Math.abs(t.amount);
    else if (t.flow === 'expense') d.outflow += Math.abs(t.amount);
    byDay.set(t.date, d);
  }
  const daily = [...byDay.values()].sort((a, b) => a.date.localeCompare(b.date));

  const totalIn = income.reduce((a, t) => a + Math.abs(t.amount), 0);

  return {
    totalIn,
    totalOut,
    net: totalIn - totalOut,
    categories,
    merchants,
    daily,
  };
}

export const CHART_COLORS = [
  '#1B6E8C',
  '#7A4E93',
  '#1B7355',
  '#C2701C',
  '#A8322E',
  '#3F7A2E',
  '#8C5A2B',
  '#4A5C93',
  '#9B3B6E',
  '#607076',
];
