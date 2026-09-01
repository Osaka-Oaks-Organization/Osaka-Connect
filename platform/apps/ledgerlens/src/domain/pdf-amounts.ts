/**
 * PDF amount parsing + aggregation for OCR / extract pipelines.
 * Domain-pure (no Adobe / React).
 */

import {
  documentDateFromText,
  nearestOcrDate,
  uniqueIsoDates,
} from './ocr-dates';

export type MoneyFlow = 'income' | 'expense' | 'debt';

export type AmountHit = {
  amount: number;
  context: string;
  /** Keyword-based suggestion for ledger flow */
  suggestedFlow: MoneyFlow | null;
  confidence: number;
  /** YYYY-MM-DD from nearby OCR / statement header */
  date: string | null;
};

export type AmountAggregate = {
  hits: AmountHit[];
  total: number;
  byFlow: Record<MoneyFlow, number>;
  uniqueAmounts: number[];
  uniqueDates: string[];
  count: number;
};

const INCOME_RE =
  /\b(income|deposit|payroll|salary|wage|refund|credit|payment\s+received|direct\s+deposit|benefit|va\s+comp|compensation|pension|gross|net\s+pay|regular\s+pay|overtime|current\s+earnings|ytd\s+earnings)\b/i;
const EXPENSE_RE =
  /\b(expense|paid|purchase|fee|charge|debit|rent|utility|utilities|grocery|subscription|premium|insurance|tax|withdrawal|due|invoice|bill|deduction|withholding|fica|oasdi|medicare|federal|state\s+tax|tsp|fehb|retire)\b/i;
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

/**
 * Parse currency-like amounts with surrounding context + flow hints.
 * Prefer `$` / `USD` matches; also catch `1,234.56` when nearby finance words.
 */
export function parseAmountsFromText(text: string): AmountHit[] {
  const patterns: RegExp[] = [
    // $1,234.56 | $1234.56 | $1234 | USD 12.34
    /(?:USD|US\$|\$)\s*(-?\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?|-?\d+(?:\.\d{1,2})?)\b/gi,
    // 1,234.56 or 1234.56 without currency symbol
    /(?<![A-Za-z0-9.$])(-?\d{1,3}(?:,\d{3})+\.\d{2}|-?\d+\.\d{2})(?!\d)/g,
  ];

  const seen = new Set<string>();
  const out: AmountHit[] = [];
  const fallbackDate = documentDateFromText(text);

  for (const re of patterns) {
    re.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = re.exec(text)) !== null) {
      const raw = m[1].replace(/,/g, '');
      const amount = Number(raw);
      if (!Number.isFinite(amount) || amount === 0) continue;

      const start = Math.max(0, m.index - 80);
      const end = Math.min(text.length, m.index + m[0].length + 80);
      const context = text.slice(start, end).replace(/\s+/g, ' ').trim();

      if (shouldSkipRaw(raw, context)) continue;

      // Deduplicate same amount + overlapping context window
      const key = `${amount.toFixed(2)}|${context.slice(0, 60)}`;
      if (seen.has(key)) continue;
      seen.add(key);

      const { flow, confidence } = suggestFlow(context);
      out.push({
        amount,
        context,
        suggestedFlow: flow,
        confidence,
        date: nearestOcrDate(text, m.index, fallbackDate),
      });
    }
  }

  // Prefer higher confidence / dollar-sign contexts first
  out.sort((a, b) => b.confidence - a.confidence || Math.abs(b.amount) - Math.abs(a.amount));
  return out.slice(0, 120);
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
    uniqueDates: uniqueIsoDates(hits.map((h) => h.date)),
    count: hits.length,
  };
}

/** Short label for a review row (OCR context is noisy). */
export function labelFromContext(context: string): string {
  const cleaned = context
    .replace(/(?:USD|US\$|\$)\s*-?\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?/gi, ' ')
    .replace(/(?<![A-Za-z0-9])-?\d{1,3}(?:,\d{3})+\.\d{2}(?!\d)/g, ' ')
    .replace(/[^A-Za-z0-9&./+\- ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return (cleaned || 'Document amount').slice(0, 72);
}

/**
 * Default review list: skip OCR noise (page numbers, hours, unlabeled cents).
 * Users can still reveal every hit in the UI.
 */
export function isPrimaryAmountHit(hit: AmountHit): boolean {
  if (hit.confidence >= 0.55) return true;
  if (hit.suggestedFlow && Math.abs(hit.amount) >= 10) return true;
  if (/\$/.test(hit.context) && Math.abs(hit.amount) >= 1) return true;
  return false;
}

/** Merge table cell strings into the extract text for better amount discovery. */
export function appendTablesToText(text: string, tables: string[][]): string {
  if (!tables.length) return text;
  const tableBlob = tables.map((row) => row.join(' | ')).join('\n');
  return `${text}\n\n[tables]\n${tableBlob}`;
}
