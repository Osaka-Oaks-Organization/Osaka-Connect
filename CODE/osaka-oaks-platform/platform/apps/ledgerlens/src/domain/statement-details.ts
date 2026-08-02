/**
 * Country-aware statement summary: credit-card balances/rates + txns.
 * US and JP Stage-2 grammars land in one table; currency drives amount scale.
 */

import {
  extractCreditCardSummary,
  type CreditCardRateRow,
} from './credit-card-summary';
import { parseStatementByCountry } from './statement-dispatch';
import type { NormalizedStatementTxn } from './statement-txn';

export type StatementCountry = 'US' | 'JP';

export type StatementTransaction = {
  itemType: string;
  transactionDate: string | null;
  postedDate: string | null;
  effectiveDate: string | null;
  description: string;
  merchantClean: string | null;
  cardLast4: string | null;
  storeNumber: string | null;
  counterparty: string | null;
  city: string | null;
  region: string | null;
  amount: number | null;
  balance: number | null;
  direction: 'credit' | 'debit' | null;
  currencyCode: 'USD' | 'JPY';
  confidence: number;
  needsLlm: boolean;
};

export type StatementDetails = {
  country: StatementCountry;
  currencyCode: 'USD' | 'JPY';
  balanceType: string | null;
  rateEffectiveDates: string[];
  apr: number | null;
  dailyPeriodicRate: number | null;
  interestCharges: number[];
  interestRate: number | null;
  creditLimit: number | null;
  outstandingPrincipalBalance: number | null;
  outstandingInterestCharge: number | null;
  outstandingFees: number | null;
  totalOutstandingBalance: number | null;
  availableCredit: number | null;
  statementCloseDate: string | null;
  paymentDueDate: string | null;
  allDates: string[];
  accountNumbers: string[];
  reconciliation: {
    checked: number;
    matched: number;
    mismatched: number;
    status: 'matched' | 'review' | 'not_available';
  };
  rateRows: CreditCardRateRow[];
  transactions: StatementTransaction[];
  deterministicTxnCount: number;
  needsLlmTxnCount: number;
};

export function normalizeJapaneseText(value: string): string {
  return value.normalize('NFKC').replace(/\u3000/g, ' ');
}

export function parseJapaneseDate(raw: string): string | null {
  const value = normalizeJapaneseText(raw).trim();
  let m = value.match(/^(令和|平成|昭和)(元|\d{1,2})年(\d{1,2})月(\d{1,2})日$/);
  if (m) {
    const base = m[1] === '令和' ? 2018 : m[1] === '平成' ? 1988 : 1925;
    return iso(base + (m[2] === '元' ? 1 : Number(m[2])), Number(m[3]), Number(m[4]));
  }
  m = value.match(/^([RHS])(\d{1,2})[./-](\d{1,2})[./-](\d{1,2})$/i);
  if (m) {
    const base =
      m[1].toUpperCase() === 'R' ? 2018 : m[1].toUpperCase() === 'H' ? 1988 : 1925;
    return iso(base + Number(m[2]), Number(m[3]), Number(m[4]));
  }
  m = value.match(/^(\d{4})[年./-](\d{1,2})[月./-](\d{1,2})日?$/);
  return m ? iso(Number(m[1]), Number(m[2]), Number(m[3])) : null;
}

