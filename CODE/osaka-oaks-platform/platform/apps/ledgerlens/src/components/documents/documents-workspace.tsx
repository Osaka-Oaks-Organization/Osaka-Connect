'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useLedgerStore } from '@/components/ledger-ui';
import { useDebtStore } from '@/components/debt-store';
import { LabelPicker, merchantPlaceLabel } from '@/components/label-picker';
import { ReviewTxnsPanel } from '@/components/documents/review-txns-panel';
import { draftDebtFromOcr } from '@/domain/debt';
import { parseDescriptor } from '@/domain/descriptor-parser';
import { ISSUE_LABELS } from '@/domain/credit-report';
import type { LocationVerificationResult } from '@/domain/location-verify';
import {
  buildReviewTxnsFromAmounts,
  buildReviewTxnsFromStatement,
  extractStatementAccount,
  type ReviewTxn,
} from '@/domain/review-txn';
import {
  REVIEW_FIELD_PATTERNS,
  isInstitutionMailCity,
  parseAmountInput,
  parseDateInput,
  parseLast4,
  splitDatedDescriptor,
} from '@/domain/review-field-patterns';
import { toMilitaryDate } from '@/domain/military-date';
import {
  AMOUNT_FREQUENCIES,
  formatFrequency,
  formatUsd,
  type AmountFrequency,
  type MoneyFlow,
} from '@/domain/finance';
import {
  aggregateAmounts,
  formatRatePct,
  labelForHit,
  parseRatesFromText,
  tagHitsWithDoc,
  type AmountHit,
  type RateHit,
} from '@/domain/pdf-amounts';
import {
  collapseRateFields,
  confirmedCount,
  inferDocType,
  inferInstitution,
  needsReviewCount,
  primaryActionLabel,
  statusLabel,
  toWorkspaceAmounts,
  unpostedConfirmedCount,
  uid,
  type DocTab,
  type QueueFilter,
  type WorkspaceAmount,
  type WorkspaceDocument,
} from '@/domain/document-workspace';

type Mode = 'auto' | 'local' | 'extract' | 'ocr' | 'both';

function ensureLabeled(hit: AmountHit): AmountHit {
  if (hit.label?.trim()) return hit;
  return {
    ...hit,
    label: labelForHit(hit.context, hit.amount, hit.sourceDoc),
  };
}

function prettyName(name: string): string {
  return name
    .replace(/\.pdf$/i, '')
    .replace(/[_-]+/g, ' ')
    .trim();
}

function formatMilitaryDate(value: string | null | undefined): string {
  return toMilitaryDate(value);
}

