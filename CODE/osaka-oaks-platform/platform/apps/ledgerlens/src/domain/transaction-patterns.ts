export type PatternTransaction = {
  id: string;
  merchant: string;
  amount: number;
  date: string;
  flow: 'income' | 'expense';
  category: string;
};
export type RecurringPattern = {
  key: string;
  merchant: string;
  flow: 'income' | 'expense';
  category: string;
  count: number;
  averageAmount: number;
  cadence: 'weekly' | 'biweekly' | 'monthly' | 'irregular';
  confidence: number;
  nextExpectedDate: string | null;
};

function normalized(value: string) {
  return value
    .toLowerCase()
    .replace(/\.(?:com|net|org)\b/g, '')
    .replace(/\b(?:inc|llc|corp|store|payment|purchase)\b/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}
function days(a: string, b: string) {
  return Math.round(Math.abs(new Date(a).getTime() - new Date(b).getTime()) / 86400000);
}
export function findRecurringPatterns(rows: PatternTransaction[]): RecurringPattern[] {
  const groups = new Map<string, PatternTransaction[]>();
  for (const row of rows) {
    const key = `${row.flow}:${normalized(row.merchant)}:${row.category}`;
    if (!normalized(row.merchant)) continue;
    groups.set(key, [...(groups.get(key) ?? []), row]);
  }
  const out: RecurringPattern[] = [];
  for (const [key, group] of groups) {
    if (group.length < 2) continue;
    const ordered = [...group].sort((a, b) => a.date.localeCompare(b.date));
    const gaps = ordered.slice(1).map((r, i) => days(r.date, ordered[i].date));
    const avgGap = gaps.reduce((a, b) => a + b, 0) / gaps.length;
    const cadence =
      avgGap >= 5 && avgGap <= 9
        ? 'weekly'
        : avgGap >= 12 && avgGap <= 17
          ? 'biweekly'
          : avgGap >= 25 && avgGap <= 35
            ? 'monthly'
            : 'irregular';
    const amounts = group.map((r) => Math.abs(r.amount));
    const averageAmount = amounts.reduce((a, b) => a + b, 0) / amounts.length;
    const amountVariance = Math.max(
      ...amounts.map((a) => Math.abs(a - averageAmount) / Math.max(averageAmount, 1)),
    );
    const confidence =
      cadence === 'irregular' ? 0.35 : Math.max(0.5, Math.min(0.98, 0.9 - amountVariance * 0.4));
    const last = ordered.at(-1)!.date;
    const nextExpectedDate =
      cadence === 'irregular'
        ? null
        : new Date(new Date(last).getTime() + Math.round(avgGap) * 86400000)
            .toISOString()
            .slice(0, 10);
    out.push({
      key,
      merchant: group[0].merchant,
      flow: group[0].flow,
      category: group[0].category,
      count: group.length,
      averageAmount,
      cadence,
      confidence,
      nextExpectedDate,
    });
  }
  return out.sort((a, b) => b.confidence - a.confidence || b.count - a.count);
}
