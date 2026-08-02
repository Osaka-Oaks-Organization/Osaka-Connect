/**
 * Recurring income / expense pattern detection from ledger lines.
 * Groups by normalized merchant + flow + similar amount.
 */

import type { FinanceLine, MoneyFlow } from './finance';
import { displayWho } from './ledger-display';
import { toMonthlyAmount } from './finance';

export type RecurringPattern = {
  id: string;
  key: string;
  label: string;
  flow: MoneyFlow;
  occurrences: number;
  avgAmount: number;
  lastDate: string;
  cadence: 'weekly' | 'biweekly' | 'monthly' | 'irregular';
  nextExpected: string | null;
  lineIds: string[];
  confidence: number;
};

function normalizeKey(line: FinanceLine): string {
  const who = displayWho(line)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .slice(0, 48);
  const amountBucket = Math.round(
    toMonthlyAmount(line.amount, line.frequency ?? 'monthly') / 5,
  ) * 5;
  return `${line.flow}|${who}|${amountBucket}`;
}

function medianGapDays(dates: string[]): number | null {
  if (dates.length < 2) return null;
  const sorted = [...dates]
    .map((d) => new Date(d).getTime())
    .filter(Number.isFinite)
    .sort((a, b) => a - b);
  const gaps: number[] = [];
  for (let i = 1; i < sorted.length; i++) {
    gaps.push((sorted[i] - sorted[i - 1]) / 86400000);
  }
  if (!gaps.length) return null;
  gaps.sort((a, b) => a - b);
  return gaps[Math.floor(gaps.length / 2)];
}

function cadenceFromGap(gap: number | null): RecurringPattern['cadence'] {
  if (gap == null) return 'irregular';
  if (gap >= 5 && gap <= 9) return 'weekly';
  if (gap >= 12 && gap <= 18) return 'biweekly';
  if (gap >= 25 && gap <= 35) return 'monthly';
  return 'irregular';
}

function addDays(iso: string, days: number): string {
  const d = new Date(iso + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Find recurring spend/income groups (min 2 occurrences). */
export function detectRecurring(lines: FinanceLine[]): RecurringPattern[] {
  const groups = new Map<string, FinanceLine[]>();
  for (const line of lines) {
    const key = normalizeKey(line);
    const list = groups.get(key) ?? [];
    list.push(line);
    groups.set(key, list);
  }

  const out: RecurringPattern[] = [];
  for (const [key, group] of groups) {
    if (group.length < 2) continue;
    const dates = group.map((l) => l.date.slice(0, 10));
    const gap = medianGapDays(dates);
    const cadence = cadenceFromGap(gap);
    const amounts = group.map((l) =>
      toMonthlyAmount(l.amount, l.frequency ?? 'monthly'),
    );
    const avgAmount =
      amounts.reduce((a, b) => a + b, 0) / Math.max(1, amounts.length);
    const lastDate = [...dates].sort().at(-1)!;
    const nextExpected =
      gap != null && cadence !== 'irregular'
        ? addDays(lastDate, Math.round(gap))
        : null;
    const confidence =
      cadence === 'irregular'
        ? Math.min(0.55, 0.3 + group.length * 0.05)
        : Math.min(0.95, 0.55 + group.length * 0.08);

    out.push({
      id: `rec:${key}`,
      key,
      label: displayWho(group[0]),
      flow: group[0].flow,
      occurrences: group.length,
      avgAmount: Math.round(avgAmount * 100) / 100,
      lastDate,
      cadence,
      nextExpected,
      lineIds: group.map((l) => l.id),
      confidence,
    });
  }

  return out.sort(
    (a, b) =>
      b.occurrences - a.occurrences ||
      b.confidence - a.confidence ||
      a.label.localeCompare(b.label),
  );
}
