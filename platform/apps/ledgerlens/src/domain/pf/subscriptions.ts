import { dollarsToCents } from '../insights/cents';
import { merchantNorm } from './merchant';

export type SubscriptionCadence = 'weekly' | 'biweekly' | 'monthly' | 'quarterly' | 'annual';

export type TrackedRecurringExpense = {
  id: string;
  name: string;
  merchantNorm: string | null;
  categorySlug: string;
  amount: number;
  cadence: SubscriptionCadence;
  nextDueDate: string;
  source: 'manual' | 'detected';
  status: 'active' | 'paused' | 'lapsed';
  notes?: string | null;
};

export type ProjectedRecurringCharge = {
  recurringId: string;
  name: string;
  categorySlug: string;
  amount: number;
  dueDate: string;
  source: 'manual' | 'detected';
};

export type RecurringProjection = {
  total: number;
  byCategory: Record<string, number>;
  charges: ProjectedRecurringCharge[];
};

export type DetectedSubscription = {
  merchantNorm: string;
  displayName: string;
  cadence: SubscriptionCadence;
  amountType: 'fixed' | 'variable';
  typicalCents: number;
  lastCents: number;
  priorCents: number | null;
  priceIncreased: boolean;
  confidence: number;
  status: 'active' | 'lapsed';
  firstSeen: string;
  lastSeen: string;
  nextExpected: string;
  txnIds: string[];
  observations: number;
};

const BANDS: Record<
  SubscriptionCadence,
  { min: number; max: number; typical: number; slack: number }
> = {
  weekly: { min: 5, max: 9, typical: 7, slack: 2 },
  biweekly: { min: 11, max: 17, typical: 14, slack: 3 },
  monthly: { min: 24, max: 35, typical: 30, slack: 4 },
  quarterly: { min: 81, max: 99, typical: 90, slack: 7 },
  annual: { min: 345, max: 385, typical: 365, slack: 15 },
};

function daysBetween(a: string, b: string): number {
  const ms = Date.parse(`${b}T00:00:00`) - Date.parse(`${a}T00:00:00`);
  return Math.round(ms / 86400000);
}

