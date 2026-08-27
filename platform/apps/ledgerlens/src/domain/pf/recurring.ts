import { detectCadence, monthlyEquivalent } from '../../engine/matrix';
import { merchantMatchKey } from './merchant';

export type RecurringTxn = {
  id: string;
  merchantClean: string;
  merchantRaw?: string;
  postedDate: string;
  /** Signed dollars; outflow negative. */
  amount: number;
  isTransfer?: boolean;
};

export type RecurringSeries = {
  merchantClean: string;
  cadence: ReturnType<typeof detectCadence>['cadence'];
  regularity: number;
  medianAmount: number;
  monthlyEquivalent: number;
  observations: number;
  txnIds: string[];
  firstSeen: string;
  lastSeen: string;
};

const AMOUNT_TOLERANCE = 0.15;

function median(nums: number[]): number {
  const s = [...nums].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)] ?? 0;
}

/**
 * Cluster merchant + amount tolerance + interval regularity.
 * 28–32 days ≈ monthly (engine band is 27–34).
 */
export function detectRecurring(
  txns: RecurringTxn[],
  minObservations = 3,
): RecurringSeries[] {
  const spend = txns.filter((t) => !t.isTransfer && t.amount < 0);
  const groups = new Map<string, RecurringTxn[]>();
  for (const t of spend) {
    const key = merchantMatchKey(t.merchantClean || t.merchantRaw || '');
    const list = groups.get(key) ?? [];
    list.push(t);
    groups.set(key, list);
  }

  const series: RecurringSeries[] = [];
  for (const [, group] of groups) {
    if (group.length < minObservations) continue;
    const abs = group.map((t) => Math.abs(t.amount));
    const med = median(abs);
    const core = group.filter((t) => {
      const a = Math.abs(t.amount);
      return med === 0 ? a === 0 : Math.abs(a - med) / med <= AMOUNT_TOLERANCE;
    });
    if (core.length < minObservations) continue;

    const dates = core.map((t) => new Date(`${t.postedDate}T00:00:00Z`));
    const { cadence, regularity } = detectCadence(dates);
    if (cadence === 'irregular' && regularity < 0.5) continue;

    const medianCents = Math.round(median(core.map((t) => Math.abs(t.amount))) * 100);
    series.push({
      merchantClean: core[0].merchantClean,
      cadence,
      regularity,
      medianAmount: medianCents / 100,
      monthlyEquivalent: monthlyEquivalent(medianCents, cadence) / 100,
      observations: core.length,
      txnIds: core.map((t) => t.id),
      firstSeen: core.map((t) => t.postedDate).sort()[0],
      lastSeen: core.map((t) => t.postedDate).sort().at(-1) ?? core[0].postedDate,
    });
  }

  return series.sort((a, b) => b.monthlyEquivalent - a.monthlyEquivalent);
}