export function DocumentsWorkspace() {
  const { status: authStatus } = useSession();
  const { addLine, lines, canPersist, log } = useLedgerStore();
  const { upsertDebt } = useDebtStore();

  const [docs, setDocs] = useState<WorkspaceDocument[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [tab, setTab] = useState<DocTab>('overview');
  const [queueFilter, setQueueFilter] = useState<QueueFilter>('queue');
  const [search, setSearch] = useState('');
  const [uploadOpen, setUploadOpen] = useState(false);
  const [mode, setMode] = useState<Mode>('auto');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expandedFieldId, setExpandedFieldId] = useState<string | null>(null);
  const [reviewFilter, setReviewFilter] = useState<'needs' | 'confirmed' | 'ignored' | 'all'>(
    'needs',
  );
  const [selectedAmountIds, setSelectedAmountIds] = useState<Set<string>>(new Set());
  const fileInputRef = useRef<HTMLInputElement>(null!);

  const selected = docs.find((d) => d.id === selectedId) ?? null;

  const kpis = useMemo(() => {
    const allAmounts = docs.flatMap((d) => d.amounts);
    const debtTotal = allAmounts
      .filter((a) => a.suggestedFlow === 'debt' && a.reviewStatus !== 'ignored')
      .reduce((s, a) => s + Math.abs(a.amount), 0);
    const needReview = docs.filter(
      (d) => d.status === 'review_required' || needsReviewCount(d) > 0,
    ).length;
    const records = lines.filter((l) => l.source === 'ocr').length;
    return {
      documents: docs.length,
      needReview,
      debtTotal,
      records,
    };
  }, [docs, lines]);

  const attention = useMemo(() => {
    const items: string[] = [];
    let classify = 0;
    let lowRate = 0;
    for (const d of docs) {
      classify += d.amounts.filter(
        (a) => a.reviewStatus === 'unreviewed' && !a.suggestedFlow,
      ).length;
      lowRate += d.rates.filter((r) => r.candidates.length > 1).length;
    }
    if (classify) items.push(`${classify} amount${classify === 1 ? '' : 's'} need classification`);
    if (lowRate) items.push(`${lowRate} rate${lowRate === 1 ? '' : 's'} with multiple matches`);
    const failed = docs.filter((d) => d.status === 'failed').length;
    if (failed) items.push(`${failed} document${failed === 1 ? '' : 's'} failed`);
    return items;
  }, [docs]);

  const visibleDocs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return docs.filter((d) => {
      if (queueFilter === 'queue' && d.status === 'completed') return false;
      if (queueFilter === 'review') {
        if (d.status !== 'review_required' && needsReviewCount(d) === 0) return false;
      }
      if (queueFilter === 'completed' && d.status !== 'completed') return false;
      if (!q) return true;
      return d.name.toLowerCase().includes(q) || prettyName(d.name).toLowerCase().includes(q);
    });
  }, [docs, queueFilter, search]);

  const recentLedger = useMemo(() => lines.filter((l) => l.source === 'ocr').slice(0, 6), [lines]);

  async function extractOne(file: File): Promise<{
    text: string;
    amounts: AmountHit[];
    rates: RateHit[];
    pipeline: string[];
    tables: string[][];
    ocrNote?: string;
    documentType?: string;
    institution?: string | null;
    company?: string | null;
    locationLabel?: string | null;
    meta?: WorkspaceDocument['meta'];
    parseResult?: WorkspaceDocument['parseResult'];
    descriptors?: WorkspaceDocument['descriptors'];
    prettyJson?: string;
    creditAnalysis?: WorkspaceDocument['creditAnalysis'];
    statementDetails?: WorkspaceDocument['statementDetails'];
  }> {
    const body = new FormData();
    body.set('file', file);
    body.set('mode', mode);
    const apiBase = (process.env.NEXT_PUBLIC_PDF_API_URL ?? '').replace(/\/$/, '');
    const res = await fetch(`${apiBase}/api/pdf/extract`, { method: 'POST', body });
    if (res.status === 404) {
      throw new Error(
        'PDF extract API is not available on this build. Use Docker/Vercel, or set NEXT_PUBLIC_PDF_API_URL.',
      );
    }
    if (res.status === 401) {
      throw new Error('Sign in required to upload and keep document metadata.');
    }
    const data = (await res.json()) as {
      ok?: boolean;
      error?: string;
      text?: string;
      amounts?: AmountHit[];
      rates?: RateHit[];
      pipeline?: string[];
      ocrNote?: string;
      tables?: string[][];
      documentType?: string;
      institution?: string | null;
      company?: string | null;
      locationLabel?: string | null;
      location?: {
        addressRaw: string | null;
        city: string | null;
        state: string | null;
        postal: string | null;
      };
      meta?: WorkspaceDocument['meta'];
      parseResult?: WorkspaceDocument['parseResult'];
      descriptors?: { records?: WorkspaceDocument['descriptors'] };
      prettyJson?: string;
      creditAnalysis?: WorkspaceDocument['creditAnalysis'];
      statementDetails?: WorkspaceDocument['statementDetails'];
    };
    if (!res.ok || !data.ok) throw new Error(data.error ?? 'Extract failed');
    const locationLabel =
      data.locationLabel ??
      (data.meta?.location
        ? [
            data.meta.location.addressRaw,
            [data.meta.location.city, data.meta.location.state, data.meta.location.postal]
              .filter(Boolean)
              .join(', '),
          ]
            .filter(Boolean)
            .join(' · ') || null
        : data.location
          ? [
              data.location.addressRaw,
              [data.location.city, data.location.state, data.location.postal]
                .filter(Boolean)
                .join(', '),
            ]
              .filter(Boolean)
              .join(' · ') || null
          : null);
    return {
      text: data.text ?? '',
      amounts: (data.amounts ?? []).map(ensureLabeled),
      rates: data.rates ?? parseRatesFromText(data.text ?? ''),
      pipeline: data.pipeline ?? [],
      tables: data.tables ?? [],
      ocrNote: data.ocrNote,
      documentType: data.documentType,
      institution: data.institution,
      company: data.company ?? data.meta?.company ?? data.institution ?? null,
      locationLabel,
      meta: data.meta,
      parseResult: data.parseResult,
      descriptors: data.descriptors?.records,
      prettyJson: data.prettyJson,
      creditAnalysis: data.creditAnalysis,
      statementDetails: data.statementDetails,
    };
  }

  async function onUploadFiles(fileList: FileList | File[] | null) {
    if (!canPersist) {
      window.location.href = '/login?callbackUrl=/workspace/documents';
      return;
    }
    if (!fileList) return;
    const files = Array.from(fileList).filter((f) => f.name.toLowerCase().endsWith('.pdf'));
    if (!files.length) {
      setError('PDF only for now');
      return;
    }
    const oversized = files.find((file) => file.size > 25 * 1024 * 1024);
    if (oversized) {
      setError(`${oversized.name} is larger than the 25 MB upload limit.`);
      return;
    }

    setUploadOpen(false);
    setBusy(true);
    setError(null);

    const placeholders: WorkspaceDocument[] = files.map((f) => ({
      id: uid(),
      name: f.name,
      status: 'queued',
      text: '',
      amounts: [],
      rates: [],
      pipeline: [],
      tables: [],
    }));
    setDocs((prev) => [...placeholders, ...prev]);
    setSelectedId(placeholders[0]?.id ?? null);
    setTab('processing');

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const docId = placeholders[i].id;
      setDocs((prev) => prev.map((d) => (d.id === docId ? { ...d, status: 'extracting' } : d)));
      try {
        const result = await extractOne(file);
        const company = result.company ?? result.meta?.company ?? result.institution ?? null;
        const locationLabel =
          result.locationLabel ??
          (result.meta?.location
            ? [
                result.meta.location.addressRaw,
                [result.meta.location.city, result.meta.location.state, result.meta.location.postal]
                  .filter(Boolean)
                  .join(', '),
              ]
                .filter(Boolean)
                .join(' · ') || null
            : null);
        const statementTransactions = result.statementDetails?.transactions ?? [];
        const accountInfo = extractStatementAccount(
          result.text,
          file.name,
          result.statementDetails?.accountNumbers ?? [],
        );
        const claimedTransactions = new Set<number>();
        const amounts = toWorkspaceAmounts(
          tagHitsWithDoc(result.amounts, file.name).map(ensureLabeled),
        ).map((amount) => {
          const descriptor = parseDescriptor(amount.context);
          const transactionIndex = statementTransactions.findIndex((transaction, index) => {
            if (claimedTransactions.has(index) || transaction.amount == null) return false;
            if (Math.abs(Math.abs(transaction.amount) - Math.abs(amount.amount)) > 0.001) return false;
            const clue = transaction.merchantClean ?? transaction.counterparty ?? transaction.description;
            return !clue || amount.context.toLowerCase().includes(clue.slice(0, 18).toLowerCase());
          });
          const transaction = transactionIndex >= 0 ? statementTransactions[transactionIndex] : null;
          if (transactionIndex >= 0) claimedTransactions.add(transactionIndex);
          const isStatementField =
            amount.suggestedFlow === 'debt' ||
            /balance|interest|principal|credit|payment|fee/i.test(amount.label || amount.context);
          return {
            ...amount,
            label: transaction?.merchantClean ?? transaction?.counterparty ?? amount.label,
            transaction: transaction
              ? {
                  itemType: transaction.itemType,
                  postedDate: transaction.postedDate,
                  transactionDate: transaction.transactionDate,
                  description: transaction.description,
                  accountNumber:
                    accountInfo.accountNumber ??
                    result.statementDetails?.accountNumbers[0] ??
                    null,
                  cardLast4: transaction.cardLast4,
                  runningBalance: transaction.balance,
                  direction: transaction.direction,
                }
              : undefined,
            descriptor: {
              ...descriptor,
              // Keep statement totals under the document company; leave purchase
              // lines for descriptor merchant resolution.
              merchantName:
                descriptor.merchantName ?? (isStatementField ? company : descriptor.merchantName),
              city: descriptor.city ?? result.meta?.location?.city ?? null,
              state: descriptor.state ?? result.meta?.location?.state ?? null,
              locationRaw: descriptor.locationRaw ?? result.meta?.location?.addressRaw ?? null,
            },
          };
        });
        let reviewTxns = buildReviewTxnsFromStatement({
          documentId: docId,
          sourceDocumentId: result.meta?.documentId ?? null,
          documentName: file.name,
          company,
          account: accountInfo,
          transactions: statementTransactions,
        });
        if (!reviewTxns.length) {
          reviewTxns = buildReviewTxnsFromAmounts({
            documentId: docId,
            sourceDocumentId: result.meta?.documentId ?? null,
            company,
            account: accountInfo,
            amounts,
            includeAll: true,
          });
        }
        const rates = collapseRateFields(tagHitsWithDoc(result.rates, file.name));
        const need = reviewTxns.length
          ? reviewTxns.filter(
              (t) => t.reviewStatus === 'unreviewed' || t.reviewStatus === 'edited',
            ).length
          : amounts.filter((a) => a.reviewStatus === 'unreviewed').length;
        setDocs((prev) =>
          prev.map((d) =>
            d.id === docId
              ? {
                  ...d,
                  status: need > 0 ? 'review_required' : 'ready',
                  text: result.text,
                  amounts,
                  rates,
                  pipeline: result.pipeline,
                  tables: result.tables,
                  ocrNote: result.ocrNote,
                  classifiedAs:
                    result.documentType ??
                    result.meta?.documentType ??
                    inferDocType(file.name, result.text),
                  meta: result.meta,
                  parseResult: result.parseResult,
                  descriptors: result.descriptors,
                  prettyJson: result.prettyJson,
                  statementDetails: result.statementDetails,
                  company,
                  locationLabel,
                  creditAnalysis: result.creditAnalysis,
                  accountInfo,
                  reviewTxns,
                }
              : d,
          ),
        );
        log(
          'ocr',
          `Parsed ${file.name} (${reviewTxns.length} txns, ${amounts.length} amounts, ${rates.length} rates)`,
        );
      } catch (e) {
        const message = e instanceof Error ? e.message : 'Upload failed';
        setDocs((prev) =>
          prev.map((d) => (d.id === docId ? { ...d, status: 'failed', error: message } : d)),
        );
        log('ocr_error', `${file.name}: ${message}`);
        setError(message);
      }
    }

    setBusy(false);
    setTab('overview');
  }

  function updateAmount(docId: string, amountId: string, patch: Partial<WorkspaceAmount>) {
    setDocs((prev) =>
      prev.map((d) =>
        d.id !== docId
          ? d
          : {
              ...d,
              amounts: d.amounts.map((a) => (a.id === amountId ? { ...a, ...patch } : a)),
            },
      ),
    );
  }

  function confirmAmount(doc: WorkspaceDocument, amount: WorkspaceAmount) {
    if (!canPersist) return;
    if (!amount.suggestedFlow) return;
    updateAmount(doc.id, amount.id, {
      reviewStatus: 'confirmed',
      posted: amount.reviewStatus === 'confirmed' ? amount.posted : false,
    });
  }

  function postConfirmed(doc: WorkspaceDocument) {
    if (!canPersist) return;

    if (doc.reviewTxns?.length) {
      const records = doc.reviewTxns.filter(
        (t) => t.reviewStatus === 'confirmed' && !t.posted && t.flow && t.amount > 0,
      );
      if (!records.length) return;
      records.forEach((t) => {
        const flow = t.flow!;
        addLine({
          flow,
          frequency: 'monthly',
          label: (t.merchant || t.description || 'Statement txn').slice(0, 80),
          amount: Math.abs(t.amount),
          category: t.itemType || flow,
          date: t.postedDateIso || t.transactionDateIso || new Date().toISOString().slice(0, 10),
          source: 'ocr',
          sourceDoc: doc.name,
          tags: ['document', 'ocr', flow, ...(doc.labels ?? []), ...t.labels],
          metadata: {
            documentId: doc.meta?.documentId ?? doc.id,
            documentKey: t.documentKey,
            documentType: doc.meta?.documentType ?? doc.classifiedAs ?? 'unknown',
            institution: doc.company ?? doc.meta?.institution ?? null,
            company: t.company ?? doc.company ?? null,
            parser: 'statement-review',
            confidence: t.confidence,
            rawContext: t.rawContext.slice(0, 500),
            reviewStatus: t.reviewStatus,
            retainedByOwner: Boolean(doc.meta?.retained),
            merchant: t.merchant,
            storeNumber: t.storeNumber,
            city: t.city,
            state: t.region,
            locationRaw: t.location,
            cardLast4: t.cardLast4,
            accountLast4: t.accountLast4 ?? doc.accountInfo?.accountLast4 ?? null,
            accountNumberMasked:
              t.accountNumberMasked ?? doc.accountInfo?.accountNumberMasked ?? null,
            accountKey: t.accountKey ?? doc.accountInfo?.accountKey ?? null,
            accountTitle: t.accountTitle ?? doc.accountInfo?.accountTitle ?? null,
            postedDate: t.postedDateIso,
            transactionDate: t.transactionDateIso,
            postedMilitary: t.postedMilitary,
            transactionMilitary: t.transactionMilitary,
            itemType: t.itemType,
            direction: t.direction,
            runningBalance: t.runningBalance,
            labels: [...(doc.labels ?? []), ...t.labels],
          },
        });
      });
      const postedIds = new Set(records.map((r) => r.id));
      setDocs((prev) =>
        prev.map((d) =>
          d.id === doc.id
            ? {
                ...d,
                status: 'completed',
                reviewTxns: (d.reviewTxns ?? []).map((t) =>
                  postedIds.has(t.id) ? { ...t, posted: true } : t,
                ),
              }
            : d,
        ),
      );
      setTab('records');
      return;
    }

    const records = doc.amounts.filter(
      (a) => a.reviewStatus === 'confirmed' && !a.posted && a.suggestedFlow,
    );
    if (!records.length) return;
    records.forEach((amount) => {
      const flow = amount.suggestedFlow!;
      addLine({
        flow,
        frequency: amount.frequency ?? 'monthly',
        label: (amount.label || 'OCR amount').slice(0, 80),
        amount: Math.abs(amount.amount),
        category: flow,
        date:
          amount.transaction?.transactionDate ??
          amount.transaction?.postedDate ??
          new Date().toISOString().slice(0, 10),
        source: 'ocr',
        sourceDoc: doc.name,
        tags: ['document', 'ocr', flow, ...(doc.labels ?? []), ...(amount.labels ?? [])],
        metadata: {
          documentId: doc.meta?.documentId ?? doc.id,
          documentType: doc.meta?.documentType ?? doc.classifiedAs ?? 'unknown',
          institution: doc.meta?.institution ?? null,
          parser: 'financial',
          confidence: amount.confidence,
          rawContext: amount.context.slice(0, 500),
          reviewStatus: amount.reviewStatus,
          retainedByOwner: Boolean(doc.meta?.retained),
          merchant: amount.descriptor?.merchantName ?? null,
          merchantKey: amount.descriptor?.merchantKey ?? null,
          storeNumber: amount.descriptor?.storeNumber ?? null,
          city: amount.descriptor?.city ?? null,
          state: amount.descriptor?.state ?? null,
          locationRaw: amount.descriptor?.locationRaw ?? null,
          locationIsMerchantHq: amount.descriptor?.locationIsMerchantHq ?? false,
          merchantResolvedBy: amount.descriptor?.resolvedBy ?? null,
          transactionType: amount.transaction?.itemType ?? null,
          postedDate: amount.transaction?.postedDate ?? null,
          transactionDate: amount.transaction?.transactionDate ?? null,
          postedMilitary: toMilitaryDate(amount.transaction?.postedDate),
          transactionMilitary: toMilitaryDate(amount.transaction?.transactionDate),
          accountNumber: amount.transaction?.accountNumber ?? null,
          accountLast4: doc.accountInfo?.accountLast4 ?? null,
          accountNumberMasked: doc.accountInfo?.accountNumberMasked ?? null,
          accountKey: doc.accountInfo?.accountKey ?? null,
          cardLast4: amount.transaction?.cardLast4 ?? amount.descriptor?.cardLast4 ?? null,
          runningBalance: amount.transaction?.runningBalance ?? null,
          direction: amount.transaction?.direction ?? null,
          transactionDescription: amount.transaction?.description ?? amount.context,
          labels: [...(doc.labels ?? []), ...(amount.labels ?? [])],
        },
      });
    });
    const postedIds = new Set(records.map((record) => record.id));
    setDocs((prev) =>
      prev.map((d) =>
        d.id === doc.id
          ? {
              ...d,
              status: 'completed',
              amounts: d.amounts.map((amount) =>
                postedIds.has(amount.id) ? { ...amount, posted: true } : amount,
              ),
            }
          : d,
      ),
    );
    setTab('records');
  }

  function createDebt(doc: WorkspaceDocument) {
    if (!canPersist) return;
    const balance =
      doc.amounts.find((a) => a.suggestedFlow === 'debt') ??
      [...doc.amounts].sort((a, b) => Math.abs(b.amount) - Math.abs(a.amount))[0];
    const rateField = doc.rates[0];
    if (!balance || !rateField) return;
    const preferred =
      rateField.candidates.find((c) => c.id === rateField.preferredId) ?? rateField.candidates[0];
    const debt = draftDebtFromOcr({
      name: balance.label?.slice(0, 60) || inferInstitution(doc.text) || prettyName(doc.name),
      balance: Math.abs(balance.amount),
      aprAnnual: preferred.rate,
      sourceDoc: doc.name,
    });
    upsertDebt(debt);
    log(
      'debt',
      `Draft debt ${debt.name}: ${formatUsd(debt.balance)} @ ${formatRatePct(debt.aprAnnual)}`,
    );
  }

  function exportMetadata(doc: WorkspaceDocument) {
    if (!canPersist || !doc.meta) return;
    const json = JSON.stringify(
      {
        schema: 'com.osakaoaks.ledgerlens.document-export.v1',
        meta: doc.meta,
        result: doc.parseResult ?? null,
        review: {
          status: doc.status,
          amounts: doc.amounts,
          rates: doc.rates,
        },
        descriptors: doc.descriptors ?? [],
      },
      null,
      2,
    );
    const blob = new Blob([json], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${prettyName(doc.name) || 'ledgerlens-document'}.metadata.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  function runPrimary() {
    if (!canPersist) {
      window.location.href = '/login';
      return;
    }
    if (!docs.length || uploadOpen) {
      setUploadOpen(true);
      return;
    }
    if (busy) return;
    if (selected) {
      const n = needsReviewCount(selected);
      if (n > 0) {
        setTab('review');
        return;
      }
      if (unpostedConfirmedCount(selected) > 0) {
        postConfirmed(selected);
        return;
      }
      if (selected.status === 'completed') {
        setSelectedId(null);
        return;
      }
      setDocs((prev) =>
        prev.map((d) => (d.id === selected.id ? { ...d, status: 'completed' } : d)),
      );
      return;
    }
    const first = docs.find((d) => d.status === 'review_required');
    if (first) {
      setSelectedId(first.id);
      setTab('review');
      return;
    }
    setUploadOpen(true);
  }

  const primaryLabel = primaryActionLabel({
    docs,
    selected,
    canPersist: Boolean(canPersist),
  });

  return (
    <div className="docs-workspace">
      <header
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '0.75rem',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          marginBottom: '0.75rem',
        }}
      >
        <div>
          <h1 className="workspace-title" style={{ marginBottom: '0.35rem' }}>
            Documents
          </h1>
          <p className="muted" style={{ margin: 0 }}>
            Upload, review, and add financial records to your ledger
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <input
            type="search"
            placeholder="Search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search documents"
            style={{
              border: '1px solid var(--fog)',
              background: 'transparent',
              padding: '0.45rem 0.7rem',
              minWidth: '10rem',
            }}
          />
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setUploadOpen(true)}
            disabled={busy}
          >
            + Upload
          </button>
        </div>
      </header>

      {!canPersist ? (
        <p className="panel muted" role="status">
          <a href="/login">Sign in</a> to save lines and debts. Guests see empty totals — nothing is
          cached.
        </p>
      ) : null}

      {error ? (
        <p className="panel" role="alert" style={{ color: 'var(--danger, #9f1239)' }}>
          {error}
        </p>
      ) : null}

      <div className="docs-kpi" aria-label="Summary">
        <article>
          <strong>{kpis.documents}</strong>
          <span>Documents</span>
        </article>
        <article>
          <strong>{kpis.needReview}</strong>
          <span>Need review</span>
        </article>
        <article>
          <strong>{formatUsd(kpis.debtTotal)}</strong>
          <span>Debt detected</span>
        </article>
        <article>
          <strong>{kpis.records}</strong>
          <span>Ledger records</span>
        </article>
      </div>

      <div className="docs-local-nav" role="tablist" aria-label="Document views">
        {(
          [
            ['queue', 'Queue'],
            ['review', 'Review'],
            ['completed', 'Completed'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={queueFilter === id}
            onClick={() => setQueueFilter(id)}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="docs-grid-2">
        <section className="panel" style={{ marginBottom: 0 }}>
          <h2 style={{ fontSize: '0.95rem', letterSpacing: '0.04em' }}>DOCUMENT QUEUE</h2>
          {!visibleDocs.length ? (
            <p className="muted">
              No documents yet. Upload a statement to start the review workflow.
            </p>
          ) : (
            visibleDocs.map((doc) => {
              const n = needsReviewCount(doc);
              return (
                <button
                  key={doc.id}
                  type="button"
                  className="docs-queue-row"
                  aria-current={selectedId === doc.id ? 'true' : undefined}
                  onClick={() => {
                    setSelectedId(doc.id);
                    setTab(n > 0 ? 'review' : 'overview');
                    setExpandedFieldId(null);
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <strong style={{ display: 'block' }}>{prettyName(doc.name)}</strong>
                    <span className="muted" style={{ display: 'block', fontSize: '0.85rem' }}>
                      {doc.classifiedAs ?? 'Financial document'}
                      {doc.status === 'extracting' ? ' · Extracting fields' : null}
                      {doc.status === 'failed' && doc.error ? ` · ${doc.error}` : null}
                    </span>
                    <span className="muted" style={{ fontSize: '0.8rem' }}>
                      {statusLabel(doc.status)}
                      {doc.amounts.length ? ` · ${doc.amounts.length} amounts` : null}
                      {n > 0 ? ` · ${n} to review` : null}
                    </span>
                  </div>
                  <span className="chev" aria-hidden>
                    ›
                  </span>
                </button>
              );
            })
          )}
        </section>

        <aside className="panel" style={{ marginBottom: 0 }}>
          <h2 style={{ fontSize: '0.95rem', letterSpacing: '0.04em' }}>NEEDS ATTENTION</h2>
          {!attention.length ? (
            <p className="muted">Nothing flagged. Upload or open a document to continue.</p>
          ) : (
            <ul style={{ margin: '0 0 1rem', paddingLeft: '1.1rem' }}>
              {attention.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          )}
          <button
            type="button"
            className="btn btn-primary"
            style={{ width: '100%' }}
            onClick={runPrimary}
            disabled={busy && primaryLabel.startsWith('Processing')}
          >
            {primaryLabel}
          </button>
        </aside>
      </div>

      <section className="panel">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'baseline',
            gap: '1rem',
          }}
        >
          <h2 style={{ fontSize: '0.95rem', letterSpacing: '0.04em', margin: 0 }}>
            RECENT LEDGER RECORDS
          </h2>
          <a href="/transactions" className="muted">
            View all ›
          </a>
        </div>
        {!recentLedger.length ? (
          <p className="muted">Confirmed document amounts will appear here.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <tbody>
                {recentLedger.map((line) => (
                  <tr key={line.id}>
                    <td>{line.date}</td>
                    <td title={line.label}>
                      {line.label.length > 48 ? `${line.label.slice(0, 48)}…` : line.label}
                    </td>
                    <td style={{ textTransform: 'capitalize' }}>{line.flow}</td>
                    <td>{formatUsd(line.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {selected ? (
        <>
          <div
            className="docs-drawer-backdrop"
            role="presentation"
            onClick={() => setSelectedId(null)}
          />
          <div
            className="docs-drawer"
            role="dialog"
            aria-modal="true"
            aria-label={prettyName(selected.name)}
          >
            <header className="docs-drawer-header">
              <button type="button" className="btn btn-ghost" onClick={() => setSelectedId(null)}>
                ‹ Documents
              </button>
              <div style={{ flex: 1, minWidth: 0 }}>
                <strong style={{ display: 'block' }}>{prettyName(selected.name)}</strong>
                <span className="muted" style={{ fontSize: '0.85rem' }}>
                  {selected.classifiedAs ?? 'Document'} · {statusLabel(selected.status)}
                </span>
              </div>
              <button
                type="button"
                className="btn btn-ghost"
                aria-label="Close"
                onClick={() => setSelectedId(null)}
              >
                ×
              </button>
            </header>

            <div className="docs-drawer-tabs" role="tablist">
              {(
                [
                  ['overview', 'Overview'],
                  ['review', `Review ${needsReviewCount(selected)}`],
                  ['records', `Records ${confirmedCount(selected)}`],
                  ['preview', 'Preview'],
                  ['processing', 'Processing'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={tab === id}
                  onClick={() => setTab(id)}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="docs-drawer-body">
              {tab === 'overview' ? (
                <OverviewTab
                  doc={selected}
                  onCreateDebt={() => createDebt(selected)}
                  canPersist={Boolean(canPersist)}
                />
              ) : null}
              {tab === 'review' ? (
                <ReviewTab
                  doc={selected}
                  filter={reviewFilter}
                  onFilter={setReviewFilter}
                  expandedId={expandedFieldId}
                  onExpand={setExpandedFieldId}
                  selectedIds={selectedAmountIds}
                  onSelectIds={setSelectedAmountIds}
                  onUpdate={updateAmount}
                  onPreferRate={(rateId, candidateId) => {
                    setDocs((prev) =>
                      prev.map((d) =>
                        d.id !== selected.id
                          ? d
                          : {
                              ...d,
                              rates: d.rates.map((r) =>
                                r.id === rateId ? { ...r, preferredId: candidateId } : r,
                              ),
                            },
                      ),
                    );
                  }}
                  onConfirm={(a) => confirmAmount(selected, a)}
                  onIgnore={(a) => updateAmount(selected.id, a.id, { reviewStatus: 'ignored' })}
                  onDocPatch={(patch) =>
                    setDocs((prev) =>
                      prev.map((d) => (d.id === selected.id ? { ...d, ...patch } : d)),
                    )
                  }
                  onReviewTxnsChange={(reviewTxns) =>
                    setDocs((prev) =>
                      prev.map((d) => (d.id === selected.id ? { ...d, reviewTxns } : d)),
                    )
                  }
                  onConfirmTxnsToRecords={() => postConfirmed(selected)}
                  canPersist={Boolean(canPersist)}
                />
              ) : null}
              {tab === 'records' ? <RecordsTab doc={selected} /> : null}
              {tab === 'preview' ? <PreviewTab doc={selected} /> : null}
              {tab === 'processing' ? <ProcessingTab doc={selected} /> : null}
            </div>

            <footer className="docs-drawer-footer">
              <button
                type="button"
                className="btn btn-ghost"
                style={{ color: 'var(--danger, #9f1239)', marginRight: 'auto' }}
                onClick={() => {
                  if (!window.confirm(`Remove ${selected.name} from this review session?`)) return;
                  setDocs((prev) => prev.filter((doc) => doc.id !== selected.id));
                  setSelectedId(null);
                  setSelectedAmountIds(new Set());
                }}
              >
                Remove document
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                disabled={!canPersist || !selected.meta}
                onClick={() => exportMetadata(selected)}
              >
                Export metadata JSON
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => setSelectedId(null)}>
                Close
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={runPrimary}
                disabled={busy || primaryLabel === 'Completed'}
              >
                {primaryLabel}
              </button>
            </footer>
          </div>
        </>
      ) : null}

      {uploadOpen ? (
        <UploadDialog
          mode={mode}
          onMode={setMode}
          onClose={() => setUploadOpen(false)}
          onFiles={onUploadFiles}
          fileInputRef={fileInputRef}
        />
      ) : null}
    </div>
  );
}

function PartyLocationPanel({
  doc,
  onDocPatch,
}: {
  doc: WorkspaceDocument;
  onDocPatch: (patch: Partial<WorkspaceDocument>) => void;
}) {
  const company =
    doc.company ?? doc.meta?.company ?? doc.meta?.institution ?? inferInstitution(doc.text);
  const location =
    doc.locationLabel ??
    (doc.meta?.location
      ? [
          doc.meta.location.addressRaw,
          [doc.meta.location.city, doc.meta.location.state, doc.meta.location.postal]
            .filter(Boolean)
            .join(', '),
        ]
          .filter(Boolean)
          .join(' · ') || null
      : null);
  const merchants = doc.meta?.merchants ?? [];
  const [verifyBusy, setVerifyBusy] = useState(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [verifyResult, setVerifyResult] = useState<LocationVerificationResult | null>(null);
  const [useDeviceGps, setUseDeviceGps] = useState(false);
  const extraLabels = useMemo(() => {
    const fromVerify = (verifyResult?.candidates ?? []).map((c) =>
      merchantPlaceLabel({
        name: c.brand ?? c.name,
        placeId: c.id,
        city: c.city,
        region: c.region,
      }),
    );
    return fromVerify;
  }, [verifyResult]);

  async function runVerify() {
    setVerifyBusy(true);
    setVerifyError(null);
    try {
      let deviceLocation:
        { latitude: number; longitude: number; accuracyMeters?: number } | undefined;
      if (useDeviceGps && typeof navigator !== 'undefined' && navigator.geolocation) {
        deviceLocation = await new Promise((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(
            (pos) =>
              resolve({
                latitude: pos.coords.latitude,
                longitude: pos.coords.longitude,
                accuracyMeters: pos.coords.accuracy,
              }),
            (err) => reject(err),
            { enableHighAccuracy: true, timeout: 12000 },
          );
        });
      }
      const primary = merchants[0];
      const res = await fetch('/api/location/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: [company, location, primary?.name, primary?.location].filter(Boolean).join(' '),
          merchantName: primary?.name ?? company ?? undefined,
          city: doc.meta?.location?.city ?? undefined,
          region: doc.meta?.location?.state ?? undefined,
          postalCode: doc.meta?.location?.postal ?? undefined,
          storeNumber: primary?.storeNumber ?? undefined,
          country: /[\u3040-\u30ff\u3400-\u9fff]/.test(doc.text) ? 'JP' : 'US',
          deviceLocation,
          limit: 5,
        }),
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error ?? 'Verify failed');
      setVerifyResult(data.result as LocationVerificationResult);
    } catch (e) {
      setVerifyError(e instanceof Error ? e.message : 'Location verify failed');
    } finally {
      setVerifyBusy(false);
    }
  }

  function confirmCandidate(index: number) {
    const c = verifyResult?.candidates[index];
    if (!c) return;
    const label = merchantPlaceLabel({
      name: c.brand ?? c.name,
      placeId: c.id,
      city: c.city,
      region: c.region,
    });
    const nextLabels = Array.from(
      new Set([...(doc.labels ?? []), label.slug, 'merchant-verified']),
    );
    onDocPatch({
      company: c.brand ?? c.name,
      locationLabel: c.formattedAddress,
      labels: nextLabels,
    });
  }

  return (
    <div className="panel" style={{ marginBottom: '0.85rem', padding: '0.85rem 1rem' }}>
      <h3 style={{ margin: '0 0 0.5rem', fontSize: '0.95rem' }}>Company &amp; location</h3>
      <dl
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '0.5rem 1rem',
          margin: 0,
        }}
      >
        <div>
          <dt className="muted">Company / merchant</dt>
          <dd style={{ margin: 0, fontWeight: 600 }}>{company ?? 'Needs identification'}</dd>
        </div>
        <div>
          <dt className="muted">Location</dt>
          <dd style={{ margin: 0, fontWeight: 600 }}>{location ?? 'Needs identification'}</dd>
        </div>
      </dl>

      <div style={{ marginTop: '0.75rem' }}>
        <p className="muted" style={{ margin: '0 0 0.35rem' }}>
          Colored labels (dropdown · autofill · system link)
        </p>
        <LabelPicker
          value={doc.labels ?? ['document']}
          onChange={(labels) => onDocPatch({ labels })}
          documentType={doc.classifiedAs}
          extraLabels={extraLabels}
        />
      </div>

      <div
        style={{
          marginTop: '0.75rem',
          display: 'flex',
          flexWrap: 'wrap',
          gap: '0.5rem',
          alignItems: 'center',
        }}
      >
        <label className="muted" style={{ display: 'inline-flex', gap: '0.35rem' }}>
          <input
            type="checkbox"
            checked={useDeviceGps}
            onChange={(e) => setUseDeviceGps(e.target.checked)}
          />
          Use device GPS to rank nearby stores
        </label>
        <button type="button" className="btn secondary" onClick={runVerify} disabled={verifyBusy}>
          {verifyBusy ? 'Verifying…' : 'Verify merchant / place'}
        </button>
      </div>
      {verifyError ? (
        <p className="muted" style={{ color: 'var(--danger, #9f1239)', marginTop: '0.5rem' }}>
          {verifyError}
        </p>
      ) : null}
      {verifyResult ? (
        <div style={{ marginTop: '0.65rem' }}>
          <p style={{ margin: '0 0 0.35rem' }}>
            Status: <strong>{verifyResult.status}</strong> · confidence{' '}
            {(verifyResult.confidence * 100).toFixed(0)}%
          </p>
          {verifyResult.notes.length ? (
            <p className="muted" style={{ margin: '0 0 0.35rem' }}>
              {verifyResult.notes[0]}
            </p>
          ) : null}
          <ul style={{ margin: 0, paddingLeft: '1.1rem' }}>
            {verifyResult.candidates.map((c, i) => (
              <li key={c.id} style={{ marginBottom: '0.35rem' }}>
                <strong>{c.brand ?? c.name}</strong>
                <span className="muted">
                  {' '}
                  · {c.formattedAddress} · score {c.score}
                  {c.signals.distanceMeters != null ? ` · ${c.signals.distanceMeters}m` : ''}
                </span>{' '}
                <button type="button" className="btn secondary" onClick={() => confirmCandidate(i)}>
                  Confirm
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {merchants.length > 0 ? (
        <div style={{ marginTop: '0.65rem' }}>
          <p className="muted" style={{ margin: '0 0 0.35rem' }}>
            Merchants in this document
          </p>
          <ul style={{ margin: 0, paddingLeft: '1.1rem' }}>
            {merchants.slice(0, 8).map((m) => (
              <li key={`${m.name}-${m.location ?? ''}-${m.count}`}>
                <strong>{m.name}</strong>
                {m.location ? <span className="muted"> · {m.location}</span> : null}
                {m.count > 1 ? <span className="muted"> · ×{m.count}</span> : null}
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="muted" style={{ margin: '0.5rem 0 0' }}>
          Expand a row below to confirm per-line merchant and city/state.
        </p>
      )}
    </div>
  );
}

function OverviewTab({
  doc,
  onCreateDebt,
  canPersist,
}: {
  doc: WorkspaceDocument;
  onCreateDebt: () => void;
  canPersist: boolean;
}) {
  const company =
    doc.company ?? doc.meta?.company ?? doc.meta?.institution ?? inferInstitution(doc.text);
  const location =
    doc.locationLabel ??
    (doc.meta?.location
      ? [
          doc.meta.location.addressRaw,
          [doc.meta.location.city, doc.meta.location.state, doc.meta.location.postal]
            .filter(Boolean)
            .join(', '),
        ]
          .filter(Boolean)
          .join(' · ') || null
      : null);
  const balance =
    doc.amounts.find((a) => a.suggestedFlow === 'debt') ??
    [...doc.amounts].sort((a, b) => Math.abs(b.amount) - Math.abs(a.amount))[0];
  const rate = doc.rates[0];
  const preferred = rate?.candidates.find((c) => c.id === rate.preferredId);

  return (
    <div>
      <h3 style={{ marginTop: 0 }}>Document summary</h3>
      <dl
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '0.65rem 1.25rem',
          margin: '0 0 1.25rem',
        }}
      >
        <div>
          <dt className="muted">Company / merchant</dt>
          <dd style={{ margin: 0 }}>{company ?? '—'}</dd>
        </div>
        <div>
          <dt className="muted">Location</dt>
          <dd style={{ margin: 0 }}>{location ?? '—'}</dd>
        </div>
        <div>
          <dt className="muted">Document type</dt>
          <dd style={{ margin: 0 }}>{doc.classifiedAs ?? '—'}</dd>
        </div>
        <div>
          <dt className="muted">Balance</dt>
          <dd style={{ margin: 0 }}>{balance ? formatUsd(Math.abs(balance.amount)) : '—'}</dd>
        </div>
        <div>
          <dt className="muted">Interest rate</dt>
          <dd style={{ margin: 0 }}>
            {preferred ? formatRatePct(preferred.rate) : '—'}
            {rate && rate.candidates.length > 1 ? (
              <span className="muted"> · {rate.candidates.length} matches</span>
            ) : null}
          </dd>
        </div>
        <div>
          <dt className="muted">Extracted records</dt>
          <dd style={{ margin: 0 }}>{doc.amounts.length}</dd>
        </div>
        <div>
          <dt className="muted">Need review</dt>
          <dd style={{ margin: 0 }}>{needsReviewCount(doc)}</dd>
        </div>
      </dl>

      {balance && preferred ? (
        <div className="panel" style={{ marginBottom: '1rem' }}>
          <h3 style={{ marginTop: 0 }}>Suggested action</h3>
          <p style={{ marginTop: 0 }}>
            Create one debt account using the detected balance and interest rate.
          </p>
          <p className="muted">
            {formatUsd(Math.abs(balance.amount))} @ {formatRatePct(preferred.rate)}
          </p>
          <button
            type="button"
            className="btn btn-primary"
            disabled={!canPersist}
            onClick={onCreateDebt}
          >
            Create debt record
          </button>
        </div>
      ) : null}

      <details>
        <summary className="muted">Account details</summary>
        <p className="muted">Source file: {doc.name}</p>
      </details>
      <details>
        <summary className="muted">Detected totals</summary>
        <p className="muted">
          Aggregate {formatUsd(aggregateAmounts(doc.amounts).total)} across {doc.amounts.length}{' '}
          amounts
        </p>
      </details>
      <details>
        <summary className="muted">Document metadata</summary>
        <p className="muted">
          Status {statusLabel(doc.status)}
          {doc.ocrNote ? ` · ${doc.ocrNote}` : ''}
        </p>
      </details>
    </div>
  );
}

function ReviewTab({
  doc,
  filter,
  onFilter,
  expandedId,
  onExpand,
  selectedIds,
  onSelectIds,
  onUpdate,
  onPreferRate,
  onConfirm,
  onIgnore,
  onDocPatch,
  onReviewTxnsChange,
  onConfirmTxnsToRecords,
  canPersist,
}: {
  doc: WorkspaceDocument;
  filter: 'needs' | 'confirmed' | 'ignored' | 'all';
  onFilter: (f: 'needs' | 'confirmed' | 'ignored' | 'all') => void;
  expandedId: string | null;
  onExpand: (id: string | null) => void;
  selectedIds: Set<string>;
  onSelectIds: (s: Set<string>) => void;
  onUpdate: (docId: string, amountId: string, patch: Partial<WorkspaceAmount>) => void;
  onPreferRate: (rateId: string, candidateId: string) => void;
  onConfirm: (a: WorkspaceAmount) => void;
  onIgnore: (a: WorkspaceAmount) => void;
  onDocPatch: (patch: Partial<WorkspaceDocument>) => void;
  onReviewTxnsChange: (txns: ReviewTxn[]) => void;
  onConfirmTxnsToRecords: () => void;
  canPersist: boolean;
}) {
  /** Prefer txn review whenever upload built a reviewTxns array (even if empty — user can Add). */
  // Promote older amount-card sessions into full txn review (no re-upload needed).
  useEffect(() => {
    if (doc.reviewTxns != null) return;
    if (!doc.amounts.length && !doc.statementDetails?.transactions?.length) return;
    const account =
      doc.accountInfo ??
      extractStatementAccount(
        doc.text,
        doc.name,
        doc.statementDetails?.accountNumbers ?? [],
      );
    let reviewTxns = buildReviewTxnsFromStatement({
      documentId: doc.id,
      sourceDocumentId: doc.meta?.documentId ?? null,
      documentName: doc.name,
      company: doc.company,
      account,
      transactions: doc.statementDetails?.transactions ?? [],
    });
    if (!reviewTxns.length) {
      reviewTxns = buildReviewTxnsFromAmounts({
        documentId: doc.id,
        sourceDocumentId: doc.meta?.documentId ?? null,
        company: doc.company,
        account,
        amounts: doc.amounts,
        includeAll: true,
      });
    }
    onDocPatch({ reviewTxns, accountInfo: account });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- migrate once when reviewTxns missing
  }, [doc.id, doc.reviewTxns]);

  const useTxnReview = doc.reviewTxns != null;
  const groups = {
    needs: doc.amounts.filter(
      (a) => a.reviewStatus === 'unreviewed' || a.reviewStatus === 'edited',
    ),
    confirmed: doc.amounts.filter((a) => a.reviewStatus === 'confirmed'),
    ignored: doc.amounts.filter((a) => a.reviewStatus === 'ignored'),
  };
  const rows =
    filter === 'all'
      ? doc.amounts
      : filter === 'needs'
        ? groups.needs
        : filter === 'confirmed'
          ? groups.confirmed
          : groups.ignored;

  const reviewed = groups.confirmed.length + groups.ignored.length;
  const total = doc.amounts.length || 1;

  return (
    <div>
      <PartyLocationPanel doc={doc} onDocPatch={onDocPatch} />

      {doc.statementDetails ? <StatementDetailsPanel details={doc.statementDetails} /> : null}

      {doc.creditAnalysis ? <CreditReportSummary analysis={doc.creditAnalysis} /> : null}

      {useTxnReview ? (
        <ReviewTxnsPanel
          documentId={doc.id}
          accountMasked={doc.accountInfo?.accountNumberMasked}
          accountTitle={doc.accountInfo?.accountTitle}
          accountLast4={doc.accountInfo?.accountLast4}
          accountKey={doc.accountInfo?.accountKey}
          company={doc.company}
          txns={doc.reviewTxns ?? []}
          onChange={onReviewTxnsChange}
          onConfirmToRecords={onConfirmTxnsToRecords}
          canPersist={canPersist}
        />
      ) : null}

      {!useTxnReview ? (
        <>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          gap: '0.75rem',
          flexWrap: 'wrap',
          marginBottom: '0.75rem',
        }}
      >
        <h3 style={{ margin: 0 }}>Review extracted information</h3>
        <span className="muted">
          {reviewed} of {doc.amounts.length} reviewed
        </span>
      </div>

      <div className="docs-local-nav" role="tablist" aria-label="Review groups">
        {(
          [
            ['needs', `Needs review ${groups.needs.length}`],
            ['confirmed', `Confirmed ${groups.confirmed.length}`],
            ['ignored', `Ignored ${groups.ignored.length}`],
            ['all', `All ${doc.amounts.length}`],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={filter === id}
            onClick={() => onFilter(id)}
          >
            {label}
          </button>
        ))}
      </div>
        </>
      ) : null}

      {!useTxnReview ? (
        <>

      {selectedIds.size > 0 ? (
        <div
          className="panel"
          style={{
            display: 'flex',
            gap: '0.5rem',
            alignItems: 'center',
            flexWrap: 'wrap',
          }}
        >
          <span>{selectedIds.size} selected</span>
          <select
            aria-label="Set type"
            defaultValue=""
            onChange={(e) => {
              const flow = e.target.value as MoneyFlow;
              if (!flow) return;
              selectedIds.forEach((id) =>
                onUpdate(doc.id, id, {
                  suggestedFlow: flow,
                  noise: false,
                  reviewStatus: 'edited',
                  posted: false,
                }),
              );
              e.target.value = '';
            }}
          >
            <option value="">Set type ▾</option>
            <option value="income">Income</option>
            <option value="expense">Expense</option>
            <option value="debt">Debt</option>
          </select>
          <select
            aria-label="Set frequency"
            defaultValue=""
            onChange={(e) => {
              const frequency = e.target.value as AmountFrequency;
              if (!frequency) return;
              selectedIds.forEach((id) =>
                onUpdate(doc.id, id, {
                  frequency,
                  reviewStatus: 'edited',
                  posted: false,
                }),
              );
              e.target.value = '';
            }}
          >
            <option value="">Set frequency ▾</option>
            {AMOUNT_FREQUENCIES.map((f) => (
              <option key={f} value={f}>
                {formatFrequency(f)}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="btn btn-primary"
            disabled={!canPersist}
            onClick={() => {
              rows.filter((a) => selectedIds.has(a.id)).forEach((a) => onConfirm(a));
              onSelectIds(new Set());
            }}
          >
            Confirm
          </button>
        </div>
      ) : null}

      <p className="muted" style={{ marginTop: 0 }}>
        Progress {Math.round((reviewed / total) * 100)}%
      </p>

      {doc.rates.map((rate) => (
        <details
          key={rate.id}
          className="docs-field"
          open={expandedId === rate.id}
          onToggle={(e) => onExpand((e.target as HTMLDetailsElement).open ? rate.id : null)}
        >
          <summary>
            <strong>Interest rate · {formatRatePct(rate.rate)}</strong>
            {rate.candidates.length > 1 ? (
              <span className="muted"> · {rate.candidates.length} matches</span>
            ) : null}
          </summary>
          <div style={{ marginTop: '0.75rem' }}>
            {rate.candidates
              .slice()
              .sort((a, b) => b.confidence - a.confidence)
              .map((c) => (
                <label
                  key={c.id}
                  style={{
                    display: 'block',
                    marginBottom: '0.5rem',
                    fontSize: '0.9rem',
                  }}
                >
                  <input
                    type="radio"
                    name={rate.id}
                    checked={rate.preferredId === c.id}
                    onChange={() => onPreferRate(rate.id, c.id)}
                  />{' '}
                  {c.kind} · {Math.round(c.confidence * 100)}%{' '}
                  <span className="muted" title={c.context}>
                    “{c.context.slice(0, 80)}
                    {c.context.length > 80 ? '…' : ''}”
                  </span>
                </label>
              ))}
          </div>
        </details>
      ))}

      {rows.map((amount) => {
        const open = expandedId === amount.id;
        const split = splitDatedDescriptor(amount.label || amount.context);
        const merchant =
          amount.descriptor?.merchantName ||
          split.merchant ||
          amount.label ||
          'Merchant needs review';
        const posted =
          amount.transaction?.postedDate ??
          amount.transaction?.transactionDate ??
          split.dateIso;
        const txnDate = amount.transaction?.transactionDate ?? posted;
        const city = isInstitutionMailCity(amount.descriptor?.city)
          ? null
          : amount.descriptor?.city;
        const state = isInstitutionMailCity(amount.descriptor?.city)
          ? null
          : amount.descriptor?.state;
        return (
          <div key={amount.id} className="docs-field review-amount-card">
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-start' }}>
              <input
                type="checkbox"
                checked={selectedIds.has(amount.id)}
                onChange={(e) => {
                  const next = new Set(selectedIds);
                  if (e.target.checked) next.add(amount.id);
                  else next.delete(amount.id);
                  onSelectIds(next);
                }}
                aria-label={`Select ${amount.label}`}
              />
              <button
                type="button"
                onClick={() => onExpand(open ? null : amount.id)}
                style={{
                  flex: 1,
                  textAlign: 'left',
                  border: 0,
                  background: 'transparent',
                  color: 'inherit',
                  cursor: 'pointer',
                  padding: 0,
                }}
              >
                <strong style={{ display: 'block' }}>{merchant}</strong>
                <span style={{ display: 'block', fontSize: '0.88rem' }}>
                  {formatMilitaryDate(posted)} posted
                  {' · '}
                  {formatMilitaryDate(txnDate)} txn
                  {' · '}
                  {formatUsd(Math.abs(amount.amount))}
                  {amount.suggestedFlow ? ` · ${amount.suggestedFlow}` : ' · untyped'}
                </span>
                <span className="muted" style={{ display: 'block', fontSize: '0.82rem' }}>
                  {[
                    amount.descriptor?.channel && amount.descriptor.channel !== 'unknown'
                      ? amount.descriptor.channel.replace(/_/g, ' ')
                      : null,
                    amount.descriptor?.cardLast4
                      ? `card ····${amount.descriptor.cardLast4}`
                      : null,
                    amount.transaction?.accountNumber
                      ? `acct ${amount.transaction.accountNumber.slice(-4)}`
                      : doc.accountInfo?.accountLast4
                        ? `acct ····${doc.accountInfo.accountLast4}`
                        : null,
                    amount.descriptor?.storeNumber
                      ? `Store #${amount.descriptor.storeNumber}`
                      : null,
                    city,
                    state,
                  ]
                    .filter(Boolean)
                    .join(' · ') || 'Location / account needs review'}
                </span>
                <span className="muted" style={{ display: 'block', fontSize: '0.75rem' }}>
                  {(amount.transaction?.description || amount.context).slice(0, 100)}
                  {(amount.transaction?.description || amount.context).length > 100 ? '…' : ''}
                </span>
              </button>
              <button
                type="button"
                className="btn secondary txn-dismiss-btn"
                title="Dismiss — not using this item"
                onClick={() => onIgnore(amount)}
              >
                Dismiss
              </button>
            </div>
            {open ? (
              <div style={{ marginTop: '0.75rem', paddingLeft: '1.5rem' }}>
                <p className="muted" title={amount.context}>
                  {amount.context.slice(0, 160)}
                  {amount.context.length > 160 ? '…' : ''}
                </p>
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '0.5rem',
                    marginBottom: '0.75rem',
                  }}
                >
                  <label>
                    Type{' '}
                    <select
                      value={amount.suggestedFlow ?? ''}
                      onChange={(e) =>
                        onUpdate(doc.id, amount.id, {
                          suggestedFlow: (e.target.value || null) as MoneyFlow | null,
                          noise: false,
                          reviewStatus: 'edited',
                          posted: false,
                        })
                      }
                    >
                      <option value="">Unknown</option>
                      <option value="income">Income</option>
                      <option value="expense">Expense</option>
                      <option value="debt">Debt balance</option>
                    </select>
                  </label>
                  <label>
                    Frequency{' '}
                    <select
                      value={amount.frequency}
                      onChange={(e) =>
                        onUpdate(doc.id, amount.id, {
                          frequency: e.target.value as AmountFrequency,
                          reviewStatus: 'edited',
                          posted: false,
                        })
                      }
                    >
                      {AMOUNT_FREQUENCIES.map((f) => (
                        <option key={f} value={f}>
                          {formatFrequency(f)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label style={{ flex: 1, minWidth: '12rem' }}>
                    Record title{' '}
                    <input
                      value={amount.label}
                      pattern={REVIEW_FIELD_PATTERNS.merchant}
                      title="Merchant / title"
                      onChange={(e) =>
                        onUpdate(doc.id, amount.id, {
                          label: e.target.value,
                          reviewStatus: 'edited',
                          posted: false,
                        })
                      }
                      style={{ width: '100%' }}
                    />
                  </label>
                  <label>
                    Posted (military){' '}
                    <input
                      placeholder="14 NOV 2025"
                      pattern={REVIEW_FIELD_PATTERNS.date}
                      title="DD MMM YYYY or YYYY-MM-DD"
                      defaultValue={
                        amount.transaction?.postedDate
                          ? formatMilitaryDate(amount.transaction.postedDate)
                          : ''
                      }
                      key={`p-${amount.id}-${amount.transaction?.postedDate}`}
                      onBlur={(e) => {
                        const iso = parseDateInput(e.target.value);
                        if (e.target.value.trim() && !iso) return;
                        onUpdate(doc.id, amount.id, {
                          transaction: {
                            ...(amount.transaction ?? {
                              itemType: amount.descriptor?.channel ?? 'unknown',
                              postedDate: null,
                              transactionDate: null,
                              description: amount.context,
                              accountNumber: null,
                              cardLast4: amount.descriptor?.cardLast4 ?? null,
                              runningBalance: null,
                              direction: null,
                            }),
                            postedDate: iso,
                          },
                          reviewStatus: 'edited',
                          posted: false,
                        });
                      }}
                    />
                    <input
                      type="date"
                      value={amount.transaction?.postedDate ?? ''}
                      onChange={(e) =>
                        onUpdate(doc.id, amount.id, {
                          transaction: {
                            ...(amount.transaction ?? {
                              itemType: amount.descriptor?.channel ?? 'unknown',
                              postedDate: null,
                              transactionDate: null,
                              description: amount.context,
                              accountNumber: null,
                              cardLast4: amount.descriptor?.cardLast4 ?? null,
                              runningBalance: null,
                              direction: null,
                            }),
                            postedDate: e.target.value || null,
                          },
                          reviewStatus: 'edited',
                          posted: false,
                        })
                      }
                    />
                  </label>
                  <label>
                    Transaction date{' '}
                    <input
                      type="date"
                      value={amount.transaction?.transactionDate ?? ''}
                      onChange={(e) =>
                        onUpdate(doc.id, amount.id, {
                          transaction: {
                            ...(amount.transaction ?? {
                              itemType: amount.descriptor?.channel ?? 'unknown',
                              postedDate: null,
                              transactionDate: null,
                              description: amount.context,
                              accountNumber: null,
                              cardLast4: amount.descriptor?.cardLast4 ?? null,
                              runningBalance: null,
                              direction: null,
                            }),
                            transactionDate: e.target.value || null,
                          },
                          reviewStatus: 'edited',
                          posted: false,
                        })
                      }
                    />
                  </label>
                  <label>
                    Amount{' '}
                    <input
                      inputMode="decimal"
                      pattern={REVIEW_FIELD_PATTERNS.amount}
                      title="e.g. 215.67"
                      defaultValue={amount.amount}
                      key={`a-${amount.id}-${amount.amount}`}
                      onBlur={(e) => {
                        const n = parseAmountInput(e.target.value);
                        if (n == null) return;
                        onUpdate(doc.id, amount.id, {
                          amount: n,
                          reviewStatus: 'edited',
                          posted: false,
                        });
                      }}
                      style={{ width: '8rem' }}
                    />
                  </label>
                  <label>
                    Running balance{' '}
                    <input
                      type="number"
                      step="0.01"
                      value={amount.transaction?.runningBalance ?? ''}
                      onChange={(e) =>
                        onUpdate(doc.id, amount.id, {
                          transaction: {
                            ...(amount.transaction ?? {
                              itemType: amount.descriptor?.channel ?? 'unknown',
                              postedDate: null,
                              transactionDate: null,
                              description: amount.context,
                              accountNumber: null,
                              cardLast4: amount.descriptor?.cardLast4 ?? null,
                              runningBalance: null,
                              direction: null,
                            }),
                            runningBalance: e.target.value === '' ? null : Number(e.target.value),
                          },
                          reviewStatus: 'edited',
                          posted: false,
                        })
                      }
                      style={{ width: '8rem' }}
                    />
                  </label>
                  <label style={{ flex: 1, minWidth: '16rem' }}>
                    Full transaction detail{' '}
                    <input
                      value={amount.transaction?.description ?? amount.context}
                      onChange={(e) =>
                        onUpdate(doc.id, amount.id, {
                          transaction: {
                            ...(amount.transaction ?? {
                              itemType: amount.descriptor?.channel ?? 'unknown',
                              postedDate: null,
                              transactionDate: null,
                              description: amount.context,
                              accountNumber: null,
                              cardLast4: amount.descriptor?.cardLast4 ?? null,
                              runningBalance: null,
                              direction: null,
                            }),
                            description: e.target.value,
                          },
                          reviewStatus: 'edited',
                          posted: false,
                        })
                      }
                      style={{ width: '100%' }}
                    />
                  </label>
                  <label>
                    Account number / key{' '}
                    <input
                      value={amount.transaction?.accountNumber ?? ''}
                      pattern={REVIEW_FIELD_PATTERNS.accountNumber}
                      inputMode="numeric"
                      title="4–17 digits"
                      onChange={(e) =>
                        onUpdate(doc.id, amount.id, {
                          transaction: {
                            ...(amount.transaction ?? {
                              itemType: amount.descriptor?.channel ?? 'unknown',
                              postedDate: null,
                              transactionDate: null,
                              description: amount.context,
                              accountNumber: null,
                              cardLast4: amount.descriptor?.cardLast4 ?? null,
                              runningBalance: null,
                              direction: null,
                            }),
                            accountNumber: e.target.value.replace(/\D/g, '') || null,
                          },
                          reviewStatus: 'edited',
                          posted: false,
                        })
                      }
                    />
                  </label>
                  <label>
                    Card last4{' '}
                    <input
                      value={amount.transaction?.cardLast4 ?? amount.descriptor?.cardLast4 ?? ''}
                      maxLength={4}
                      pattern={REVIEW_FIELD_PATTERNS.last4}
                      inputMode="numeric"
                      title="4 digits"
                      onChange={(e) => {
                        const last4 = parseLast4(e.target.value);
                        const digits = e.target.value.replace(/\D/g, '').slice(0, 4) || null;
                        onUpdate(doc.id, amount.id, {
                          transaction: {
                            ...(amount.transaction ?? {
                              itemType: amount.descriptor?.channel ?? 'unknown',
                              postedDate: null,
                              transactionDate: null,
                              description: amount.context,
                              accountNumber: null,
                              cardLast4: null,
                              runningBalance: null,
                              direction: null,
                            }),
                            cardLast4: last4 ?? digits,
                          },
                          descriptor: {
                            ...(amount.descriptor ?? parseDescriptor(amount.context)),
                            cardLast4: last4 ?? digits,
                          },
                          reviewStatus: 'edited',
                          posted: false,
                        });
                      }}
                    />
                  </label>
                  <div style={{ flex: '1 1 100%' }}>
                    <p className="muted" style={{ margin: '0 0 0.25rem' }}>
                      Colored labels
                    </p>
                    <LabelPicker
                      value={amount.labels ?? []}
                      onChange={(labels) =>
                        onUpdate(doc.id, amount.id, {
                          labels,
                          reviewStatus: 'edited',
                          posted: false,
                        })
                      }
                      documentType={doc.classifiedAs}
                    />
                  </div>
                  <label style={{ flex: 1, minWidth: '12rem' }}>
                    Company / merchant{' '}
                    <input
                      value={amount.descriptor?.merchantName ?? ''}
                      placeholder="e.g. H-E-B, Apple, Navy Federal"
                      pattern={REVIEW_FIELD_PATTERNS.merchant}
                      onChange={(e) =>
                        onUpdate(doc.id, amount.id, {
                          descriptor: {
                            ...(amount.descriptor ?? parseDescriptor(amount.context)),
                            merchantName: e.target.value || null,
                            resolvedBy: 'user',
                            confidence: 1,
                            needsReview: false,
                          },
                          reviewStatus: 'edited',
                          posted: false,
                        })
                      }
                      style={{ width: '100%' }}
                    />
                  </label>
                  <label>
                    Store #{' '}
                    <input
                      value={amount.descriptor?.storeNumber ?? ''}
                      pattern={REVIEW_FIELD_PATTERNS.storeNumber}
                      onChange={(e) =>
                        onUpdate(doc.id, amount.id, {
                          descriptor: {
                            ...(amount.descriptor ?? parseDescriptor(amount.context)),
                            storeNumber: e.target.value || null,
                            resolvedBy: 'user',
                          },
                          reviewStatus: 'edited',
                          posted: false,
                        })
                      }
                      style={{ width: '7rem' }}
                    />
                  </label>
                  <label>
                    City{' '}
                    <input
                      value={amount.descriptor?.city ?? ''}
                      pattern={REVIEW_FIELD_PATTERNS.city}
                      onChange={(e) =>
                        onUpdate(doc.id, amount.id, {
                          descriptor: {
                            ...(amount.descriptor ?? parseDescriptor(amount.context)),
                            city: e.target.value || null,
                            resolvedBy: 'user',
                          },
                          reviewStatus: 'edited',
                          posted: false,
                        })
                      }
                    />
                  </label>
                  <label>
                    State{' '}
                    <input
                      value={amount.descriptor?.state ?? ''}
                      maxLength={2}
                      pattern={REVIEW_FIELD_PATTERNS.state}
                      title="2-letter state"
                      onChange={(e) =>
                        onUpdate(doc.id, amount.id, {
                          descriptor: {
                            ...(amount.descriptor ?? parseDescriptor(amount.context)),
                            state: e.target.value.toUpperCase() || null,
                            resolvedBy: 'user',
                          },
                          reviewStatus: 'edited',
                          posted: false,
                        })
                      }
                      style={{ width: '4rem' }}
                    />
                  </label>
                  <label>
                    <input
                      type="checkbox"
                      checked={amount.descriptor?.locationIsMerchantHq ?? false}
                      onChange={(e) =>
                        onUpdate(doc.id, amount.id, {
                          descriptor: {
                            ...(amount.descriptor ?? parseDescriptor(amount.context)),
                            locationIsMerchantHq: e.target.checked,
                            resolvedBy: 'user',
                          },
                          reviewStatus: 'edited',
                          posted: false,
                        })
                      }
                    />{' '}
                    Remote / merchant HQ
                  </label>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn secondary txn-dismiss-btn"
                    onClick={() => onIgnore(amount)}
                  >
                    Dismiss (not using)
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={!canPersist || !amount.suggestedFlow}
                    onClick={() => onConfirm(amount)}
                  >
                    Confirm
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        );
      })}

      {!rows.length ? <p className="muted">No items in this group.</p> : null}
        </>
      ) : null}
    </div>
  );
}

function StatementDetailsPanel({
  details,
}: {
  details: NonNullable<WorkspaceDocument['statementDetails']>;
}) {
  const rows: Array<[string, string]> = [
    ['Country / currency', `${details.country} · ${details.currencyCode}`],
    ['Type of balance', details.balanceType ?? '—'],
    [
      'Rate effective date(s)',
      details.rateEffectiveDates.length ? details.rateEffectiveDates.join(', ') : '—',
    ],
    ['APR', details.apr != null ? `${details.apr}%` : '—'],
    [
      'Daily periodic rate',
      details.dailyPeriodicRate != null ? `${details.dailyPeriodicRate}%` : '—',
    ],
    [
      'Interest charge(s)',
      details.interestCharges.length
        ? details.interestCharges.map((n) => formatUsd(n)).join(', ')
        : '—',
    ],
    ['Interest rate', details.interestRate != null ? `${details.interestRate}%` : '—'],
    ['Credit limit', details.creditLimit != null ? formatUsd(details.creditLimit) : '—'],
    [
      'Outstanding principal',
      details.outstandingPrincipalBalance != null
        ? formatUsd(details.outstandingPrincipalBalance)
        : '—',
    ],
    [
      'Outstanding interest',
      details.outstandingInterestCharge != null
        ? formatUsd(details.outstandingInterestCharge)
        : '—',
    ],
    [
      'Outstanding fees',
      details.outstandingFees != null ? formatUsd(details.outstandingFees) : '—',
    ],
    [
      'Total outstanding',
      details.totalOutstandingBalance != null ? formatUsd(details.totalOutstandingBalance) : '—',
    ],
    [
      'Available credit',
      details.availableCredit != null ? formatUsd(details.availableCredit) : '—',
    ],
    [
      'Dates (military)',
      details.allDates.length
        ? details.allDates.slice(0, 8).map(formatMilitaryDate).join(', ')
        : '—',
    ],
    ['Account number(s)', details.accountNumbers.length ? details.accountNumbers.join(', ') : '—'],
    [
      'Balance tie-out',
      details.reconciliation.status === 'matched'
        ? `${details.reconciliation.matched}/${details.reconciliation.checked} matched`
        : details.reconciliation.status === 'review'
          ? `${details.reconciliation.mismatched} mismatch(es) need review`
          : 'Running balances not available',
    ],
    [
      'Txns parsed',
      `${details.deterministicTxnCount} deterministic · ${details.needsLlmTxnCount} need LLM`,
    ],
  ];

  return (
    <section className="panel" style={{ marginBottom: '1rem' }}>
      <h3 style={{ marginTop: 0 }}>Statement balances &amp; rates</h3>
      <dl
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '0.5rem 1rem',
          margin: 0,
        }}
      >
        {rows.map(([k, v]) => (
          <div key={k}>
            <dt className="muted">{k}</dt>
            <dd style={{ margin: 0 }}>{v}</dd>
          </div>
        ))}
      </dl>
      {details.rateRows.length ? (
        <div className="table-wrap" style={{ marginTop: '0.75rem' }}>
          <table>
            <thead>
              <tr>
                <th>Type of balance</th>
                <th>Effective</th>
                <th>APR</th>
                <th>Daily rate</th>
                <th>Interest charge</th>
              </tr>
            </thead>
            <tbody>
              {details.rateRows.map((r) => (
                <tr key={r.id}>
                  <td>{r.balanceTypeRaw}</td>
                  <td>{r.rateEffectiveDate ?? '—'}</td>
                  <td>{r.aprPercent != null ? `${r.aprPercent}%` : '—'}</td>
                  <td>{r.dailyPeriodicRate != null ? `${r.dailyPeriodicRate}%` : '—'}</td>
                  <td>{r.interestCharge != null ? formatUsd(r.interestCharge) : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      {details.transactions.length ? (
        <div className="table-wrap" style={{ marginTop: '0.75rem' }}>
          <table>
            <thead>
              <tr>
                <th>Item type</th>
                <th>Posted</th>
                <th>Transacted</th>
                <th>Merchant</th>
                <th>Card / account</th>
                <th>Location</th>
                <th>Amount</th>
                <th>Balance</th>
              </tr>
            </thead>
            <tbody>
              {details.transactions.slice(0, 12).map((t, i) => (
                <tr key={`${t.itemType}-${i}`}>
                  <td>{t.itemType}</td>
                  <td>{formatMilitaryDate(t.postedDate)}</td>
                  <td>{formatMilitaryDate(t.transactionDate)}</td>
                  <td>
                    <strong>{t.merchantClean ?? t.counterparty ?? 'Needs review'}</strong>
                    {t.storeNumber ? (
                      <span className="muted" style={{ display: 'block' }}>
                        Store {t.storeNumber}
                      </span>
                    ) : null}
                    <span className="muted" style={{ display: 'block' }} title={t.description}>
                      {t.description.slice(0, 64) || '—'}
                    </span>
                  </td>
                  <td>{t.cardLast4 ? `•••• ${t.cardLast4}` : '—'}</td>
                  <td>{[t.city, t.region].filter(Boolean).join(', ') || '—'}</td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    {t.amount != null
                      ? `${t.direction === 'credit' ? '+' : '−'}${
                          t.currencyCode === 'JPY'
                            ? new Intl.NumberFormat('ja-JP', {
                                style: 'currency',
                                currency: 'JPY',
                              }).format(Math.abs(t.amount))
                            : formatUsd(Math.abs(t.amount))
                        }`
                      : '—'}
                  </td>
                  <td>{t.balance != null ? formatUsd(t.balance) : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </section>
  );
}

function CreditReportSummary({
  analysis,
}: {
  analysis: NonNullable<WorkspaceDocument['creditAnalysis']>;
}) {
  return (
    <section className="panel" style={{ marginBottom: '1rem' }}>
      <h3 style={{ marginTop: 0 }}>Credit report overview</h3>
      <p style={{ fontSize: '1.35rem', marginBottom: '0.25rem' }}>
        <strong>
          Estimated range {Math.max(300, analysis.estimate.score - 30)}–
          {Math.min(850, analysis.estimate.score + 30)}
        </strong>
      </p>
      <p className="muted" style={{ marginTop: 0 }}>
        {analysis.bureau === 'unknown' ? 'Bureau needs review' : analysis.bureau} ·{' '}
        {analysis.metrics.totalAccounts} parsed account(s) · confidence{' '}
        {analysis.metrics.reportCompleteness >= 0.7 ? 'moderate' : 'low'}
      </p>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Factor</th>
              <th>Health</th>
              <th>What was parsed</th>
            </tr>
          </thead>
          <tbody>
            {analysis.estimate.factors.map((factor) => (
              <tr key={factor.id}>
                <td>{factor.id.replaceAll('_', ' ')}</td>
                <td>{Math.round(factor.score)}/100</td>
                <td className="muted">{factor.detail}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {analysis.potentialIssues.length ? (
        <div style={{ marginTop: '1rem' }}>
          <h4>Items requiring factual review</h4>
          {analysis.potentialIssues.map((issue) => (
            <details key={issue.id} className="docs-field">
              <summary>
                <strong>{ISSUE_LABELS[issue.type]}</strong>
              </summary>
              <p>{issue.explanation}</p>
              <ul>
                {[
                  'Do you recognize this account?',
                  'What exact information is incorrect?',
                  'What document supports the correction?',
                ].map((question) => (
                  <li key={question}>{question}</li>
                ))}
              </ul>
              <p className="muted">
                General information: {issue.citation}.{' '}
                <a
                  href="https://www.consumerfinance.gov/ask-cfpb/how-do-i-dispute-an-error-on-my-credit-report-en-314/"
                  target="_blank"
                  rel="noreferrer"
                >
                  CFPB dispute guidance
                </a>
              </p>
            </details>
          ))}
        </div>
      ) : (
        <p className="muted">
          No deterministic duplicate candidates were detected. This does not verify that every
          reported item is accurate.
        </p>
      )}
      <p className="muted" style={{ fontSize: '0.82rem' }}>
        {analysis.disclaimer}
      </p>
    </section>
  );
}

function RecordsTab({ doc }: { doc: WorkspaceDocument }) {
  const txnRows = (doc.reviewTxns ?? []).filter((t) => t.reviewStatus === 'confirmed');
  const amountRows = doc.amounts.filter((a) => a.reviewStatus === 'confirmed');
  const useTxns = txnRows.length > 0;

  return (
    <div>
      <h3 style={{ marginTop: 0 }}>Normalized records</h3>
      {doc.accountInfo?.accountNumberMasked || doc.accountInfo?.accountTitle ? (
        <p className="muted" style={{ marginTop: 0 }}>
          Account:{' '}
          {doc.accountInfo.accountTitle ? `${doc.accountInfo.accountTitle} · ` : ''}
          {doc.accountInfo.accountNumberMasked ?? '—'}
          {doc.accountInfo.accountKey ? ` · ${doc.accountInfo.accountKey}` : ''}
        </p>
      ) : null}
      {!useTxns && !amountRows.length ? (
        <p className="muted">Confirm items in Review to build this table.</p>
      ) : useTxns ? (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Posted</th>
                <th>Transacted</th>
                <th>Merchant / company</th>
                <th>Location</th>
                <th>Type</th>
                <th>Card / acct</th>
                <th>Amount</th>
                <th>Balance</th>
                <th>Keys</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {txnRows.map((t) => (
                <tr key={t.id}>
                  <td>
                    <div>{t.postedMilitary}</div>
                    <div className="muted" style={{ fontSize: '0.7rem' }}>
                      {t.postedDateIso ?? '—'}
                    </div>
                  </td>
                  <td>
                    <div>{t.transactionMilitary}</div>
                    <div className="muted" style={{ fontSize: '0.7rem' }}>
                      {t.transactionDateIso ?? '—'}
                    </div>
                  </td>
                  <td>
                    <strong>{t.merchant || t.description || '—'}</strong>
                    {t.company && t.company !== t.merchant ? (
                      <div className="muted">{t.company}</div>
                    ) : null}
                  </td>
                  <td>{t.location || '—'}</td>
                  <td>{t.itemType}</td>
                  <td>
                    {t.cardLast4 ? `····${t.cardLast4}` : '—'}
                    {t.accountLast4 ? (
                      <div className="muted">acct ····{t.accountLast4}</div>
                    ) : null}
                  </td>
                  <td>{formatUsd(Math.abs(t.amount))}</td>
                  <td>{t.runningBalance != null ? formatUsd(t.runningBalance) : '—'}</td>
                  <td className="muted" style={{ fontSize: '0.75rem' }}>
                    {t.documentKey}
                    {t.accountKey ? ` · ${t.accountKey}` : ''}
                  </td>
                  <td>{t.posted ? 'Added to ledger' : 'Confirmed'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Description</th>
                <th>Merchant</th>
                <th>Location</th>
                <th>Type</th>
                <th>Amount</th>
                <th>Frequency</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {amountRows.map((a) => (
                <tr key={a.id}>
                  <td>{a.label}</td>
                  <td>{a.descriptor?.merchantName ?? '—'}</td>
                  <td>
                    {[a.descriptor?.city, a.descriptor?.state].filter(Boolean).join(', ') || '—'}
                  </td>
                  <td style={{ textTransform: 'capitalize' }}>{a.suggestedFlow ?? '—'}</td>
                  <td>{formatUsd(Math.abs(a.amount))}</td>
                  <td>{formatFrequency(a.frequency)}</td>
                  <td>{a.posted ? 'Added to ledger' : 'Confirmed'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {doc.rates.map((r) => (
        <p key={r.id} className="muted">
          Interest rate {formatRatePct(r.rate)} · preferred match
        </p>
      ))}
    </div>
  );
}

function PreviewTab({ doc }: { doc: WorkspaceDocument }) {
  return (
    <div>
      <h3 style={{ marginTop: 0 }}>Document preview</h3>
      <p className="muted">
        Full PDF canvas preview with bounding-box sync lands next. For now, use Processing → raw
        text to verify extractions for {prettyName(doc.name)}.
      </p>
      <pre
        style={{
          whiteSpace: 'pre-wrap',
          fontSize: '0.8rem',
          maxHeight: '20rem',
          overflow: 'auto',
          border: '1px solid var(--fog)',
          padding: '0.75rem',
        }}
      >
        {doc.text.slice(0, 1200) || 'No preview text yet.'}
        {doc.text.length > 1200 ? '…' : ''}
      </pre>
    </div>
  );
}

function ProcessingTab({ doc }: { doc: WorkspaceDocument }) {
  const steps = [
    doc.status === 'failed' ? `Failed: ${doc.error ?? 'unknown error'}` : 'Upload completed',
    doc.pipeline.length
      ? `Pipeline: ${doc.pipeline.join(' → ')}`
      : 'Native text extraction attempted',
    doc.classifiedAs ? `Classified as ${doc.classifiedAs}` : null,
    doc.company || doc.meta?.company
      ? `Company ${doc.company ?? doc.meta?.company}`
      : doc.meta?.institution
        ? `Institution ${doc.meta.institution}`
        : null,
    doc.locationLabel || doc.meta?.location?.addressRaw || doc.meta?.location?.city
      ? `Location ${
          doc.locationLabel ??
          [
            doc.meta?.location?.addressRaw,
            [doc.meta?.location?.city, doc.meta?.location?.state, doc.meta?.location?.postal]
              .filter(Boolean)
              .join(', '),
          ]
            .filter(Boolean)
            .join(' · ')
        }`
      : null,
    doc.meta?.merchants?.length
      ? `${doc.meta.merchants.length} merchant(s) from descriptors`
      : null,
    doc.meta?.parsersUsed?.length ? `Parsers: ${doc.meta.parsersUsed.join(', ')}` : null,
    `${doc.amounts.length} monetary values detected`,
    `${doc.rates.length} interest rate field${doc.rates.length === 1 ? '' : 's'} detected`,
    doc.descriptors?.length
      ? `${doc.descriptors.length} transaction descriptors parsed (${doc.descriptors.filter((d) => d.needsReview).length} need review)`
      : null,
    `${needsReviewCount(doc)} fields sent for review`,
    doc.meta?.retained ? 'Owner metadata retained for re-parse / audit' : null,
    doc.ocrNote ?? null,
  ].filter(Boolean) as string[];

  return (
    <div>
      <h3 style={{ marginTop: 0 }}>Processing</h3>
      <ol style={{ paddingLeft: '1.2rem' }}>
        {steps.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ol>
      <details style={{ marginTop: '1rem' }} open={Boolean(doc.prettyJson)}>
        <summary>View pretty JSON (aggregate + metadata)</summary>
        <pre
          style={{
            whiteSpace: 'pre-wrap',
            fontSize: '0.78rem',
            maxHeight: '22rem',
            overflow: 'auto',
          }}
        >
          {doc.prettyJson ||
            JSON.stringify(
              {
                meta: doc.meta ?? null,
                aggregate: doc.parseResult?.aggregate ?? null,
                descriptors: doc.descriptors?.length ?? 0,
              },
              null,
              2,
            )}
        </pre>
      </details>
      <details style={{ marginTop: '1rem' }}>
        <summary>View raw extracted text</summary>
        <pre
          style={{
            whiteSpace: 'pre-wrap',
            fontSize: '0.78rem',
            maxHeight: '18rem',
            overflow: 'auto',
          }}
        >
          {doc.text || '—'}
        </pre>
      </details>
      <details>
        <summary>View parser output</summary>
        <pre style={{ fontSize: '0.78rem', whiteSpace: 'pre-wrap' }}>
          {JSON.stringify(
            {
              documentType: doc.meta?.documentType ?? doc.classifiedAs,
              parsersUsed: doc.meta?.parsersUsed,
              fieldCount: doc.parseResult?.fields.length ?? doc.amounts.length,
              recordCount: doc.parseResult?.records.length ?? 0,
              rates: doc.rates.map((r) => ({
                rate: r.rate,
                matches: r.candidates.length,
              })),
              tables: doc.tables.length,
              descriptorReview: doc.descriptors?.filter((d) => d.needsReview).length ?? 0,
            },
            null,
            2,
          )}
        </pre>
      </details>
      <details>
        <summary>View processing errors</summary>
        <p className="muted">{doc.error ?? 'No errors recorded.'}</p>
      </details>
    </div>
  );
}

function UploadDialog({
  mode,
  onMode,
  onClose,
  onFiles,
  fileInputRef,
}: {
  mode: Mode;
  onMode: (m: Mode) => void;
  onClose: () => void;
  onFiles: (files: FileList | File[] | null) => void;
  fileInputRef: React.RefObject<HTMLInputElement>;
}) {
  const [drag, setDrag] = useState(false);

  return (
    <div className="docs-upload-modal" role="presentation" onClick={onClose}>
      <div
        className="docs-upload-card"
        role="dialog"
        aria-modal="true"
        aria-label="Upload financial documents"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 style={{ marginTop: 0 }}>Upload financial documents</h2>
        <div
          className="docs-dropzone"
          data-active={drag ? 'true' : 'false'}
          onDragEnter={(e) => {
            e.preventDefault();
            setDrag(true);
          }}
          onDragOver={(e) => e.preventDefault()}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDrag(false);
            onFiles(e.dataTransfer.files);
          }}
          onClick={() => fileInputRef.current?.click()}
        >
          <p style={{ margin: '0 0 0.5rem' }}>Drop PDF files here</p>
          <button type="button" className="btn btn-ghost">
            Browse files
          </button>
          <p className="muted" style={{ marginBottom: 0 }}>
            Multiple files supported · PDF · 25 MB each
          </p>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf,.pdf"
            multiple
            hidden
            onChange={(e) => {
              onFiles(e.target.files);
              e.target.value = '';
            }}
          />
        </div>

        <fieldset style={{ border: 0, padding: 0, margin: '0 0 1rem' }}>
          <legend className="muted">Processing method</legend>
          {(
            [
              ['auto', 'Automatic'],
              ['local', 'Native text only'],
              ['ocr', 'OCR scanned pages'],
            ] as const
          ).map(([value, label]) => (
            <label key={value} style={{ display: 'block', marginTop: '0.35rem' }}>
              <input
                type="radio"
                name="mode"
                checked={mode === value}
                onChange={() => onMode(value)}
              />{' '}
              {label}
            </label>
          ))}
        </fieldset>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => fileInputRef.current?.click()}
          >
            Upload
          </button>
        </div>
      </div>
    </div>
  );
}
