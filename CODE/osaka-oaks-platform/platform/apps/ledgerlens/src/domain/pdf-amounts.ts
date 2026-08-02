/**
 * PDF amount parsing + aggregation for OCR / extract pipelines.
 * Domain-pure (no Adobe / React).
 */

export type MoneyFlow = 'income' | 'expense' | 'debt';

/** How often this amount recurs (used to normalize to monthly). */
export type AmountFrequency =
  | 'weekly'
  | 'biweekly'
  | 'monthly'
  | 'quarterly'
  | 'yearly';

export const AMOUNT_FREQUENCIES: AmountFrequency[] = [
  'weekly',
  'biweekly',
  'monthly',
  'quarterly',
  'yearly',
];

export type AmountHit = {
  amount: number;
  context: string;
  /**
   * Human-readable payee / line name for stakeholder review.
   * Prefer this over raw OCR context when displaying or saving.
   */
  label: string;
  /** Keyword-based suggestion for ledger flow */
  suggestedFlow: MoneyFlow | null;
  confidence: number;
  /** Suggested or user-selected recurrence */
  frequency: AmountFrequency;
  /** Source PDF name when batching uploads */
  sourceDoc?: string;
  /**
   * Likely statement noise (page headers, account numbers, repeated totals)
   * — hide from default review, still available under "Show all".
   */
  noise?: boolean;
};

export type RateHit = {
  /** Annual rate as percent, e.g. 19.99 */
  rate: number;
  context: string;
  kind: 'apr' | 'interest' | 'rate';
  confidence: number;
  sourceDoc?: string;
};

export type AmountAggregate = {
  hits: AmountHit[];
  total: number;
  byFlow: Record<MoneyFlow, number>;
  uniqueAmounts: number[];
  count: number;
};

export type DebtCandidate = {
  sourceDoc: string;
  name: string;
  balance: number;
  aprAnnual: number;
  minPayment?: number;
  confidence: number;
};

/** Always `$xx.yy` (two decimal places). */
export function formatMoney(n: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n);
}

/** Always `x.xx%`. */
export function formatRatePct(rate: number): string {
  return `${rate.toFixed(2)}%`;
}

const INCOME_RE =
  /\b(income|deposit|payroll|salary|wage|refund|credit|payment\s+received|direct\s+deposit|benefit|va\s+comp|compensation|pension)\b/i;
const EXPENSE_RE =
  /\b(expense|paid|purchase|fee|charge|debit|rent|utility|utilities|grocery|subscription|premium|insurance|tax|withdrawal|due|invoice|bill)\b/i;
const DEBT_RE =
  /\b(loan|debt|mortgage|principal|interest|balance\s+owed|apr|financed|installment|credit\s+card|owed|owing)\b/i;

/** Skip dates, page nums, years, tiny integers without cents that look like IDs. */
function shouldSkipRaw(raw: string, context: string): boolean {
  if (/^\d{4}$/.test(raw) && Number(raw) >= 1900 && Number(raw) <= 2100) {
    return true;
  }
  if (/^\d{1,2}$/.test(raw)) return true;
  if (/\bpage\s+\d+\b/i.test(context) && !/\$/.test(context)) return true;
  if (/\b(acct|account|ref|confirmation|zip|ssn)\b/i.test(context) && !/\$/.test(context)) {
    return true;
  }
  return false;
}

const STATEMENT_FIELD_RE =
  /\b((?:new|previous|current|outstanding|statement|ending|beginning|principal|loan|credit)\s+balance|balance\s+(?:due|owed|forward)|(?:minimum|min\.?|monthly|scheduled|total)\s+payment(?:\s+due)?|payment\s+due(?:\s+date)?|amount\s+due|past\s+due|interest\s+(?:charged|paid|this\s+period)|finance\s+charge|purchases?(?:\s+this\s+period)?|credits?(?:\s+this\s+period)?|payments?\s+(?:received|this\s+period)|cash\s+advances?|fees?\s+(?:charged|this\s+period)|available\s+credit|credit\s+limit|total\s+(?:fees|interest|purchases|payments|credits)|payroll(?:\s+deposit)?|direct\s+deposit|rent|mortgage)\b/i;