function iso(year: number, month: number, day: number): string | null {
  const d = new Date(Date.UTC(year, month - 1, day));
  return d.getUTCFullYear() === year &&
    d.getUTCMonth() === month - 1 &&
    d.getUTCDate() === day
    ? `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
    : null;
}

function money(text: string, labels: string[]): number | null {
  for (const label of labels) {
    const m = text.match(
      new RegExp(
        `${label}\\s*[:：]?\\s*(?:USD|JPY|[$¥￥])?\\s*([()\\-]?[\\d,]+(?:\\.\\d{1,2})?[)]?)`,
        'i',
      ),
    );
    if (!m) continue;
    const negative = m[1].includes('(') || m[1].startsWith('-');
    const n = Number(m[1].replace(/[(),]/g, '').replace(/^-/, ''));
    if (Number.isFinite(n)) return negative ? -n : n;
  }
  return null;
}

function percent(text: string, labels: string[]): number | null {
  for (const label of labels) {
    const m = text.match(new RegExp(`${label}\\s*[:：]?\\s*([\\d.]+)\\s*%`, 'i'));
    if (m && Number.isFinite(Number(m[1]))) return Number(m[1]);
  }
  return null;
}

function detectCountry(text: string): StatementCountry {
  return /[\u3040-\u30ff\u3400-\u9fff]|令和|平成|昭和|円|振込|残高/.test(text)
    ? 'JP'
    : 'US';
}

function mapTxn(t: NormalizedStatementTxn): StatementTransaction {
  const channel =
    t.kind === 'pos' || t.kind === 'pos_credit'
      ? t.direction === 'credit'
        ? 'POS Credit'
        : 'POS Debit'
      : t.kind === 'ach_credit'
        ? 'ACH Deposit'
        : t.kind === 'zelle'
          ? t.direction === 'credit'
            ? 'Zelle credit'
            : 'Zelle debit'
          : t.kind.replace(/_/g, ' ');
  return {
    itemType: channel,
    transactionDate: t.transactionDate,
    postedDate: t.postedDate,
    effectiveDate: null,
    description: t.descriptorRaw || t.merchantClean || '',
    merchantClean: t.merchantClean,
    cardLast4: t.cardLast4,
    storeNumber: t.storeNumber,
    counterparty: t.counterparty,
    city: t.city,
    region: t.region,
    amount: t.amount,
    balance: t.balance,
    direction: t.direction,
    currencyCode: t.currency === 'JPY' ? 'JPY' : 'USD',
    confidence: t.confidence,
    needsLlm: t.needsLlm,
  };
}

export function parseStatementDetails(raw: string): StatementDetails {
  const text = normalizeJapaneseText(raw);
  const country = detectCountry(text);
  const currencyCode = country === 'JP' ? 'JPY' : 'USD';

  const dateTokens =
    text.match(
      /(?:令和|平成|昭和)(?:元|\d{1,2})年\d{1,2}月\d{1,2}日|[RHS]\d{1,2}[./-]\d{1,2}[./-]\d{1,2}|\d{4}[年./-]\d{1,2}[月./-]\d{1,2}日?|\b\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\b/gi,
    ) ?? [];
  const allDates = [...new Set(dateTokens.map((d) => parseJapaneseDate(d) ?? d))];

  const effective = [
    ...text.matchAll(
      /(?:Rate\s+Effective\s+Date(?:\(s\))?|適用(?:開始)?日)\s*[:：]?\s*([^\n]+)/gi,
    ),
  ].flatMap((m) =>
    (m[1].match(/\S+/g) ?? []).map((d) => parseJapaneseDate(d) ?? d),
  );

  const balanceType =
    text.match(/Type\s+of\s+Balance\s*[:：]?\s*([^\n]+)/i)?.[1]?.trim() ?? null;

  const card = extractCreditCardSummary(text);
  const dispatched = parseStatementByCountry(text, {
    country: country === 'JP' ? 'JP' : 'US',
  });

  const interestCharges = [
    ...text.matchAll(/Interest Charge(?:\(s\))?\s*[:：]?\s*[$¥￥]?\s*([\d,.]+)/gi),
  ].map((m) => Number(m[1].replace(/,/g, '')));

  const availableCredit =
    money(text, ['Available Credit', '利用可能額']) ?? card.availableCredit;

  const transactions = dispatched.transactions.map(mapTxn).slice(0, 500);
  const tieChecks = transactions.slice(1).flatMap((current, index) => {
    const previous = transactions[index];
    if (previous.balance == null || current.balance == null || current.amount == null) return [];
    const signedAmount = current.direction === 'credit' ? current.amount : -current.amount;
    return [Math.abs(previous.balance + signedAmount - current.balance) < 0.011];
  });
  const matched = tieChecks.filter(Boolean).length;
  const accountNumbers = [
    ...text.matchAll(
      /(?:account|checking|savings|share|loan|credit\s*card)(?:\s+(?:number|no\.?))?\s*(?:-|:|#)?\s*(?:[*xX•-]*)(\d{4,17})/gi,
    ),
  ].map((match) => match[1]);

  return {
    country,
    currencyCode,
    balanceType:
      balanceType ??
      card.rateRows[0]?.balanceTypeRaw ??
      null,
    rateEffectiveDates: [
      ...new Set([
        ...effective,
        ...card.rateRows
          .map((r) => r.rateEffectiveDate)
          .filter((d): d is string => Boolean(d)),
      ]),
    ],
    apr:
      percent(text, ['APR', 'Annual Percentage Rate', '年率']) ??
      card.rateRows[0]?.aprPercent ??
      null,
    dailyPeriodicRate:
      percent(text, ['Daily Periodic Rate', '日歩', '日次利率']) ??
      card.rateRows[0]?.dailyPeriodicRate ??
      null,
    interestCharges: interestCharges.length
      ? interestCharges
      : card.rateRows
          .map((r) => r.interestCharge)
          .filter((n): n is number => n != null),
    interestRate:
      percent(text, ['Interest Rate', '利率']) ?? card.interestRatePercent,
    creditLimit:
      money(text, ['Credit Limit', '利用限度額', '極度額']) ?? card.creditLimit,
    outstandingPrincipalBalance:
      money(text, ['Outstanding Principal Balance', '元金残高']) ??
      card.outstandingPrincipalBalance,
    outstandingInterestCharge:
      money(text, [
        'Outstanding Interest Charge',
        '未払利息',
        '利息残高',
      ]) ?? card.outstandingInterestCharge,
    outstandingFees:
      money(text, ['Outstanding Fees', '未払手数料', '手数料残高']) ??
      card.outstandingFees,
    totalOutstandingBalance:
      money(text, ['Total Outstanding Balance', '合計残高', '総残高']) ??
      card.totalOutstandingBalance,
    availableCredit,
    statementCloseDate: card.statementCloseDate,
    paymentDueDate: card.paymentDueDate,
    allDates: [
      ...new Set([
        ...allDates,
        ...effective,
        card.statementCloseDate,
        card.paymentDueDate,
      ].filter(Boolean) as string[]),
    ],
    accountNumbers: [...new Set(accountNumbers)],
    reconciliation: {
      checked: tieChecks.length,
      matched,
      mismatched: tieChecks.length - matched,
      status:
        tieChecks.length === 0
          ? 'not_available'
          : matched === tieChecks.length
            ? 'matched'
            : 'review',
    },
    rateRows: card.rateRows,
    transactions,
    deterministicTxnCount: dispatched.deterministicCount,
    needsLlmTxnCount: dispatched.needsLlmCount,
  };
}
