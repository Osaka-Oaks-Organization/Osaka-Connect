/** Detect subscriptions from outflows. Facts only — never "you should cancel this." */

export type SubscriptionCadence = 'weekly' | 'biweekly' | 'monthly' | 'quarterly' | 'annual';

const CADENCE_BANDS: Record<SubscriptionCadence, { lo: number; hi: number; days: number }> = {
  weekly: { lo: 5, hi: 9, days: 7 },
  biweekly: { lo: 11, hi: 17, days: 14 },
  monthly: { lo: 24, hi: 35, days: 30 },
  quarterly: { lo: 81, hi: 99, days: 91 },
  annual: { lo: 345, hi: 385, days: 365 },
};

const TOLERANCE: Record<SubscriptionCadence, number> = {
  weekly: 2,
  biweekly: 3,
  monthly: 4,
  quarterly: 7,
  annual: 15,
};

const PHONE = /\b\d{3}[-.]?\d{3}[-.]?\d{4}\b/g;
const DATE_FRAG = /\b\d{1,2}\/\d{1,2}(?:\/\d{2,4})?\b/g;
const LONG_DIGITS = /\b\d{6,}\b/g;
const STORE = /\b\d{3,}\b/g;
const TRAIL_STATE = /\s+[A-Z]{2}$/;

export function merchantNorm(raw: string): string {
  let s = (raw || '').toUpperCase();
  s = s.replace(PHONE, ' ');
  s = s.replace(DATE_FRAG, ' ');
  s = s.replace(LONG_DIGITS, ' ');
  s = s.replace(TRAIL_STATE, ' ');
  s = s.replace(/[#*]+/g, ' ');
  s = s.replace(STORE, ' ');
  return s.replace(/\s+/g, ' ').trim();
}

function medianInt(values: number[]): number {
  const ordered = [...values].sort((a, b) => a - b);
  return ordered[Math.floor(ordered.length / 2)] ?? 0;
}

function classifyCadence(medianGap: number): SubscriptionCadence | null {
  for (const [name, band] of Object.entries(CADENCE_BANDS) as Array<
    [SubscriptionCadence, (typeof CADENCE_BANDS)['weekly']]
  >) {
    if (medianGap >= band.lo && medianGap <= band.hi) return name;
  }
  return null;
}

function confidence(
  observations: number,
  worstDrift: number,
  cadence: SubscriptionCadence,
  distinctAmounts: number,
): number {
  const tol = TOLERANCE[cadence];
  let score = 0;
  if (observations >= 6) score += 40;
  else if (observations >= 3) score += 20;
  if (worstDrift <= tol) score += 30;
  if (distinctAmounts === 1) score += 30;
  else if (distinctAmounts <= 3) score += 10;
  return Math.min(100, score);
}

export type Outflow = {
  id: string;
  postedDate: string;
  amountCents: number;
  description: string;
};

export type DetectedSubscription = {
  merchantNorm: string;
  cadence: SubscriptionCadence;
  amountType: 'fixed' | 'variable';
  typicalCents: number;
  lastCents: number;
  confidence: number;
  status: 'active' | 'lapsed';
  firstSeen: string;
  lastSeen: string;
  nextExpected: string;
  txnIds: string[];
  priceIncreased: boolean;
};

function parseIso(iso: string): Date {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

function iso(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function addDays(d: Date, n: number): Date {
  const next = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  next.setDate(next.getDate() + n);
  return next;
}

export function detectSubscriptions(
  txns: Outflow[],
  today = new Date(),
  minCharges = 3,
): DetectedSubscription[] {
  const groups = new Map<string, Outflow[]>();
  for (const t of txns) {
    if (t.amountCents >= 0) continue;
    const key = merchantNorm(t.description);
    if (!key) continue;
    const list = groups.get(key) ?? [];
    list.push(t);
    groups.set(key, list);
  }

  const todayDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const found: DetectedSubscription[] = [];
  for (const [key, group] of groups) {
    const rows = [...group].sort((a, b) => a.postedDate.localeCompare(b.postedDate));
    if (rows.length < minCharges) continue;
    const dates = rows.map((r) => parseIso(r.postedDate));
    const gaps = dates.slice(1).map((b, i) =>
      Math.round((b.getTime() - dates[i]!.getTime()) / 86400000),
    );
    if (gaps.length < minCharges - 1) continue;
    const medianGap = medianInt(gaps);
    const cadence = classifyCadence(medianGap);
    if (!cadence) continue;
    const typicalDays = CADENCE_BANDS[cadence].days;
    const worstDrift = Math.max(...gaps.map((g) => Math.abs(g - typicalDays)));
    const amounts = rows.map((r) => Math.abs(r.amountCents));
    const prior = amounts.slice(0, -1);
    const last = amounts[amounts.length - 1]!;
    const typical = prior.length ? medianInt(prior) : last;
    const lastSeen = dates[dates.length - 1]!;
    const nextExpected = addDays(lastSeen, typicalDays);
    const lapsed =
      todayDay.getTime() > addDays(nextExpected, TOLERANCE[cadence]).getTime();
    found.push({
      merchantNorm: key,
      cadence,
      amountType: new Set(prior).size <= 1 ? 'fixed' : 'variable',
      typicalCents: typical,
      lastCents: last,
      confidence: confidence(rows.length, worstDrift, cadence, new Set(amounts).size),
      status: lapsed ? 'lapsed' : 'active',
      firstSeen: iso(dates[0]!),
      lastSeen: iso(lastSeen),
      nextExpected: iso(nextExpected),
      txnIds: rows.map((r) => r.id),
      priceIncreased: last > typical,
    });
  }
  return found.sort((a, b) => b.lastCents - a.lastCents);
}