const INSTITUTION_RE =
  /\b(NFCU|Navy\s+Federal(?:\s+Credit\s+Union)?|Chase|Amex|American\s+Express|Capital\s+One|Citi(?:bank)?|Bank\s+of\s+America|Wells\s+Fargo|USAA|Discover|Synchrony|SoFi|Ally|PNC|TD\s+Bank|Truist|Fidelity|Vanguard|Schwab)\b/i;

const NOISE_CONTEXT_RE =
  /\b(access\s+no\.?|member\s+no\.?|po\s+box|mark\s+['']?x['']?\s+to\s+change|address.?order|page\s+\d+|statement\s+period|od\s+\d{2}\/\d{2})\b/i;

/**
 * Turn a messy OCR window into a short payee / line label stakeholders can edit.
 */
export function labelForHit(
  context: string,
  amount: number,
  sourceDoc?: string,
): string {
  const field = context.match(STATEMENT_FIELD_RE)?.[1];
  if (field) {
    return field
      .replace(/\s+/g, ' ')
      .trim()
      .replace(/\b\w/g, (c) => c.toUpperCase());
  }

  const institution = context.match(INSTITUTION_RE)?.[1];
  if (institution) {
    return `${institution.replace(/\s+/g, ' ').trim()} · ${formatMoney(Math.abs(amount))}`;
  }

  // Drop account/date noise, keep alphabetic tokens that look like a merchant.
  const cleaned = context
    .replace(/\$?-?\d[\d,]*(?:\.\d{2})?/g, ' ')
    .replace(/\b\d{1,2}\/\d{1,2}(?:\/\d{2,4})?\b/g, ' ')
    .replace(/\b(access|acct|account|member|ref|no\.?|od|po|box|stmsscm)\b/gi, ' ')
    .replace(/[^A-Za-z\s&'-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const words = cleaned
    .split(' ')
    .filter((w) => w.length > 1)
    .slice(0, 6);
  if (words.length >= 2) {
    return words.map((w) => w[0]!.toUpperCase() + w.slice(1).toLowerCase()).join(' ');
  }

  if (sourceDoc) {
    return sourceDoc.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ').trim() || 'Statement line';
  }
  return `Amount ${formatMoney(Math.abs(amount))}`;
}

export function isNoiseHit(context: string, confidence: number): boolean {
  if (confidence >= 0.7) return false;
  if (STATEMENT_FIELD_RE.test(context)) return false;
  if (NOISE_CONTEXT_RE.test(context) && !/\$/.test(context.slice(0, 20))) return true;
  if (NOISE_CONTEXT_RE.test(context) && confidence < 0.55) return true;
  return confidence < 0.4;
}

function suggestFlow(context: string): {
  flow: MoneyFlow | null;
  confidence: number;
} {
  const scores: Array<{ flow: MoneyFlow; confidence: number }> = [];
  if (DEBT_RE.test(context)) scores.push({ flow: 'debt', confidence: 0.8 });
  if (INCOME_RE.test(context)) scores.push({ flow: 'income', confidence: 0.75 });
  if (EXPENSE_RE.test(context)) scores.push({ flow: 'expense', confidence: 0.7 });
  if (!scores.length && /\$/.test(context)) {
    scores.push({ flow: 'expense', confidence: 0.35 });
  }
  if (!scores.length) return { flow: null, confidence: 0.2 };
  scores.sort((a, b) => b.confidence - a.confidence);
  return scores[0];
}

/** Infer recurrence from OCR context words. */
export function suggestFrequency(context: string): AmountFrequency {
  if (/\b(bi[-\s]?weekly|every\s+other\s+week|fortnightly|semi[-\s]?monthly)\b/i.test(context)) {
    return 'biweekly';
  }
  if (/\b(per\s+week|weekly|each\s+week|\/\s*wk|a\s+week)\b/i.test(context)) {
    return 'weekly';
  }
  if (/\b(per\s+year|yearly|annually|annual|\/\s*yr|a\s+year)\b/i.test(context)) {
    return 'yearly';
  }
  if (/\b(per\s+quarter|quarterly|\/\s*qtr|each\s+quarter)\b/i.test(context)) {
    return 'quarterly';
  }
  if (/\b(per\s+month|monthly|\/\s*mo|each\s+month|a\s+month)\b/i.test(context)) {
    return 'monthly';
  }
  return 'monthly';
}

export function formatFrequency(freq: AmountFrequency): string {
  switch (freq) {
    case 'weekly':
      return 'Weekly';
    case 'biweekly':
      return 'Biweekly';
    case 'monthly':
      return 'Monthly';
    case 'quarterly':
      return 'Quarterly';
    case 'yearly':
      return 'Yearly';
  }
}

/**
 * Convert a stated amount at `frequency` into a monthly equivalent.
 * Uses 52/12 weeks and 26/12 biweeks for payroll alignment.
 */
export function toMonthlyAmount(
  amount: number,
  frequency: AmountFrequency = 'monthly',
): number {
  const abs = Math.abs(amount);
  const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
  switch (frequency) {
    case 'weekly':
      return round2((abs * 52) / 12);
    case 'biweekly':
      return round2((abs * 26) / 12);
    case 'monthly':
      return round2(abs);
    case 'quarterly':
      return round2(abs / 3);
    case 'yearly':
      return round2(abs / 12);
  }
}

/**
 * Parse currency-like amounts with surrounding context + flow hints.
 * Prefer `$` / `USD` matches; also catch `1,234.56` when nearby finance words.
 */
/**
 * Credit-union style rows:
 *   11-14 POS Debit - … Austin TX 104.00- 1,244.58
 * Trailing minus = debit. Prefer these over bare decimal scraping.
 */
export function parseStatementLedgerLines(text: string): AmountHit[] {
  const rowRe =
    /^(\d{2}-\d{2})\s+(.+?)\s+([\d,]+\.\d{2})(-)?(?:\s+([\d,]+\.\d{2}))?\s*$/;
  const hint =
    /\b(POS\s*Debit|POS\s*Credit|ATM\s|ACH\s|Zelle\s|Transfer\s|Deposit\s*-\s*ACH|Direct\s+Deposit|Check\s*#|Fee|Withdrawal|Government\s+Shutdown)/i;
  const chrome =
    /\b(?:MARK\s*["']?X["']?\s*TO\s*CHANGE|DEPOSIT\s+VOUCHER|FOR\s+MAIL\s+USE|PAPERLESS\s+STATEMENTS|ITEMS\s+ON\s+REVERSE|ADDRESS\s*\/?\s*ORDER)\b/i;
  const out: AmountHit[] = [];
  const seen = new Set<string>();

  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim().replace(/\s+/g, ' ');
    if (line.length < 16 || !hint.test(line) || chrome.test(line)) continue;
    const m = line.match(rowRe);
    if (!m) continue;
    const detail = m[2];
    const abs = Number(m[3].replace(/,/g, ''));
    if (!Number.isFinite(abs) || abs === 0) continue;
    const isDebit = Boolean(m[4]);
    const key = `${m[1]}|${detail.slice(0, 80)}|${abs.toFixed(2)}`;
    if (seen.has(key)) continue;
    seen.add(key);

    let flow: MoneyFlow | null = 'expense';
    let confidence = 0.88;
    if (
      /Deposit|Zelle\s+CR|POS\s*Credit|ACH\s+Credit|Direct\s+Deposit|Interest\s+Paid/i.test(
        detail,
      )
    ) {
      flow = 'income';
    } else if (/Loan|Line\s+Of\s+Credit|Principal/i.test(detail)) {
      flow = 'debt';
    } else if (isDebit || /POS\s*Debit|ATM|Withdrawal|Transfer\s+To|Fee|Zelle\s+DB/i.test(detail)) {
      flow = 'expense';
    }

    // Merchant-ish label from detail (drop channel boilerplate)
    const merchantish = detail
      .replace(
        /^(?:POS\s*Debit|POS\s*Credit)\s*-?\s*Debit\s*Card\s*\d{4}(?:\s+Transaction)?\s+\d{2}-\d{2}-\d{2}\s+/i,
        '',
      )
      .replace(/^ATM\s+(?:Fee\s*-?\s*)?Withdrawal\s+\d{2}-\d{2}-\d{2}\s+/i, '')
      .replace(/^Deposit\s*-\s*ACH\s+Paid\s+From\s+/i, '')
      .replace(/^Zelle\s+(?:CR|DB)\s+/i, '')
      .replace(/^Transfer\s+To\s+/i, 'Transfer to ')
      .trim();

    out.push({
      amount: abs,
      context: line,
      label: (merchantish || detail).slice(0, 80),
      suggestedFlow: flow,
      confidence,
      frequency: 'monthly',
      noise: false,
    });
  }
  return out;
}

export function parseAmountsFromText(text: string): AmountHit[] {
  // Statement ledger rows first — they carry full POS/merchant context.
  const fromRows = parseStatementLedgerLines(text);
  const rowKeys = new Set(
    fromRows.map((h) => `${h.amount.toFixed(2)}|${h.context.slice(0, 40)}`),
  );

  const patterns: RegExp[] = [
    // $1,234.56 | trailing-minus credit-union form 1,234.56-
    /(?:USD|US\$|\$)\s*(-?\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?|-?\d+(?:\.\d{1,2})?)\b/gi,
    /(?<![A-Za-z0-9.$])(-?\d{1,3}(?:,\d{3})+\.\d{2}|-?\d+\.\d{2})(-)?(?!\d)/g,
  ];

  const seen = new Set<string>();
  const out: AmountHit[] = [...fromRows];

  for (const re of patterns) {
    re.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = re.exec(text)) !== null) {
      const trailingMinus = m[2] === '-';
      const raw = m[1].replace(/,/g, '');
      let amount = Number(raw);
      if (!Number.isFinite(amount) || amount === 0) continue;
      if (trailingMinus) amount = -Math.abs(amount);
      // A bare decimal immediately followed by % is a rate, not currency.
      if (text.slice(m.index + m[0].length).trimStart().startsWith('%')) continue;

      const start = Math.max(0, m.index - 48);
      const end = Math.min(text.length, m.index + m[0].length + 48);
      const context = text.slice(start, end).replace(/\s+/g, ' ').trim();

      if (shouldSkipRaw(raw, context)) continue;

      // Deduplicate same amount + overlapping context window
      const key = `${Math.abs(amount).toFixed(2)}|${context.slice(0, 60)}`;
      if (seen.has(key) || rowKeys.has(`${Math.abs(amount).toFixed(2)}|${context.slice(0, 40)}`)) {
        continue;
      }
      seen.add(key);

      let { flow, confidence } = suggestFlow(context);
      if (trailingMinus && !flow) {
        flow = 'expense';
        confidence = Math.max(confidence, 0.65);
      }
      const noise = isNoiseHit(context, confidence);
      out.push({
        amount: Math.abs(amount),
        context,
        label: labelForHit(context, Math.abs(amount)),
        suggestedFlow: flow,
        confidence,
        frequency: suggestFrequency(context),
        noise,
      });
    }
  }

  // Prefer statement rows / higher confidence; push noise down
  out.sort(
    (a, b) =>
      Number(Boolean(a.noise)) - Number(Boolean(b.noise)) ||
      b.confidence - a.confidence ||
      Math.abs(b.amount) - Math.abs(a.amount),
  );
  return out.slice(0, 160).map((hit) => ({
    ...hit,
    label: hit.label || labelForHit(hit.context, hit.amount, hit.sourceDoc),
  }));
}

/**
 * Parse interest / APR percentages from OCR text (e.g. 19.99% APR).
 */
export function parseRatesFromText(text: string): RateHit[] {
  const patterns: Array<{
    re: RegExp;
    kind: RateHit['kind'];
    confidence: number;
  }> = [
    {
      re: /(\d{1,2}(?:\.\d{1,3})?)\s*%\s*(?:APR|A\.P\.R\.|annual\s+percentage\s+rate)/gi,
      kind: 'apr',
      confidence: 0.95,
    },
    {
      re: /(?:APR|A\.P\.R\.|annual\s+percentage\s+rate)\s*(?:of|:)?\s*(\d{1,2}(?:\.\d{1,3})?)\s*%/gi,
      kind: 'apr',
      confidence: 0.95,
    },
    {
      re: /(\d{1,2}(?:\.\d{1,3})?)\s*%\s*(?:interest|int\.?|rate)/gi,
      kind: 'interest',
      confidence: 0.85,
    },
    {
      re: /(?:interest|int\.?)\s*(?:rate)?\s*(?:of|:)?\s*(\d{1,2}(?:\.\d{1,3})?)\s*%/gi,
      kind: 'interest',
      confidence: 0.85,
    },
    {
      re: /(\d{1,2}(?:\.\d{1,3})?)\s*%(?!\s*(?:complete|done|off|full))/gi,
      kind: 'rate',
      confidence: 0.4,
    },
  ];

  const seen = new Set<string>();
  const out: RateHit[] = [];

  for (const { re, kind, confidence } of patterns) {
    re.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = re.exec(text)) !== null) {
      const rate = Number(m[1]);
      if (!Number.isFinite(rate) || rate <= 0 || rate > 99.99) continue;

      const start = Math.max(0, m.index - 40);
      const end = Math.min(text.length, m.index + m[0].length + 40);
      const context = text.slice(start, end).replace(/\s+/g, ' ').trim();
      const key = `${rate.toFixed(3)}|${kind}|${context.slice(0, 40)}`;
      if (seen.has(key)) continue;
      seen.add(key);

      out.push({ rate, context, kind, confidence });
    }
  }

  out.sort((a, b) => b.confidence - a.confidence || b.rate - a.rate);
  return out.slice(0, 40);
}

