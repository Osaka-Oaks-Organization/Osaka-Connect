/**
 * Reviewable statement transactions — edit before confirm → Records / ledger.
 */

import { parseDescriptor, type DescriptorRecord } from './descriptor-parser';
import type { MoneyFlow } from './finance';
import { toIsoDate, toMilitaryDate } from './military-date';
import {
  isInstitutionMailCity,
  splitDatedDescriptor,
} from './review-field-patterns';
import type { StatementTransaction } from './statement-details';
import type { AmountHit } from './pdf-amounts';
import { extractStatementAccount, type StatementAccountInfo } from './statement-account';
import type { ReviewStatus } from './document-workspace';

export type ReviewTxnStatus = 'unreviewed' | 'confirmed' | 'edited' | 'ignored';

export type ReviewTxn = {
  id: string;
  /** Linked document workspace id */
  documentId: string;
  /** Parser / owner document id when available */
  sourceDocumentId: string | null;
  documentKey: string;

  itemType: string;
  channel: string | null;
  postedDateIso: string | null;
  transactionDateIso: string | null;
  /** Military display helpers */
  postedMilitary: string;
  transactionMilitary: string;

  description: string;
  merchant: string | null;
  company: string | null;
  storeNumber: string | null;
  city: string | null;
  region: string | null;
  location: string | null;

  amount: number;
  runningBalance: number | null;
  direction: 'credit' | 'debit' | null;
  flow: MoneyFlow | null;
  currencyCode: 'USD' | 'JPY';

  cardLast4: string | null;
  accountNumberMasked: string | null;
  accountLast4: string | null;
  accountTitle: string | null;
  accountKey: string | null;

  confidence: number;
  needsLlm: boolean;
  reviewStatus: ReviewTxnStatus;
  posted: boolean;
  labels: string[];
  descriptor?: DescriptorRecord;
  rawContext: string;
};

function uid(): string {
  return crypto.randomUUID();
}

function flowFromDirection(
  direction: 'credit' | 'debit' | null,
  itemType: string,
): MoneyFlow | null {
  if (/loan|principal|line of credit/i.test(itemType)) return 'debt';
  if (direction === 'credit') return 'income';
  if (direction === 'debit') return 'expense';
  if (/deposit|zelle credit|ach credit|pos credit/i.test(itemType)) return 'income';
  if (/pos debit|atm|withdrawal|fee|transfer|zelle debit/i.test(itemType)) {
    return 'expense';
  }
  return 'expense';
}

export function buildReviewTxnsFromStatement(input: {
  documentId: string;
  sourceDocumentId?: string | null;
  documentName: string;
  company?: string | null;
  account: StatementAccountInfo;
  transactions: StatementTransaction[];
}): ReviewTxn[] {
  const docKey = `doc:${input.sourceDocumentId ?? input.documentId}`;
  return input.transactions
    .filter((t) => t.itemType !== 'unparsed' || (t.amount != null && t.amount > 0))
    .map((t) => {
      const postedIso = toIsoDate(t.postedDate);
      const txnIso = toIsoDate(t.transactionDate) ?? postedIso;
      const amount = Math.abs(t.amount ?? 0);
      const city = isInstitutionMailCity(t.city) ? null : t.city;
      const region = isInstitutionMailCity(t.city) ? null : t.region;
      const location = [city, region].filter(Boolean).join(', ') || null;
      const desc =
        t.description ||
        [t.merchantClean, t.counterparty].filter(Boolean).join(' · ') ||
        t.itemType;
      const descriptor = parseDescriptor(
        `${t.itemType} ${desc} ${location ?? ''}`.trim(),
      );
      return {
        id: uid(),
        documentId: input.documentId,
        sourceDocumentId: input.sourceDocumentId ?? null,
        documentKey: docKey,
        itemType: t.itemType,
        channel: t.itemType,
        postedDateIso: postedIso,
        transactionDateIso: txnIso,
        postedMilitary: toMilitaryDate(postedIso),
        transactionMilitary: toMilitaryDate(txnIso),
        description: desc.slice(0, 160),
        merchant: t.merchantClean ?? t.counterparty ?? descriptor.merchantName,
        company: input.company ?? null,
        storeNumber: t.storeNumber ?? descriptor.storeNumber,
        city: city ?? (isInstitutionMailCity(descriptor.city) ? null : descriptor.city),
        region,
        location,
        amount,
        runningBalance: t.balance,
        direction: t.direction,
        flow: flowFromDirection(t.direction, t.itemType),
        currencyCode: t.currencyCode,
        cardLast4: t.cardLast4,
        accountNumberMasked: input.account.accountNumberMasked,
        accountLast4: input.account.accountLast4,
        accountTitle: input.account.accountTitle,
        accountKey: input.account.accountKey,
        confidence: t.confidence,
        needsLlm: t.needsLlm,
        reviewStatus: t.needsLlm || amount === 0 ? 'unreviewed' : 'unreviewed',
        posted: false,
        labels: [],
        descriptor: {
          ...descriptor,
          merchantName: t.merchantClean ?? descriptor.merchantName,
          city: t.city ?? descriptor.city,
          state: t.region ?? descriptor.state,
          storeNumber: t.storeNumber ?? descriptor.storeNumber,
          cardLast4: t.cardLast4 ?? descriptor.cardLast4,
        },
        rawContext: desc,
      } satisfies ReviewTxn;
    });
}

