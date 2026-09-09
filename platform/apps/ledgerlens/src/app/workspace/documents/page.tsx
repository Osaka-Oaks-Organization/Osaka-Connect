'use client';

import { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  CadenceChips,
  CadenceSelect,
  WorkspaceShell,
  useLedgerStore,
} from '@/components/ledger-ui';
import {
  formatUsd,
  localIsoDate,
  monthlyEquivalentUsd,
  suggestCadence,
  type AmountHit,
  type MoneyFlow,
  type PayCadence,
} from '@/domain/finance';
import { aggregateAmounts, parseAmountsFromText } from '@/domain/pdf-amounts';
import { dateSearchText, uniqueIsoDates } from '@/domain/ocr-dates';
import {
  composeOcrLineLabel,
  parseDocumentIdentity,
  type DocumentIdentity,
} from '@/domain/document-identity';
import {
  formatDecimalsAsUsd,
  labelAmountPhrase,
  splitUsdPhrases,
  suggestLedgerLabel,
} from '@/lib/money-format';
import { composeLineMarks } from '@/domain/labels';
import { rememberVendor } from '@/lib/label-cache';
import { matchVendor } from '@/domain/pf/vendors';
import { TagEditor } from '@/components/tag-chips';
import { VendorPicker } from '@/components/vendor-picker';
import { VendorMark } from '@/components/vendor-mark';

type Mode = 'all' | 'auto' | 'local' | 'extract' | 'both' | 'engine';
type Step = 'upload' | 'review' | 'done';
type FilterKey = 'all' | 'suggested' | MoneyFlow | 'needs';
type SortKey = 'date' | 'name' | 'amount';
type ReviewView = 'table' | 'source';

type AggregatePayload = {
  count: number;
  total: number;
  byFlow: Record<MoneyFlow, number>;
  uniqueAmounts: number[];
  uniqueDates?: string[];
};

const EMPTY_IDENTITY: DocumentIdentity = {
  title: null,
  vendor: null,
  billingName: null,
  date: null,
  confidence: 0,
};

const FLOW_LABEL: Record<MoneyFlow, string> = {
  income: 'Income',
  expense: 'Expense',
  debt: 'Debt',
};

function hitKey(hit: AmountHit, index: number): string {
  return `${index}:${hit.amount}:${hit.context.slice(0, 40)}`;
}

function hitNote(context: string, amount: number): string {
  const phrase = labelAmountPhrase(context, amount);
  const cleaned = formatDecimalsAsUsd(context.replace(/\s+/g, ' ').trim())
    .split(phrase)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return '';
  return cleaned.length > 88 ? `${cleaned.slice(0, 88).trim()}…` : cleaned;
}

function documentReadout(
  identity: DocumentIdentity,
  filename: string | null,
  count: number,
): string {
  const name = identity.title || filename || 'This document';
  const vendor = identity.vendor ? ` from ${identity.vendor}` : '';
  const billed = identity.billingName ? `, billed to ${identity.billingName}` : '';
  const when = identity.date ? `, dated ${identity.date}` : '';
  const n = `${count} amount${count === 1 ? '' : 's'}`;
  return `${name}${vendor}${billed}${when}. Found ${n} — search, filter, then add what belongs on the ledger.`;
}

function formatPipeline(steps: string[]): string {
  return steps
    .map((step) => {
      if (step === 'local:unpdf') return 'local text';
      if (step === 'adobe:ocr') return 'Adobe OCR';
      if (step === 'adobe:extract') return 'Adobe tables';
      if (step === 'engine:extract') return 'statement engine';
      if (step === 'engine:skipped-offline') return 'engine offline';
      if (step === 'adobe:skipped-no-credentials') return 'Adobe not configured';
      if (step.startsWith('adobe:ocr-failed')) return 'Adobe OCR failed';
      if (step.startsWith('adobe:extract-failed')) return 'Adobe tables failed';
      if (step.startsWith('engine:failed')) return 'engine failed';
      if (step.startsWith('local:failed')) return 'local text failed';
      return step;
    })
    .join(' · ');
}

function UsdPhraseText({ text }: { text: string }) {
  return (
    <span className="doc-usd-text">
      {splitUsdPhrases(text).map((part, i) =>
        part.bold ? <strong key={i}>{part.text}</strong> : <span key={i}>{part.text}</span>,
      )}
    </span>
  );
}

