/**
 * Credit-card statement summary fields (balances, rates, dates).
 * Deterministic label→value extraction — not an amount dump.
 */

export type BalanceBucketType =
  | 'purchases'
  | 'cash_advances'
  | 'balance_transfers'
  | 'promotional'
  | 'penalty'
  | 'other'
  | 'unknown';

export type CreditCardRateRow = {
  id: string;
  balanceType: BalanceBucketType;
  balanceTypeRaw: string;
  rateEffectiveDate: string | null;
  aprPercent: number | null;
  dailyPeriodicRate: number | null;
  interestCharge: number | null;
  sourceSnippet: string;
  confidence: number;
};

export type CreditCardSummary = {
  interestRatePercent: number | null;
  creditLimit: number | null;
  outstandingPrincipalBalance: number | null;
  outstandingInterestCharge: number | null;
  outstandingFees: number | null;
  totalOutstandingBalance: number | null;
  availableCredit: number | null;
  statementCloseDate: string | null;
  paymentDueDate: string | null;
  rateRows: CreditCardRateRow[];
  warnings: string[];
};

function uid(): string {
  return crypto.randomUUID();
}

function parseMoney(raw: string | undefined): number | null {
  if (!raw) return null;
  const neg = /\(.*\)|-/.test(raw);
  const n = Number(raw.replace(/[$,()\s]/g, '').replace(/-$/, ''));
  if (!Number.isFinite(n)) return null;
  return neg ? -Math.abs(n) : n;
}

function parsePct(raw: string | undefined): number | null {
  if (!raw) return null;
  const n = Number(raw.replace(/%/g, '').trim());
  return Number.isFinite(n) ? n : null;
}

function parseDate(raw: string | undefined): string | null {
  if (!raw) return null;
  const t = raw.trim();
  if (/^\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}$/.test(t)) return t;
  if (/^[A-Za-z]{3,9}\s+\d{1,2},?\s+\d{4}$/.test(t)) return t;
  return t.slice(0, 32);
}

function classifyBalanceType(raw: string): BalanceBucketType {
  const t = raw.toLowerCase();
  if (/cash\s*adv/.test(t)) return 'cash_advances';
  if (/balance\s*transfer|bt\b/.test(t)) return 'balance_transfers';
  if (/promo|introductory|0\s*%/.test(t)) return 'promotional';
  if (/penalt/.test(t)) return 'penalty';
  if (/purchase|buy/.test(t)) return 'purchases';
  return 'unknown';
}

function labeledMoney(text: string, labels: string[]): number | null {
  const re = new RegExp(
    `(?:${labels.join('|')})\\s*[:]?\\s*\\$?\\s*([\\d,]+\\.\\d{2})`,
    'i',
  );
  return parseMoney(text.match(re)?.[1]);
}

function labeledPct(text: string, labels: string[]): number | null {
  const re = new RegExp(
    `(?:${labels.join('|')})\\s*[:]?\\s*([\\d.]+)\\s*%`,
    'i',
  );
  return parsePct(text.match(re)?.[1]);
}

function labeledDate(text: string, labels: string[]): string | null {
  const re = new RegExp(
    `(?:${labels.join('|')})\\s*[:]?\\s*(\\d{1,2}[\\/-]\\d{1,2}[\\/-]\\d{2,4}|[A-Za-z]{3,9}\\s+\\d{1,2},?\\s+\\d{4})`,
    'i',
  );
  return parseDate(text.match(re)?.[1]);
}

/**
 * Extract interest / credit-limit / outstanding buckets from statement text.
 */