/** Fallback: promote amount hits that look like statement rows into review txns. */
export function buildReviewTxnsFromAmounts(input: {
  documentId: string;
  sourceDocumentId?: string | null;
  company?: string | null;
  account: StatementAccountInfo;
  amounts: Array<AmountHit & { id?: string; descriptor?: DescriptorRecord }>;
}): ReviewTxn[] {
  const docKey = `doc:${input.sourceDocumentId ?? input.documentId}`;
  return input.amounts
    .filter((a) => !a.noise && /POS|ATM|ACH|Zelle|Transfer|Deposit/i.test(a.context))
    .map((a) => {
      const d = a.descriptor ?? parseDescriptor(a.context);
      const postedIso = toIsoDate(d.postedDate);
      return {
        id: a.id ?? uid(),
        documentId: input.documentId,
        sourceDocumentId: input.sourceDocumentId ?? null,
        documentKey: docKey,
        itemType: d.channel !== 'unknown' ? d.channel.replace(/_/g, ' ') : 'statement line',
        channel: d.channel,
        postedDateIso: postedIso,
        transactionDateIso: postedIso,
        postedMilitary: toMilitaryDate(postedIso),
        transactionMilitary: toMilitaryDate(postedIso),
        description: (a.label || a.context).slice(0, 160),
        merchant: d.merchantName,
        company: input.company ?? null,
        storeNumber: d.storeNumber,
        city: d.city,
        region: d.state,
        location: d.locationRaw,
        amount: Math.abs(a.amount),
        runningBalance: null,
        direction: d.isCredit ? 'credit' : 'debit',
        flow: a.suggestedFlow,
        currencyCode: 'USD' as const,
        cardLast4: d.cardLast4,
        accountNumberMasked: input.account.accountNumberMasked,
        accountLast4: input.account.accountLast4,
        accountTitle: input.account.accountTitle,
        accountKey: input.account.accountKey,
        confidence: a.confidence,
        needsLlm: d.needsLlm,
        reviewStatus: 'unreviewed' as const,
        posted: false,
        labels: [],
        descriptor: d,
        rawContext: a.context,
      } satisfies ReviewTxn;
    });
}

export function emptyReviewTxn(partial: Partial<ReviewTxn> & Pick<ReviewTxn, 'documentId'>): ReviewTxn {
  const account = {
    accountNumber: null,
    accountNumberMasked: null,
    accountLast4: null,
    accountTitle: null,
    accountKey: null,
  };
  return {
    id: uid(),
    sourceDocumentId: null,
    documentKey: `doc:${partial.documentId}`,
    itemType: 'manual',
    channel: 'manual',
    postedDateIso: new Date().toISOString().slice(0, 10),
    transactionDateIso: new Date().toISOString().slice(0, 10),
    postedMilitary: toMilitaryDate(new Date().toISOString().slice(0, 10)),
    transactionMilitary: toMilitaryDate(new Date().toISOString().slice(0, 10)),
    description: '',
    merchant: null,
    company: null,
    storeNumber: null,
    city: null,
    region: null,
    location: null,
    amount: 0,
    runningBalance: null,
    direction: 'debit',
    flow: 'expense',
    currencyCode: 'USD',
    cardLast4: null,
    accountNumberMasked: account.accountNumberMasked,
    accountLast4: account.accountLast4,
    accountTitle: account.accountTitle,
    accountKey: account.accountKey,
    confidence: 1,
    needsLlm: false,
    reviewStatus: 'edited',
    posted: false,
    labels: [],
    rawContext: '',
    ...partial,
  };
}

export { extractStatementAccount };
export type { StatementAccountInfo };
