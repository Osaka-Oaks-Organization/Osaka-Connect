import type { DocumentOwnerMeta, ParserResult } from '@/domain/document-parse';
import type { DescriptorRecord } from '@/domain/descriptor-parser';
import type { CreditReportAnalysis } from '@/domain/credit-report';
import type { AmountHit, RateHit } from '@/domain/pdf-amounts';
import type { StatementDetails } from '@/domain/statement-details';
import type { ReviewTxn } from '@/domain/review-txn';
import type { StatementAccountInfo } from '@/domain/statement-account';

export type DocumentStatus =
  'queued' | 'uploading' | 'extracting' | 'review_required' | 'ready' | 'completed' | 'failed';

export type ReviewStatus = 'unreviewed' | 'confirmed' | 'edited' | 'ignored';

export type DocTab = 'overview' | 'review' | 'records' | 'preview' | 'processing';

export type QueueFilter = 'queue' | 'review' | 'completed';

export type WorkspaceAmount = AmountHit & {
  id: string;
  reviewStatus: ReviewStatus;
  /** Merchant/company and location parsed from the source transaction descriptor. */
  descriptor?: DescriptorRecord;
  /** Editable source-row data; kept with the amount through confirmation. */
  transaction?: {
    itemType: string;
    postedDate: string | null;
    transactionDate: string | null;
    description: string;
    accountNumber: string | null;
    cardLast4: string | null;
    runningBalance: number | null;
    direction: 'credit' | 'debit' | null;
  };
  /** Colored catalog labels (slugs) with system links */
  labels?: string[];
  /** Prevent a confirmed extraction from being posted to the ledger twice. */
  posted?: boolean;
};

export type RateCandidate = RateHit & { id: string };

export type RateField = {
  id: string;
  rate: number;
  preferredId: string;
  candidates: RateCandidate[];
};

export type WorkspaceDocument = {
  id: string;
  name: string;
  status: DocumentStatus;
  error?: string;
  text: string;
  amounts: WorkspaceAmount[];
  rates: RateField[];
  pipeline: string[];
  tables: string[][];
  ocrNote?: string;
  classifiedAs?: string;
  /** Owner-retained parse envelope (person-scoped). */
  meta?: DocumentOwnerMeta;
  parseResult?: ParserResult;
  descriptors?: DescriptorRecord[];
  /** Pretty JSON export for Processing tab. */
  prettyJson?: string;
  /** Company / institution on the statement */
  company?: string | null;
  /** Mailing / service location line */
  locationLabel?: string | null;
  creditAnalysis?: CreditReportAnalysis;
  /** Credit-card balances/rates + country-dispatched txns */
  statementDetails?: StatementDetails;
  /** Colored labels with system links (document-level) */
  labels?: string[];
  /** Statement account identifiers for linking */
  accountInfo?: StatementAccountInfo;
  /**
   * Editable transaction rows — review/edit/add before confirm → Records.
   * Prefer these over raw amounts for statement documents.
   */
  reviewTxns?: ReviewTxn[];
};

export function uid(): string {
  return crypto.randomUUID();
}

/** Collapse duplicate rate detections (same value) into one field with candidates. */
export function collapseRateFields(rates: RateHit[]): RateField[] {
  const groups = new Map<string, RateCandidate[]>();
  for (const r of rates) {
    const key = r.rate.toFixed(2);
    const list = groups.get(key) ?? [];
    list.push({ ...r, id: uid() });
    groups.set(key, list);
  }
  return Array.from(groups.entries()).map(([key, candidates]) => {
    const preferred = [...candidates].sort((a, b) => b.confidence - a.confidence)[0];
    return {
      id: `rate-${key}`,
      rate: Number(key),
      preferredId: preferred.id,
      candidates,
    };
  });
}

export function toWorkspaceAmounts(hits: AmountHit[]): WorkspaceAmount[] {
  return hits.map((hit) => ({
    ...hit,
    id: uid(),
    reviewStatus: hit.noise && !hit.suggestedFlow ? 'ignored' : 'unreviewed',
  }));
}

export function needsReviewCount(doc: WorkspaceDocument): number {
  if (doc.reviewTxns?.length) {
    return doc.reviewTxns.filter(
      (t) => t.reviewStatus === 'unreviewed' || t.reviewStatus === 'edited',
    ).length;
  }
  return doc.amounts.filter((a) => a.reviewStatus === 'unreviewed' || a.reviewStatus === 'edited')
    .length;
}

export function confirmedCount(doc: WorkspaceDocument): number {
  if (doc.reviewTxns?.length) {
    return doc.reviewTxns.filter((t) => t.reviewStatus === 'confirmed').length;
  }
  return doc.amounts.filter((a) => a.reviewStatus === 'confirmed').length;
}

export function unpostedConfirmedCount(doc: WorkspaceDocument): number {
  if (doc.reviewTxns?.length) {
    return doc.reviewTxns.filter((t) => t.reviewStatus === 'confirmed' && !t.posted).length;
  }
  return doc.amounts.filter((a) => a.reviewStatus === 'confirmed' && !a.posted).length;
}

export function statusLabel(status: DocumentStatus): string {
  switch (status) {
    case 'queued':
      return 'Queued';
    case 'uploading':
      return 'Uploading';
    case 'extracting':
      return 'Processing';
    case 'review_required':
      return 'Review required';
    case 'ready':
      return 'Ready';
    case 'completed':
      return 'Completed';
    case 'failed':
      return 'Failed';
    default:
      return status;
  }
}

export function inferDocType(name: string, text: string): string {
  const blob = `${name} ${text.slice(0, 800)}`.toLowerCase();
  if (/pay\s*stub|earnings|payroll|wages/.test(blob)) return 'Pay stub';
  if (/credit\s*report|fico|equifax|experian|transunion/.test(blob)) {
    return 'Credit report';
  }
  if (/loan|mortgage|principal|amort/.test(blob)) return 'Loan statement';
  if (/statement|account\s+summary/.test(blob)) return 'Account statement';
  return 'Financial document';
}

export function inferInstitution(text: string): string | null {
  const head = text.slice(0, 1200);
  const m =
    head.match(
      /\b(NFCU|Navy Federal|Chase|Amex|American Express|Capital One|Wells Fargo|Bank of America|Citi|USAA|SoFi)\b/i,
    ) ?? null;
  return m?.[1] ?? null;
}

export function primaryActionLabel(args: {
  docs: WorkspaceDocument[];
  selected: WorkspaceDocument | null;
  canPersist: boolean;
}): string {
  const { docs, selected, canPersist } = args;
  if (!canPersist) return 'Sign in to save';
  if (!docs.length) return 'Upload documents';
  const extracting = docs.some((d) => d.status === 'extracting' || d.status === 'uploading');
  if (extracting) return 'Processing…';
  if (selected) {
    const n = needsReviewCount(selected);
    if (n > 0) return `Review ${n} item${n === 1 ? '' : 's'}`;
    const c = unpostedConfirmedCount(selected);
    if (c > 0) {
      return `Add ${c} record${c === 1 ? '' : 's'} to ledger`;
    }
    if (selected.status === 'completed') return 'Completed';
    return 'Mark document done';
  }
  const need = docs.filter((d) => d.status === 'review_required').length;
  if (need > 0) return `Review ${need} document${need === 1 ? '' : 's'}`;
  return 'Upload documents';
}