export default function DocumentsPage() {
  const { addLine, log } = useLedgerStore();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [text, setText] = useState('');
  const [amounts, setAmounts] = useState<AmountHit[]>([]);
  const [aggregate, setAggregate] = useState<AggregatePayload | null>(null);
  const [mode, setMode] = useState<Mode>('all');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filename, setFilename] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [filter, setFilter] = useState<FilterKey>('all');
  const [added, setAdded] = useState<string[]>([]);
  const [overrides, setOverrides] = useState<Record<string, MoneyFlow>>({});
  const [addedCount, setAddedCount] = useState(0);
  const [query, setQuery] = useState('');
  const [pasteDraft, setPasteDraft] = useState('');
  const [labels, setLabels] = useState<Record<string, string>>({});
  const [cadences, setCadences] = useState<Record<string, PayCadence>>({});
  const [defaultCadence, setDefaultCadence] = useState<PayCadence>('monthly');
  const [identity, setIdentity] = useState<DocumentIdentity>(EMPTY_IDENTITY);
  const [pipeline, setPipeline] = useState<string[]>([]);
  const [dates, setDates] = useState<Record<string, string>>({});
  const [dateFilter, setDateFilter] = useState<string | 'all'>('all');
  const [sortKey, setSortKey] = useState<SortKey>('date');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [reviewView, setReviewView] = useState<ReviewView>('table');
  const [documentTags, setDocumentTags] = useState<string[]>([]);

  const liveAggregate = useMemo(() => {
    if (amounts.length) return aggregateAmounts(amounts);
    return aggregateAmounts(parseAmountsFromText(text));
  }, [amounts, text]);

  const display = aggregate ?? {
    count: liveAggregate.count,
    total: liveAggregate.total,
    byFlow: liveAggregate.byFlow,
    uniqueAmounts: liveAggregate.uniqueAmounts,
  };

  const step: Step =
    busy || (!amounts.length && !text) ? 'upload' : addedCount > 0 ? 'done' : 'review';

  const visibleHits = useMemo(() => {
    return amounts
      .map((hit, index) => ({ hit, index, key: hitKey(hit, index) }))
      .filter(({ hit, key }) => {
        if (filter === 'all') return true;
        const flow = overrides[key] ?? hit.suggestedFlow;
        if (filter === 'suggested') return Boolean(hit.suggestedFlow);
        if (filter === 'needs') return !flow;
        return flow === filter;
      })
      .filter(({ hit, key }) => {
        if (dateFilter === 'all') return true;
        return (dates[key] ?? hit.date) === dateFilter;
      })
      .filter(({ hit, key }) => {
        const q = query.trim().toLowerCase();
        if (!q) return true;
        const dateIso = dates[key] ?? hit.date ?? '';
        const label = (
          labels[key] ??
          composeOcrLineLabel(suggestLedgerLabel(hit.context, hit.amount), identity.vendor)
        ).toLowerCase();
        const phrase = labelAmountPhrase(hit.context, hit.amount).toLowerCase();
        const flow = (overrides[key] ?? hit.suggestedFlow ?? 'expense') as MoneyFlow;
        return (
          label.includes(q) ||
          phrase.includes(q) ||
          String(hit.amount).includes(q) ||
          formatUsd(hit.amount).toLowerCase().includes(q) ||
          FLOW_LABEL[flow].toLowerCase().includes(q) ||
          (identity.vendor ?? '').toLowerCase().includes(q) ||
          (identity.billingName ?? '').toLowerCase().includes(q) ||
          (identity.title ?? '').toLowerCase().includes(q) ||
          documentTags.some((tag) => tag.includes(q.replace(/^#/, ''))) ||
          dateSearchText(dateIso).toLowerCase().includes(q)
        );
      });
  }, [amounts, filter, overrides, query, identity, dates, dateFilter, labels, documentTags]);

  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
      return;
    }
    setSortKey(key);
    setSortDir(key === 'name' ? 'asc' : 'desc');
  }

  const sortedHits = useMemo(() => {
    const dir = sortDir === 'asc' ? 1 : -1;
    return [...visibleHits].sort((a, b) => {
      if (sortKey === 'amount') return (Math.abs(a.hit.amount) - Math.abs(b.hit.amount)) * dir;
      if (sortKey === 'name') {
        const left = labels[a.key] ?? a.hit.context;
        const right = labels[b.key] ?? b.hit.context;
        return left.localeCompare(right) * dir;
      }
      const left = dates[a.key] ?? a.hit.date ?? identity.date ?? '';
      const right = dates[b.key] ?? b.hit.date ?? identity.date ?? '';
      return left.localeCompare(right) * dir;
    });
  }, [visibleHits, sortKey, sortDir, labels, dates, identity.date]);

  const pendingVisible = visibleHits.filter(({ key }) => !added.includes(key));
  const foundDates = uniqueIsoDates([
    identity.date,
    ...amounts.map((hit) => hit.date),
    ...Object.values(dates),
  ]);

  async function onUpload(file: File) {
    setBusy(true);
    setError(null);
    setFilename(file.name);
    setAdded([]);
    setOverrides({});
    setAddedCount(0);
    setFilter('all');
    setQuery('');
    setLabels({});
    setCadences({});
    setIdentity(EMPTY_IDENTITY);
    setPipeline([]);
    setDates({});
    setDateFilter('all');
    setReviewView('table');
    setDocumentTags([]);
    const body = new FormData();
    body.set('file', file);
    body.set('mode', mode);
    try {
      const apiBase = (process.env.NEXT_PUBLIC_PDF_API_URL ?? '').replace(/\/$/, '');
      const res = await fetch(`${apiBase}/api/pdf/extract`, { method: 'POST', body });
      if (res.status === 404) {
        setError('PDF reading is not available on this build.');
        log('ocr_error', 'api missing');
        return;
      }
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        text?: string;
        amounts?: AmountHit[];
        aggregate?: AggregatePayload;
        identity?: DocumentIdentity;
        pipeline?: string[];
      };
      if (!res.ok || !data.ok) {
        setError(data.error ?? 'Could not read this PDF.');
        log('ocr_error', data.error ?? 'extract failed');
        return;
      }
      const extracted = formatDecimalsAsUsd(data.text ?? '');
      const hits = data.amounts ?? parseAmountsFromText(extracted);
      setText(extracted);
      setAmounts(hits);
      setAggregate(data.aggregate ?? null);
      const nextIdentity =
        data.identity ??
        parseDocumentIdentity({ text: extracted, filename: file.name });
      setIdentity(nextIdentity);
      if (nextIdentity.vendor) rememberVendor(nextIdentity.vendor);
      setPipeline(Array.isArray(data.pipeline) ? data.pipeline : []);
      setFilter(hits.some((h) => h.suggestedFlow) ? 'suggested' : 'all');
      log('ocr', `Parsed ${file.name} (${hits.length} amounts)`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Upload failed');
    } finally {
      setBusy(false);
    }
  }

  function acceptFile(file: File | undefined) {
    if (!file) return;
    if (file.type && file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setError('Please upload a PDF.');
      return;
    }
    void onUpload(file);
  }

  function flowFor(key: string, hit: AmountHit): MoneyFlow {
    return overrides[key] ?? hit.suggestedFlow ?? 'expense';
  }

  function labelFor(key: string, hit: AmountHit): string {
    return (
      labels[key] ??
      composeOcrLineLabel(suggestLedgerLabel(hit.context, hit.amount), identity.vendor)
    );
  }

  function cadenceFor(key: string, hit: AmountHit, flow: MoneyFlow): PayCadence {
    return cadences[key] ?? suggestCadence(hit.context, flow);
  }

  function applyCadenceToPending(next: PayCadence) {
    setDefaultCadence(next);
    setCadences((prev) => {
      const copy = { ...prev };
      for (const { key } of pendingVisible) {
        copy[key] = next;
      }
      return copy;
    });
  }

  function dateFor(key: string, hit: AmountHit): string {
    return dates[key] ?? hit.date ?? identity.date ?? localIsoDate();
  }

  function vendorFor(key: string, hit: AmountHit): string {
    return matchVendor(labelFor(key, hit))?.name ?? identity.vendor?.trim() ?? '';
  }

  function addOne(key: string, hit: AmountHit, flow: MoneyFlow) {
    if (added.includes(key)) return;
    const marks = composeLineMarks({
      label: labelFor(key, hit),
      vendor: vendorFor(key, hit),
      extraTags: documentTags,
    });
    if (marks.vendor) rememberVendor(marks.vendor);
    addLine({
      flow,
      label: marks.label,
      amount: Math.abs(hit.amount),
      category: marks.vendor ?? hit.suggestedFlow ?? 'ocr',
      date: dateFor(key, hit),
      cadence: cadenceFor(key, hit, flow),
      source: 'ocr',
      tags: marks.tags,
      vendor: marks.vendor,
    });
    setAdded((prev) => [...prev, key]);
    setAddedCount((n) => n + 1);
  }

  function addPending() {
    for (const row of pendingVisible) {
      addOne(row.key, row.hit, flowFor(row.key, row.hit));
    }
  }

  function resetDocument() {
    setText('');
    setAmounts([]);
    setAggregate(null);
    setFilename(null);
    setError(null);
    setAdded([]);
    setOverrides({});
    setAddedCount(0);
    setFilter('all');
    setQuery('');
    setPasteDraft('');
    setLabels({});
    setCadences({});
    setIdentity(EMPTY_IDENTITY);
    setPipeline([]);
    setDates({});
    setDateFilter('all');
    setReviewView('table');
    setDocumentTags([]);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  function applyPastedText() {
    const next = formatDecimalsAsUsd(pasteDraft.trim());
    if (!next) {
      setError('Paste some statement text first.');
      return;
    }
    const hits = parseAmountsFromText(next);
    setText(next);
    setAmounts(hits);
    setAggregate(null);
    setFilename('Pasted text');
    setAdded([]);
    setOverrides({});
    setAddedCount(0);
    setError(null);
    setFilter(hits.some((h) => h.suggestedFlow) ? 'suggested' : 'all');
    setLabels({});
    setCadences({});
    setDates({});
    setDateFilter('all');
    setReviewView('table');
    setDocumentTags([]);
    const nextIdentity = parseDocumentIdentity({ text: next, filename: 'Pasted text' });
    setIdentity(nextIdentity);
    if (nextIdentity.vendor) rememberVendor(nextIdentity.vendor);
    log('ocr', `Parsed pasted text (${hits.length} amounts)`);
  }

  return (
    <WorkspaceShell title="Documents">
      <div className={`doc-flow${amounts.length || text ? ' is-reviewing' : ''}`}>
        <div className="doc-flow-header">
          <p className="muted" style={{ margin: 0 }}>
            Upload a PDF. After it parses, you get a table you can search and a
            source view of the extract.
          </p>
          <a className="doc-flow-quiet-link" href="/workspace/documents/manage">
            Document library
          </a>
        </div>

        <ol className="doc-steps" aria-label="Document flow">
          <li className={`doc-step${step === 'upload' ? ' is-current' : ' is-done'}`}>
            <span className="doc-step-num">1</span>
            Upload
          </li>
          <li
            className={`doc-step${step === 'review' ? ' is-current' : step === 'done' ? ' is-done' : ''}`}
          >
            <span className="doc-step-num">2</span>
            Query the table
          </li>
          <li className={`doc-step${step === 'done' ? ' is-current' : ''}`}>
            <span className="doc-step-num">3</span>
            Add to ledger
          </li>
        </ol>

        <section
          className={`doc-drop${dragOver ? ' is-over' : ''}${busy ? ' is-busy' : ''}`}
          onClick={(e) => {
            if (busy) return;
            if ((e.target as HTMLElement).closest('button, select, label, a, textarea, input, details, summary')) {
              return;
            }
            fileInputRef.current?.click();
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            acceptFile(e.dataTransfer.files[0]);
          }}
        >
          <input
            ref={fileInputRef}
            id="pdf-file"
            type="file"
            accept="application/pdf,.pdf"
            disabled={busy}
            className="doc-file-input"
            onChange={(e) => {
              acceptFile(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
          {busy ? (
            <p className="doc-drop-title">Reading your PDF…</p>
          ) : (
            <>
              <p className="doc-drop-title">Drop a PDF here, or choose a file</p>
              <p className="muted">
                Default is all readers: local text, Adobe OCR, Adobe tables, and
                the statement engine.
              </p>
              <label htmlFor="pdf-file" className="btn btn-primary" style={{ marginTop: '0.75rem' }}>
                Choose PDF
              </label>
            </>
          )}
          {filename && !busy ? <p className="doc-file-name">{filename}</p> : null}
          {pipeline.length > 0 && !busy ? (
            <p className="muted doc-pipeline">Ran {formatPipeline(pipeline)}</p>
          ) : null}
          {error ? <p className="doc-error">{error}</p> : null}
          <details className="doc-advanced" open>
            <summary>How to read the PDF</summary>
            <label className="muted" htmlFor="pdf-mode">
              Leave this on All readers unless you are debugging one step
            </label>
            <select
              id="pdf-mode"
              value={mode}
              disabled={busy}
              onChange={(e) => setMode(e.target.value as Mode)}
            >
              <option value="all">All readers — local + OCR + Adobe + engine</option>
              <option value="auto">Auto (only what looks needed)</option>
              <option value="local">Text layer only</option>
              <option value="extract">Adobe tables only</option>
              <option value="both">Adobe OCR + tables</option>
              <option value="engine">Statement engine only</option>
            </select>
          </details>
          <details className="doc-advanced">
            <summary>Paste text instead</summary>
            <label className="muted" htmlFor="paste-text">
              Pay stub or statement text
            </label>
            <textarea
              id="paste-text"
              value={pasteDraft}
              onChange={(e) => setPasteDraft(e.target.value)}
              placeholder={'REGULAR PAY $2,943.20\nFEDERAL TAX $143.30'}
            />
            <button
              type="button"
              className="btn btn-primary"
              style={{ marginTop: '0.65rem' }}
              onClick={applyPastedText}
            >
              Find amounts
            </button>
          </details>
        </section>

        {amounts.length > 0 || text ? (
          <section className="doc-review">
            {addedCount > 0 ? (
              <div className="doc-banner">
                Added {addedCount} {addedCount === 1 ? 'line' : 'lines'} to your ledger.{' '}
                <Link href="/workspace">Open ledger</Link>
              </div>
            ) : null}

            <div className="doc-readout" role="status">
              <p className="doc-readout-title">
                {documentReadout(identity, filename, amounts.length)}
              </p>
              {pipeline.length > 0 ? (
                <p className="muted">Read with {formatPipeline(pipeline)}</p>
              ) : null}
            </div>

            <div className="doc-identity">
              <h3>From the header</h3>
              <p className="muted">
                {identity.confidence < 0.45
                  ? 'OCR did not find a clear letterhead. Type the title, vendor, and billed-to — then each amount uses the vendor in its name.'
                  : 'Title, vendor, and billed-to come from the letterhead — not the words next to a dollar amount. Edit if OCR missed.'}
              </p>
              <div className="doc-identity-grid">
                <label>
                  Title
                  <input
                    value={identity.title ?? ''}
                    placeholder="Statement or invoice name"
                    onChange={(e) =>
                      setIdentity((prev) => ({ ...prev, title: e.target.value || null }))
                    }
                  />
                </label>
                <label>
                  Vendor
                  <VendorPicker
                    value={identity.vendor ?? ''}
                    onChange={(name) =>
                      setIdentity((prev) => ({ ...prev, vendor: name || null }))
                    }
                    placeholder="Who issued this"
                  />
                </label>
                <label>
                  Billed to
                  <input
                    value={identity.billingName ?? ''}
                    placeholder="Account or employee name"
                    onChange={(e) =>
                      setIdentity((prev) => ({
                        ...prev,
                        billingName: e.target.value || null,
                      }))
                    }
                  />
                </label>
                <label>
                  Statement date
                  <input
                    type="date"
                    value={identity.date ?? ''}
                    onChange={(e) =>
                      setIdentity((prev) => ({ ...prev, date: e.target.value || null }))
                    }
                  />
                </label>
              </div>
              <div className="doc-identity-tags">
                <p className="muted">Hashtags for every amount added from this file</p>
                <TagEditor value={documentTags} onChange={setDocumentTags} />
              </div>
            </div>

            <div className="doc-summary">
              <button
                type="button"
                className={`doc-stat${filter === 'income' ? ' is-on' : ''}`}
                onClick={() => setFilter(filter === 'income' ? 'all' : 'income')}
              >
                <span>Income</span>
                <strong>{formatUsd(display.byFlow.income)}</strong>
              </button>
              <button
                type="button"
                className={`doc-stat${filter === 'expense' ? ' is-on' : ''}`}
                onClick={() => setFilter(filter === 'expense' ? 'all' : 'expense')}
              >
                <span>Expense</span>
                <strong>{formatUsd(display.byFlow.expense)}</strong>
              </button>
              <button
                type="button"
                className={`doc-stat${filter === 'debt' ? ' is-on' : ''}`}
                onClick={() => setFilter(filter === 'debt' ? 'all' : 'debt')}
              >
                <span>Debt</span>
                <strong>{formatUsd(display.byFlow.debt)}</strong>
              </button>
              <button
                type="button"
                className={`doc-stat${filter === 'needs' ? ' is-on' : ''}`}
                onClick={() => setFilter(filter === 'needs' ? 'all' : 'needs')}
              >
                <span>Needs a look</span>
                <strong>{amounts.filter((h) => !h.suggestedFlow).length}</strong>
              </button>
            </div>

            <div className="doc-review-toolbar">
              <div className="doc-review-filters">
                <div className="doc-view-toggle" role="tablist" aria-label="Document view">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={reviewView === 'table'}
                    className={`doc-chip${reviewView === 'table' ? ' is-on' : ''}`}
                    onClick={() => setReviewView('table')}
                  >
                    Table
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={reviewView === 'source'}
                    className={`doc-chip${reviewView === 'source' ? ' is-on' : ''}`}
                    onClick={() => setReviewView('source')}
                  >
                    Extracted text
                  </button>
                </div>
                <p className="muted" style={{ margin: 0 }}>
                  Showing {visibleHits.length} of {amounts.length} amounts
                </p>
                <button
                  type="button"
                  className={`doc-chip${filter === 'suggested' ? ' is-on' : ''}`}
                  onClick={() => setFilter(filter === 'suggested' ? 'all' : 'suggested')}
                >
                  Suggested ({amounts.filter((h) => h.suggestedFlow).length})
                </button>
                <button
                  type="button"
                  className={`doc-chip${filter === 'all' ? ' is-on' : ''}`}
                  onClick={() => setFilter('all')}
                >
                  All
                </button>
                <label className="doc-search">
                  <span className="visually-hidden">Search name, vendor, amount, or date</span>
                  <input
                    type="search"
                    value={query}
                    placeholder="Search name, vendor, amount, or date"
                    onChange={(e) => setQuery(e.target.value)}
                  />
                </label>
                {foundDates.length > 0 ? (
                  <div className="doc-date-chips" role="group" aria-label="Dates found">
                    <button
                      type="button"
                      className={`doc-chip${dateFilter === 'all' ? ' is-on' : ''}`}
                      onClick={() => setDateFilter('all')}
                    >
                      All dates
                    </button>
                    {foundDates.map((iso) => (
                      <button
                        key={iso}
                        type="button"
                        className={`doc-chip${dateFilter === iso ? ' is-on' : ''}`}
                        onClick={() => setDateFilter(dateFilter === iso ? 'all' : iso)}
                      >
                        {iso}
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
              <div className="doc-review-actions">
                <div className="doc-cadence-default">
                  <span>Apply to listed amounts</span>
                  <CadenceChips
                    value={defaultCadence}
                    onChange={applyCadenceToPending}
                  />
                </div>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={pendingVisible.length === 0}
                  onClick={addPending}
                >
                  Add {pendingVisible.length} to ledger
                </button>
                <button type="button" className="btn btn-ghost" onClick={resetDocument}>
                  Start over
                </button>
              </div>
            </div>

            {reviewView === 'table' ? (
              <div className="doc-amounts">
                {visibleHits.length === 0 ? (
                  <p className="muted">Nothing matches this search or filter.</p>
                ) : (
                  <table>
                    <thead>
                      <tr>
                        <th aria-sort={sortKey === 'date' ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}>
                          <button type="button" className="doc-sort" onClick={() => toggleSort('date')}>
                            Date{sortKey === 'date' ? (sortDir === 'asc' ? ' ↑' : ' ↓') : ''}
                          </button>
                        </th>
                        <th aria-sort={sortKey === 'name' ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}>
                          <button type="button" className="doc-sort" onClick={() => toggleSort('name')}>
                            Name{sortKey === 'name' ? (sortDir === 'asc' ? ' ↑' : ' ↓') : ''}
                          </button>
                        </th>
                        <th aria-sort={sortKey === 'amount' ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}>
                          <button type="button" className="doc-sort" onClick={() => toggleSort('amount')}>
                            Amount{sortKey === 'amount' ? (sortDir === 'asc' ? ' ↑' : ' ↓') : ''}
                          </button>
                        </th>
                        <th>Type</th>
                        <th>How often</th>
                        <th>On the page</th>
                        <th>
                          <span className="visually-hidden">Add</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {sortedHits.map(({ hit, key }) => {
                        const flow = flowFor(key, hit);
                        const cadence = cadenceFor(key, hit, flow);
                        const isAdded = added.includes(key);
                        const note = hitNote(hit.context, hit.amount);
                        return (
                          <tr key={key} className={isAdded ? 'is-added' : undefined}>
                            <td>
                              <input
                                type="date"
                                aria-label="Date"
                                value={dateFor(key, hit)}
                                disabled={isAdded}
                                onChange={(e) =>
                                  setDates((prev) => ({ ...prev, [key]: e.target.value }))
                                }
                              />
                            </td>
                            <td>
                              <div className="doc-name-cell">
                                <VendorMark vendor={vendorFor(key, hit)} />
                                <label className="doc-hit-label">
                                  <span className="visually-hidden">Ledger name</span>
                                  <input
                                    value={labelFor(key, hit)}
                                    disabled={isAdded}
                                    placeholder="Name — add #hashtags"
                                    onChange={(e) =>
                                      setLabels((prev) => ({ ...prev, [key]: e.target.value }))
                                    }
                                  />
                                </label>
                              </div>
                            </td>
                            <td className="doc-amount-cell">
                              {formatUsd(hit.amount)}
                              {cadence !== 'once' ? (
                                <span className="amount-equiv">
                                  {formatUsd(monthlyEquivalentUsd(hit.amount, cadence))} / mo
                                </span>
                              ) : null}
                            </td>
                            <td>
                              <select
                                aria-label="Type"
                                value={flow}
                                disabled={isAdded}
                                onChange={(e) =>
                                  setOverrides((prev) => ({
                                    ...prev,
                                    [key]: e.target.value as MoneyFlow,
                                  }))
                                }
                              >
                                {(['income', 'expense', 'debt'] as MoneyFlow[]).map((f) => (
                                  <option key={f} value={f}>
                                    {FLOW_LABEL[f]}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td>
                              <CadenceSelect
                                value={cadence}
                                disabled={isAdded}
                                onChange={(next) =>
                                  setCadences((prev) => ({ ...prev, [key]: next }))
                                }
                              />
                            </td>
                            <td className="doc-why">
                              {note || labelAmountPhrase(hit.context, hit.amount)}
                            </td>
                            <td>
                              <button
                                type="button"
                                className="btn btn-primary"
                                disabled={isAdded}
                                onClick={() => addOne(key, hit, flow)}
                              >
                                {isAdded ? 'Added' : 'Add'}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            ) : (
              <div className="doc-source">
                <p className="muted">
                  Full extract. Dollar amounts are highlighted. Edit the text to
                  re-parse the table.
                </p>
                {text ? (
                  <p className="doc-usd-preview">
                    <UsdPhraseText text={text} />
                  </p>
                ) : (
                  <p className="muted">No extracted text yet.</p>
                )}
                <textarea
                  value={text}
                  onChange={(e) => {
                    setText(e.target.value);
                    setAmounts(parseAmountsFromText(e.target.value));
                    setAggregate(null);
                    setAdded([]);
                  }}
                  onBlur={() => {
                    const formatted = formatDecimalsAsUsd(text);
                    if (formatted === text) return;
                    setText(formatted);
                    setAmounts(parseAmountsFromText(formatted));
                  }}
                />
              </div>
            )}
          </section>
        ) : (
          <p className="muted doc-empty-hint">
            After you upload, amounts land in a table you can search by name,
            vendor, amount, or date. Switch to Extracted text to read the source.
          </p>
        )}
      </div>
    </WorkspaceShell>
  );
}