export function extractCreditCardSummary(text: string): CreditCardSummary {
  const warnings: string[] = [];
  const head = text.slice(0, 12000);

  const summary: CreditCardSummary = {
    interestRatePercent: labeledPct(head, [
      'Interest\\s*Rate',
      'Purchase\\s*APR',
      'Annual\\s*Percentage\\s*Rate',
    ]),
    creditLimit: labeledMoney(head, ['Credit\\s*Limit', 'Credit\\s*Line']),
    outstandingPrincipalBalance: labeledMoney(head, [
      'Outstanding\\s*Principal(?:\\s*Balance)?',
      'Principal\\s*Balance',
    ]),
    outstandingInterestCharge: labeledMoney(head, [
      'Outstanding\\s*Interest(?:\\s*Charge)?',
      'Interest\\s*Charged',
      'Interest\\s*Charge\\(s\\)',
    ]),
    outstandingFees: labeledMoney(head, [
      'Outstanding\\s*Fees?',
      'Fees\\s*Charged',
      'Total\\s*Fees',
    ]),
    totalOutstandingBalance: labeledMoney(head, [
      'Total\\s*Outstanding\\s*Balance',
      'New\\s*Balance',
      'Total\\s*Balance',
      'Outstanding\\s*Balance',
    ]),
    availableCredit: labeledMoney(head, [
      'Available\\s*Credit',
      'Credit\\s*Available',
    ]),
    statementCloseDate: labeledDate(head, [
      'Statement\\s*(?:Closing|Close)\\s*Date',
      'Closing\\s*Date',
    ]),
    paymentDueDate: labeledDate(head, [
      'Payment\\s*Due\\s*Date',
      'Due\\s*Date',
    ]),
    rateRows: [],
    warnings,
  };

  // Table rows: Type of Balance | Rate Effective Date | APR | Daily Periodic Rate | Interest Charge
  const rowRe =
    /([A-Za-z][A-Za-z /-]{2,40}?)\s+(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})\s+(\d{1,2}\.\d{1,3})\s*%?\s+(\d?\.\d{4,6})\s*%?\s+\$?\s*([\d,]+\.\d{2})/g;

  let m: RegExpExecArray | null;
  while ((m = rowRe.exec(head)) !== null) {
    const balanceTypeRaw = m[1].replace(/\s+/g, ' ').trim();
    if (/type of balance|effective date|periodic rate/i.test(balanceTypeRaw)) {
      continue;
    }
    summary.rateRows.push({
      id: uid(),
      balanceType: classifyBalanceType(balanceTypeRaw),
      balanceTypeRaw,
      rateEffectiveDate: parseDate(m[2]),
      aprPercent: parsePct(m[3]),
      dailyPeriodicRate: parsePct(m[4]),
      interestCharge: parseMoney(m[5]),
      sourceSnippet: m[0].slice(0, 160),
      confidence: 0.82,
    });
  }

  // Alternate: "Purchases APR 17.90% Daily Periodic Rate 0.04904% Interest Charge $12.34"
  const loose =
    /(Purchases?|Cash\s*Advances?|Balance\s*Transfers?)[^\n]{0,80}?APR\s*([\d.]+)\s*%[^\n]{0,60}?Daily\s*Periodic\s*Rate\s*([\d.]+)\s*%(?:[^\n]{0,60}?Interest\s*Charge[s]?\s*\$?\s*([\d,]+\.\d{2}))?/gi;
  while ((m = loose.exec(head)) !== null) {
    const balanceTypeRaw = m[1];
    const aprPercent = parsePct(m[2]);
    if (
      summary.rateRows.some(
        (r) =>
          r.balanceTypeRaw.toLowerCase() === balanceTypeRaw.toLowerCase() &&
          r.aprPercent === aprPercent,
      )
    ) {
      continue;
    }
    summary.rateRows.push({
      id: uid(),
      balanceType: classifyBalanceType(balanceTypeRaw),
      balanceTypeRaw,
      rateEffectiveDate: null,
      aprPercent,
      dailyPeriodicRate: parsePct(m[3]),
      interestCharge: parseMoney(m[4]),
      sourceSnippet: m[0].slice(0, 160),
      confidence: 0.75,
    });
  }

  if (
    summary.totalOutstandingBalance == null &&
    summary.outstandingPrincipalBalance != null
  ) {
    const parts = [
      summary.outstandingPrincipalBalance,
      summary.outstandingInterestCharge ?? 0,
      summary.outstandingFees ?? 0,
    ];
    summary.totalOutstandingBalance = parts.reduce((a, b) => a + b, 0);
    warnings.push(
      'Total outstanding derived from principal + interest + fees (not printed as a single line)',
    );
  }

  if (
    summary.availableCredit == null &&
    summary.creditLimit != null &&
    summary.totalOutstandingBalance != null
  ) {
    summary.availableCredit = Math.max(
      0,
      summary.creditLimit - summary.totalOutstandingBalance,
    );
    warnings.push(
      'Available credit derived from credit limit − total outstanding',
    );
  }

  if (!summary.rateRows.length && summary.interestRatePercent == null) {
    warnings.push('No APR / interest-rate block detected');
  }

  return summary;
}

export function creditCardSummaryToFields(summary: CreditCardSummary) {
  return [
    ['Interest rate', summary.interestRatePercent, '%'],
    ['Credit limit', summary.creditLimit, 'USD'],
    ['Outstanding principal', summary.outstandingPrincipalBalance, 'USD'],
    ['Outstanding interest', summary.outstandingInterestCharge, 'USD'],
    ['Outstanding fees', summary.outstandingFees, 'USD'],
    ['Total outstanding', summary.totalOutstandingBalance, 'USD'],
    ['Available credit', summary.availableCredit, 'USD'],
    ['Statement close date', summary.statementCloseDate, 'date'],
    ['Payment due date', summary.paymentDueDate, 'date'],
  ] as const;
}
