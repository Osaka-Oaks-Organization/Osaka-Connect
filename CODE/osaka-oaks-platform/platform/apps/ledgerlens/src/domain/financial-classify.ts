import type { AmountHit, RateHit } from './pdf-amounts';
import {
  uid,
  type ExtractedField,
  type FinancialRecord,
  type FinancialRecordType,
  type ParserResult,
} from './document-parse';

function classifyAmountContext(context: string, flow: AmountHit['suggestedFlow']): FinancialRecordType {
  const c = context.toLowerCase();
  if (/remaining\s+balance|principal\s+balance|outstanding\s+balance|loan\s+balance/.test(c)) {
    return 'debt_balance';
  }
  if (/credit\s+limit|available\s+credit/.test(c)) return 'credit_limit';
  if (/minimum\s+payment|min\.?\s+payment|payment\s+due/.test(c)) return 'minimum_payment';
  if (/monthly\s+payment|scheduled\s+payment|payment\s+received|ach\s+payment/.test(c)) {
    return 'payment';
  }
  if (/\bfee\b|nsf|overdraft|late\s+charge/.test(c)) return 'fee';
  if (/\btax\b|withholding|fica|oasdi/.test(c)) return 'tax';
  if (/ending\s+balance|beginning\s+balance|current\s+balance|account\s+balance/.test(c)) {
    return 'account_balance';
  }
  if (flow === 'income') return 'income';
  if (flow === 'expense') return 'expense';
  if (flow === 'debt') return 'debt_balance';
  return 'unknown';
}

export function fieldsFromAmounts(hits: AmountHit[]): ExtractedField[] {
  return hits.map((hit) => {
    const recordType = classifyAmountContext(hit.context, hit.suggestedFlow);
    return {
      id: uid(),
      key: recordType,
      label: hit.label || recordType,
      rawText: hit.context,
      normalizedValue: Math.abs(hit.amount),
      recordType,
      confidence: hit.confidence,
      reviewStatus: hit.noise && !hit.suggestedFlow ? 'ignored' : 'unreviewed',
      parser: 'financial',
      source: {
        page: null,
        context: hit.context.slice(0, 240),
      },
    };
  });
}

export function fieldsFromRates(rates: RateHit[]): ExtractedField[] {
  return rates.map((rate) => ({
    id: uid(),
    key: 'interest_rate',
    label: `${rate.kind.toUpperCase()} ${rate.rate.toFixed(2)}%`,
    rawText: rate.context,
    normalizedValue: rate.rate,
    recordType: 'interest_rate' as const,
    confidence: rate.confidence,
    reviewStatus: 'unreviewed' as const,
    parser: 'regex' as const,
    source: {
      page: null,
      context: rate.context.slice(0, 240),
    },
  }));
}

export function recordsFromFields(fields: ExtractedField[]): FinancialRecord[] {
  return fields
    .filter((f) => f.reviewStatus !== 'ignored')
    .map((f) => ({
      id: uid(),
      recordType: f.recordType,
      description: f.label,
      amount: typeof f.normalizedValue === 'number' && f.recordType !== 'interest_rate'
        ? f.normalizedValue
        : null,
      ratePct:
        f.recordType === 'interest_rate' && typeof f.normalizedValue === 'number'
          ? f.normalizedValue
          : null,
      frequency: null,
      accountHint: null,
      fieldIds: [f.id],
      confidence: f.confidence,
      reviewStatus: f.reviewStatus,
    }));
}

export function buildParserAggregate(
  fields: ExtractedField[],
  records: FinancialRecord[],
): ParserResult['aggregate'] {
  const byRecordType: Record<string, number> = {};
  const totals = { income: 0, expense: 0, debt: 0 };
  for (const r of records) {
    byRecordType[r.recordType] = (byRecordType[r.recordType] ?? 0) + 1;
    if (r.amount == null) continue;
    if (r.recordType === 'income') totals.income += r.amount;
    else if (r.recordType === 'expense' || r.recordType === 'fee' || r.recordType === 'tax') {
      totals.expense += r.amount;
    } else if (r.recordType === 'debt_balance' || r.recordType === 'payment') {
      totals.debt += r.amount;
    }
  }
  return {
    fieldCount: fields.length,
    recordCount: records.length,
    needsReview: fields.filter((f) => f.reviewStatus === 'unreviewed').length,
    byRecordType,
    totals,
  };
}
