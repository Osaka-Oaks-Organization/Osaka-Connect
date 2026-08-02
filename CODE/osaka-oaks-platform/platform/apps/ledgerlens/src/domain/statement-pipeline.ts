export type StatementKind = 'share_statement' | 'credit_card' | 'loan_statement';

const fingerprints: Array<{ kind: StatementKind; all: string[]; any: string[] }> = [
  {
    kind: 'share_statement',
    all: ['ACCOUNT TYPE', 'Previous'],
    any: ['YTD Dividends', 'Deposits/', 'Withdrawals/'],
  },
  {
    kind: 'credit_card',
    all: ['Trans Date', 'Post Date'],
    any: ['Reference No', 'NEW BALANCE', 'AMOUNT ENCLOSED', 'Submitted By'],
  },
  { kind: 'loan_statement', all: ['Loan Number'], any: ['Total Due', 'Amount Enclosed'] },
];

export function normalizeStatementText(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

export function classifyStatement(text: string): StatementKind | null {
  const normalized = normalizeStatementText(text).toLocaleLowerCase();
  return (
    fingerprints.find(
      ({ all, any }) =>
        all.every((token) => normalized.includes(token.toLocaleLowerCase())) &&
        any.some((token) => normalized.includes(token.toLocaleLowerCase())),
    )?.kind ?? null
  );
}

/** Parse statement money into integer cents; never uses floating-point arithmetic. */
export function parseMoneyCents(raw: string, currencyCode: 'USD' | 'JPY' = 'USD'): bigint | null {
  const value = raw.trim();
  if (!value) return null;
  const negative = value.startsWith('(') || value.endsWith('-') || value.startsWith('-');
  const cleaned = value.replace(/[()$,+\-\s]/g, '');
  if (currencyCode === 'JPY' && /^\d+$/.test(cleaned))
    return (negative ? -1n : 1n) * BigInt(cleaned);
  if (!/^\d+\.\d{2}$/.test(cleaned)) return null;
  const [whole, fraction] = cleaned.split('.');
  const cents = BigInt(whole) * 100n + BigInt(fraction);
  return negative ? -cents : cents;
}

export function reconcileDeposit(input: {
  previousBalanceCents: bigint;
  creditsCents: bigint;
  debitsCents: bigint;
  endingBalanceCents: bigint;
}) {
  const computed = input.previousBalanceCents + input.creditsCents - input.debitsCents;
  const deltaCents = computed - input.endingBalanceCents;
  return {
    ties: deltaCents === 0n,
    deltaCents,
    confidence: deltaCents === 0n ? ('high' as const) : ('review' as const),
  };
}
