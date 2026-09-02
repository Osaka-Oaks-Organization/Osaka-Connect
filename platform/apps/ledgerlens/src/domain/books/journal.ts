import { dollarsToCents } from '../insights/cents';

export type JournalLineInput = {
  accountCode: string;
  amountCents: number;
};

export class UnbalancedEntryError extends Error {
  constructor(public readonly sum: number) {
    super(`journal entry does not balance (sum=${sum})`);
    this.name = 'UnbalancedEntryError';
  }
}

/** +debit / −credit. Must sum to 0 before anything is written. */
export function assertBalanced(lines: JournalLineInput[]): void {
  if (lines.length < 2) {
    throw new UnbalancedEntryError(0);
  }
  const sum = lines.reduce((s, l) => s + l.amountCents, 0);
  if (sum !== 0) {
    throw new UnbalancedEntryError(sum);
  }
}

export function reversingLines(lines: JournalLineInput[]): JournalLineInput[] {
  return lines.map((l) => ({ accountCode: l.accountCode, amountCents: -l.amountCents }));
}

export function microsToCents(micros: number): number {
  return Math.trunc(micros / 10_000);
}

export type QuotaDecision = { ok: true; usedUnits: number } | { ok: false };

/** Pure stand-in for the SQL reservation. Zero rows in SQL == ok:false. */
export function reserveQuota(input: {
  usedUnits: number;
  limitUnits: number;
  addUnits: number;
}): QuotaDecision {
  if (input.addUnits <= 0) return { ok: false };
  if (input.usedUnits + input.addUnits > input.limitUnits) return { ok: false };
  return { ok: true, usedUnits: input.usedUnits + input.addUnits };
}

export function cashSaleLines(amountCents: number): JournalLineInput[] {
  return [
    { accountCode: 'cash', amountCents },
    { accountCode: 'revenue:subscription', amountCents: -amountCents },
  ];
}

export function ocrCostLines(cents: number): JournalLineInput[] {
  return [
    { accountCode: 'expense:ocr', amountCents: cents },
    { accountCode: 'cash', amountCents: -cents },
  ];
}

export function dollarsToMicros(amount: number): number {
  return dollarsToCents(amount) * 10_000;
}