export function tagHitsWithDoc<T extends AmountHit | RateHit>(
  hits: T[],
  sourceDoc: string,
): T[] {
  return hits.map((h) => {
    if ('amount' in h) {
      const hit = h as AmountHit;
      return {
        ...hit,
        sourceDoc,
        label: labelForHit(hit.context, hit.amount, sourceDoc),
      } as T;
    }
    return { ...h, sourceDoc };
  });
}

export function aggregateAmounts(hits: AmountHit[]): AmountAggregate {
  const byFlow: Record<MoneyFlow, number> = {
    income: 0,
    expense: 0,
    debt: 0,
  };
  const unique = new Set<number>();
  let total = 0;

  for (const h of hits) {
    const abs = Math.abs(h.amount);
    total += abs;
    unique.add(Number(abs.toFixed(2)));
    if (h.suggestedFlow) {
      byFlow[h.suggestedFlow] += abs;
    }
  }

  return {
    hits,
    total,
    byFlow,
    uniqueAmounts: [...unique].sort((a, b) => b - a),
    count: hits.length,
  };
}

/** Pair balances, APRs and payments only within the same source document. */
export function extractDebtCandidates(
  amounts: AmountHit[],
  rates: RateHit[],
): DebtCandidate[] {
  const documents = new Set([
    ...amounts.map((hit) => hit.sourceDoc ?? 'Document'),
    ...rates.map((hit) => hit.sourceDoc ?? 'Document'),
  ]);
  const candidates: DebtCandidate[] = [];

  for (const sourceDoc of documents) {
    const docAmounts = amounts.filter(
      (hit) => (hit.sourceDoc ?? 'Document') === sourceDoc,
    );
    const docRates = rates.filter(
      (hit) => (hit.sourceDoc ?? 'Document') === sourceDoc,
    );
    const rate =
      docRates.find((hit) => hit.kind === 'apr') ??
      docRates.find((hit) => hit.kind === 'interest') ??
      docRates[0];
    if (!rate) continue;

    const balance =
      docAmounts.find((hit) =>
        /(?:new|current|outstanding|statement|principal|loan)\s+balance|balance\s+(?:due|owed)/i.test(
          hit.context,
        ),
      ) ?? docAmounts.find((hit) => hit.suggestedFlow === 'debt');
    if (!balance) continue;

    const payment = docAmounts
      .filter((hit) =>
        /(?:minimum|min\.?|monthly|scheduled)\s+payment|payment\s+due/i.test(
          hit.context,
        ),
      )
      .filter((hit) => hit !== balance)
      .sort((a, b) => Math.abs(a.amount) - Math.abs(b.amount))[0];
    candidates.push({
      sourceDoc,
      name:
        labelForHit(balance.context, balance.amount, sourceDoc) ||
        sourceDoc.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ') ||
        'Debt account',
      balance: Math.abs(balance.amount),
      aprAnnual: rate.rate,
      minPayment: payment ? Math.abs(payment.amount) : undefined,
      confidence: Math.min(balance.confidence, rate.confidence),
    });
  }
  return candidates;
}

/** Merge table cell strings into the extract text for better amount discovery. */
export function appendTablesToText(text: string, tables: string[][]): string {
  if (!tables.length) return text;
  const tableBlob = tables.map((row) => row.join(' | ')).join('\n');
  return `${text}\n\n[tables]\n${tableBlob}`;
}