function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00`);
  d.setDate(d.getDate() + days);
  return toIsoDate(d);
}

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function addCadence(iso: string, cadence: SubscriptionCadence): string {
  const d = new Date(`${iso}T00:00:00`);
  if (cadence === 'weekly') d.setDate(d.getDate() + 7);
  else if (cadence === 'biweekly') d.setDate(d.getDate() + 14);
  else if (cadence === 'monthly') d.setMonth(d.getMonth() + 1);
  else if (cadence === 'quarterly') d.setMonth(d.getMonth() + 3);
  else d.setFullYear(d.getFullYear() + 1);
  return toIsoDate(d);
}

function medianInt(values: number[]): number {
  const s = [...values].sort((a, b) => a - b);
  return s[Math.floor((s.length - 1) / 2)] ?? 0;
}

function cadenceFromGap(medianGap: number): SubscriptionCadence | null {
  for (const [name, band] of Object.entries(BANDS) as Array<
    [SubscriptionCadence, (typeof BANDS)['weekly']]
  >) {
    if (medianGap >= band.min && medianGap <= band.max) return name;
  }
  return null;
}

function classifyAmount(cents: number[]): 'fixed' | 'variable' {
  const distinct = new Set(cents).size;
  if (distinct <= 2) return 'fixed';
  const med = medianInt(cents);
  if (med === 0) return 'variable';
  const drifted = cents.filter((c) => Math.abs(c - med) * 100 > med * 15).length;
  return drifted === 0 ? 'fixed' : 'variable';
}

function confidenceScore(input: {
  observations: number;
  gaps: number[];
  medianGap: number;
  amountType: 'fixed' | 'variable';
}): number {
  let score = 40;
  score += Math.min(40, (input.observations - 3) * 8);
  const drift = input.gaps.map((g) => Math.abs(g - input.medianGap));
  const worst = drift.length ? Math.max(...drift) : 99;
  if (worst <= 2) score += 15;
  else if (worst <= 4) score += 8;
  if (input.amountType === 'fixed') score += 15;
  return Math.max(0, Math.min(100, score));
}

export function detectSubscriptions(
  txns: Array<{
    id: string;
    merchantRaw?: string | null;
    merchantClean?: string | null;
    postedDate: string;
    amount: number;
    isTransfer?: boolean;
  }>,
  today: string
): DetectedSubscription[] {
  const spend = txns.filter((t) => !t.isTransfer && t.amount < 0);
  const groups = new Map<string, typeof spend>();
  for (const t of spend) {
    const key = merchantNorm(t.merchantClean || t.merchantRaw || '');
    if (!key) continue;
    const list = groups.get(key) ?? [];
    list.push(t);
    groups.set(key, list);
  }

  const out: DetectedSubscription[] = [];
  for (const [key, group] of groups) {
    const ordered = [...group].sort((a, b) => a.postedDate.localeCompare(b.postedDate));
    if (ordered.length < 3) continue;
    const gaps: number[] = [];
    for (let i = 1; i < ordered.length; i++) {
      gaps.push(daysBetween(ordered[i - 1]!.postedDate, ordered[i]!.postedDate));
    }
    const medianGap = medianInt(gaps);
    const cadence = cadenceFromGap(medianGap);
    if (!cadence) continue;

    const cents = ordered.map((t) => Math.abs(dollarsToCents(t.amount)));
    const typical = medianInt(cents);
    const amountType = classifyAmount(cents);
    const last = cents[cents.length - 1]!;
    const prior = cents.length > 1 ? medianInt(cents.slice(0, -1)) : typical;
    const priceIncreased = amountType === 'fixed' && last > prior;

    const lastSeen = ordered[ordered.length - 1]!.postedDate;
    const nextExpected = addDays(lastSeen, BANDS[cadence].typical);
    const lapsedAfter = addDays(nextExpected, BANDS[cadence].slack);
    const status: 'active' | 'lapsed' = today > lapsedAfter ? 'lapsed' : 'active';

    out.push({
      merchantNorm: key,
      displayName: ordered[0]!.merchantClean || key,
      cadence,
      amountType,
      typicalCents: typical,
      lastCents: last,
      priorCents: priceIncreased ? prior : null,
      priceIncreased,
      confidence: confidenceScore({
        observations: ordered.length,
        gaps,
        medianGap,
        amountType,
      }),
      status,
      firstSeen: ordered[0]!.postedDate,
      lastSeen,
      nextExpected,
      txnIds: ordered.map((t) => t.id),
      observations: ordered.length,
    });
  }

  return out.sort((a, b) => b.typicalCents - a.typicalCents);
}

export function projectRecurringExpenses(
  items: TrackedRecurringExpense[],
  rangeStart: string,
  rangeEnd: string
): RecurringProjection {
  const charges: ProjectedRecurringCharge[] = [];
  const byCategory: Record<string, number> = {};
  for (const item of items) {
    if (item.status !== 'active' || item.amount <= 0 || !item.nextDueDate) continue;
    let cursor = item.nextDueDate;
    let guard = 0;
    while (cursor < rangeStart && guard < 120) {
      cursor = addCadence(cursor, item.cadence);
      guard += 1;
    }
    while (cursor <= rangeEnd && guard < 240) {
      charges.push({
        recurringId: item.id,
        name: item.name,
        categorySlug: item.categorySlug,
        amount: item.amount,
        dueDate: cursor,
        source: item.source,
      });
      byCategory[item.categorySlug] = (byCategory[item.categorySlug] ?? 0) + item.amount;
      cursor = addCadence(cursor, item.cadence);
      guard += 1;
    }
  }
  charges.sort((a, b) => a.dueDate.localeCompare(b.dueDate) || a.name.localeCompare(b.name));
  return {
    total: charges.reduce((sum, charge) => sum + charge.amount, 0),
    byCategory,
    charges,
  };
}

export function subscriptionPriceInsight(sub: DetectedSubscription): {
  ruleKey: string;
  facts: Record<string, string | number>;
  message: string;
} | null {
  if (!sub.priceIncreased || sub.priorCents == null) return null;
  const facts = {
    merchant: sub.displayName,
    previous_usd: formatUsdLabel(sub.priorCents),
    current_usd: formatUsdLabel(sub.lastCents),
    month: monthLabel(sub.lastSeen),
  };
  return {
    ruleKey: 'subscription_price_increase',
    facts,
    message: `Your ${facts.merchant} charge went from ${facts.previous_usd} to ${facts.current_usd} in ${facts.month}.`,
  };
}

function formatUsdLabel(cents: number): string {
  const abs = Math.abs(cents);
  const whole = Math.trunc(abs / 100);
  const frac = abs % 100;
  return `$${whole.toLocaleString('en-US')}.${String(frac).padStart(2, '0')}`;
}

function monthLabel(iso: string): string {
  const [y, m] = iso.split('-').map(Number);
  const names = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ];
  return `${names[(m ?? 1) - 1] ?? iso} ${y}`;
}
