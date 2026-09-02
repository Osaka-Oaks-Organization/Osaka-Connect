/** Integer-cents helpers. Division is truncating; ceiling uses (n + d - 1) / d. */

export function dollarsToCents(amount: number): number {
  return Math.round(amount * 100);
}

export function centsToDollars(cents: number): number {
  return cents / 100;
}

export function ceilDiv(numerator: number, denominator: number): number {
  if (denominator <= 0) {
    throw new Error('ceilDiv denominator must be > 0');
  }
  return Math.trunc((numerator + denominator - 1) / denominator);
}

export function monthsRemaining(fromIso: string, targetIso: string): number {
  const from = parseIsoDate(fromIso);
  const target = parseIsoDate(targetIso);
  const months =
    (target.getFullYear() - from.getFullYear()) * 12 + (target.getMonth() - from.getMonth());
  return months;
}

export function requiredMonthlyCents(
  targetCents: number,
  savedCents: number,
  months: number,
): number {
  const remaining = Math.max(targetCents - savedCents, 0);
  if (months <= 0) return remaining;
  return ceilDiv(remaining, months);
}

/** Hundredths of a month of runway. UI divides by 100 for the display string. */
export function runwayHundredths(liquidCents: number, medianOutflowCents: number): number | null {
  if (medianOutflowCents <= 0) return null;
  return Math.trunc((liquidCents * 100) / medianOutflowCents);
}

export function formatRunwayMonths(hundredths: number): string {
  const sign = hundredths < 0 ? '-' : '';
  const abs = Math.abs(hundredths);
  const whole = Math.trunc(abs / 100);
  const frac = abs % 100;
  return `${sign}${whole}.${String(frac).padStart(2, '0')}`;
}

export function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

export function medianInt(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor((sorted.length - 1) / 2)] ?? null;
}

export function localIsoDate(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
