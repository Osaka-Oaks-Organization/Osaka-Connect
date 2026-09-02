/** Integer-cents helpers for insights + savings goals. No floats in the math. */

const PLACEHOLDER = /\{(\w+)\}/g;

export class TemplateFactsError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'TemplateFactsError';
  }
}

/** PostgreSQL percentile_disc(0.5) WITHIN GROUP. */
export function percentileDisc50(values: number[]): number | null {
  if (values.length === 0) return null;
  const ordered = [...values].sort((a, b) => a - b);
  const idx = Math.max(0, Math.ceil(0.5 * ordered.length) - 1);
  return ordered[idx] ?? null;
}

export function requiredMonthlyCents(
  targetCents: number,
  savedCents: number,
  monthsRemaining: number | null,
): number | null {
  if (monthsRemaining == null || monthsRemaining <= 0) return null;
  const remaining = Math.max(targetCents - savedCents, 0);
  return Math.floor((remaining + monthsRemaining - 1) / monthsRemaining);
}

export function monthsRemaining(today: Date, target: Date): number {
  let months =
    (target.getFullYear() - today.getFullYear()) * 12 +
    (target.getMonth() - today.getMonth());
  if (target.getDate() < today.getDate()) months -= 1;
  return months;
}

export function runwayMonthsLabel(liquidCents: number, outflowCents: number): string {
  if (outflowCents <= 0) return '—';
  const whole = Math.trunc(liquidCents / outflowCents);
  const frac = Math.trunc(((liquidCents % outflowCents) * 100) / outflowCents);
  return `${whole}.${String(frac).padStart(2, '0')}`;
}

export function renderTemplate(
  template: string,
  facts: Record<string, unknown>,
): string {
  const keys = new Set<string>();
  for (const m of template.matchAll(PLACEHOLDER)) {
    if (m[1]) keys.add(m[1]);
  }
  const missing = [...keys].filter((k) => !(k in facts)).sort();
  if (missing.length) {
    throw new TemplateFactsError(`template placeholders missing from facts: ${missing.join(', ')}`);
  }
  return template.replace(PLACEHOLDER, (_, key: string) => String(facts[key]));
}

export function transitionGoalStatus(input: {
  savedCents: number;
  targetCents: number;
  targetDate: Date;
  today: Date;
}): 'active' | 'met' | 'abandoned' {
  if (input.savedCents >= input.targetCents) return 'met';
  const target = new Date(
    input.targetDate.getFullYear(),
    input.targetDate.getMonth(),
    input.targetDate.getDate(),
  );
  const today = new Date(
    input.today.getFullYear(),
    input.today.getMonth(),
    input.today.getDate(),
  );
  if (target.getTime() < today.getTime()) return 'abandoned';
  return 'active';
}

/** Fill of a 3-month runway bar, 0–300 user units. Integer only. */
export function runwayBarFill(liquidCents: number, outflowCents: number): number {
  if (outflowCents <= 0) return 0;
  return Math.min(300, Math.trunc((liquidCents * 100) / outflowCents));
}
