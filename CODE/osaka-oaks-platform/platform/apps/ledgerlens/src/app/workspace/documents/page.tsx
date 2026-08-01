'use client';

import { useMemo, useState } from 'react';
import { useSession } from 'next-auth/react';
import {
  ActivityFeed,
  WorkspaceShell,
  useLedgerStore,
} from '@/components/ledger-ui';
import { TagFilterBar } from '@/components/hashtags';
import { PlaidLinkButton } from '@/components/plaid-link-button';
import { useDebtStore } from '@/components/debt-store';
import { draftDebtFromOcr } from '@/domain/debt';
import {
  AMOUNT_FREQUENCIES,
  formatFrequency,
  formatUsd,
  toMonthlyAmount,
  type AmountFrequency,
  type MoneyFlow,
} from '@/domain/finance';
import {
  aggregateAmounts,
  extractDebtCandidates,
  formatRatePct,
  labelForHit,
  parseAmountsFromText,
  parseRatesFromText,
  tagHitsWithDoc,
  type AmountHit,
  type RateHit,
} from '@/domain/pdf-amounts';

type Mode = 'auto' | 'local' | 'extract' | 'ocr' | 'both';
type IngestSource = 'pdf' | 'plaid';

type FileStatus = {
  name: string;
  status: 'queued' | 'running' | 'done' | 'error';
  error?: string;
  amountCount?: number;
  rateCount?: number;
};

type AggregatePayload = {
  count: number;
  total: number;
  byFlow: Record<MoneyFlow, number>;
  uniqueAmounts: number[];
};

type ReviewFilter = 'review' | 'all' | 'income' | 'expense' | 'debt' | 'dismissed';
const REVIEW_PAGE_SIZE = 12;

function ensureLabeled(hit: AmountHit): AmountHit {
  if (hit.label?.trim()) return hit;
  return {
    ...hit,
    label: labelForHit(hit.context, hit.amount, hit.sourceDoc),
  };
}

export default function DocumentsPage() {
  const { status: authStatus } = useSession();
  const { addLine, activity, clearActivity, log, lines, canPersist } =
    useLedgerStore();
  const { upsertDebt } = useDebtStore();
  const [text, setText] = useState('');
  const [amounts, setAmounts] = useState<AmountHit[]>([]);
  const [rates, setRates] = useState<RateHit[]>([]);
  const [aggregate, setAggregate] = useState<AggregatePayload | null>(null);
  const [pipeline, setPipeline] = useState<string[]>([]);
  const [tables, setTables] = useState<Array<{ sourceDoc: string; rows: string[][] }>>([]);
  const [mode, setMode] = useState<Mode>('auto');
  const [ingestSource, setIngestSource] = useState<IngestSource>('pdf');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fileStatuses, setFileStatuses] = useState<FileStatus[]>([]);
  const [defaultFrequency, setDefaultFrequency] =
    useState<AmountFrequency>('monthly');
  const [reviewFilter, setReviewFilter] = useState<ReviewFilter>('review');
  const [search, setSearch] = useState('');
  const [dismissed, setDismissed] = useState<Set<number>>(new Set());
  const [added, setAdded] = useState<Set<number>>(new Set());
  const [plaidLinkedMsg, setPlaidLinkedMsg] = useState<string | null>(null);
  const [reviewPage, setReviewPage] = useState(1);

  const liveAggregate = useMemo(() => {
    if (amounts.length) return aggregateAmounts(amounts);
    return aggregateAmounts(parseAmountsFromText(text));
  }, [amounts, text]);

  const reviewRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return amounts
      .map((hit, index) => ({ hit: ensureLabeled(hit), index }))
      .filter(({ hit, index }) => {
        const isDismissed = dismissed.has(index);
        if (reviewFilter === 'dismissed') return isDismissed;
        if (isDismissed) return false;
        if (reviewFilter === 'income') return hit.suggestedFlow === 'income';
        if (reviewFilter === 'expense') return hit.suggestedFlow === 'expense';
        if (reviewFilter === 'debt') return hit.suggestedFlow === 'debt';
        if (reviewFilter === 'review') {
          return !hit.noise || Boolean(hit.suggestedFlow);
        }
        return true;
      })
      .filter(({ hit }) => {
        if (!q) return true;
        return (
          hit.label.toLowerCase().includes(q) ||
          hit.context.toLowerCase().includes(q) ||
          formatUsd(hit.amount).includes(q) ||
          (hit.sourceDoc ?? '').toLowerCase().includes(q)
        );
      });
  }, [amounts, dismissed, reviewFilter, search]);

  const noiseCount = amounts.filter((h) => h.noise).length;
  const keptCount = amounts.length - dismissed.size;
  const reviewPageCount = Math.max(
    1,
    Math.ceil(reviewRows.length / REVIEW_PAGE_SIZE),
  );
  const safeReviewPage = Math.min(reviewPage, reviewPageCount);
  const visibleReviewRows = reviewRows.slice(
    (safeReviewPage - 1) * REVIEW_PAGE_SIZE,
    safeReviewPage * REVIEW_PAGE_SIZE,
  );

  async function extractOne(file: File): Promise<{
    text: string;
    amounts: AmountHit[];
    rates: RateHit[];
    aggregate?: AggregatePayload;
    pipeline: string[];
    tables: string[][];
    ocrNote?: string;
  }> {
    const body = new FormData();
    body.set('file', file);
    body.set('mode', mode);
    const apiBase = (process.env.NEXT_PUBLIC_PDF_API_URL ?? '').replace(/\/$/, '');
    const res = await fetch(`${apiBase}/api/pdf/extract`, {
      method: 'POST',
      body,
    });
    if (res.status === 404) {
      throw new Error(
        'PDF extract API is not on this Hosting build. Use Docker/Vercel for OCR, or set NEXT_PUBLIC_PDF_API_URL.',
      );
    }
    const data = (await res.json()) as {
      ok?: boolean;
      error?: string;
      text?: string;
      amounts?: AmountHit[];
      rates?: RateHit[];
      aggregate?: AggregatePayload;
      pipeline?: string[];
      ocrNote?: string;
      tables?: string[][];
    };
    if (!res.ok || !data.ok) {
      throw new Error(data.error ?? 'Extract failed');
    }
    return {
      text: data.text ?? '',
      amounts: (data.amounts ?? []).map(ensureLabeled),
      rates: data.rates ?? parseRatesFromText(data.text ?? ''),
      aggregate: data.aggregate,
      pipeline: data.pipeline ?? [],
      tables: data.tables ?? [],
      ocrNote: data.ocrNote,
    };
  }

  async function onUploadMany(fileList: FileList | null) {
    if (!fileList?.length) return;
    const files = Array.from(fileList).filter((f) =>
      f.name.toLowerCase().endsWith('.pdf'),
    );
    if (!files.length) {
      setError('PDF only');
      return;
    }

    setBusy(true);
    setError(null);
    setFileStatuses(files.map((f) => ({ name: f.name, status: 'queued' })));
    setDismissed(new Set());
    setAdded(new Set());
    setReviewFilter('review');
    setSearch('');
    setReviewPage(1);

    const mergedText: string[] = [];
    const mergedAmounts: AmountHit[] = [];
    const mergedRates: RateHit[] = [];
    const pipelines: string[] = [];
    const mergedTables: Array<{ sourceDoc: string; rows: string[][] }> = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      setFileStatuses((prev) =>
        prev.map((s, idx) =>
          idx === i ? { ...s, status: 'running' } : s,
        ),
      );
      try {
        const result = await extractOne(file);
        mergedText.push(`===== ${file.name} =====\n${result.text}`);
        mergedAmounts.push(...tagHitsWithDoc(result.amounts, file.name));
        mergedRates.push(...tagHitsWithDoc(result.rates, file.name));
        pipelines.push(`${file.name}:${result.pipeline.join('→')}`);
        if (result.tables.length) mergedTables.push({ sourceDoc: file.name, rows: result.tables });
        setFileStatuses((prev) =>
          prev.map((s, idx) =>
            idx === i
              ? {
                  ...s,
                  status: 'done',
                  amountCount: result.amounts.length,
                  rateCount: result.rates.length,
                }
              : s,
          ),
        );
        log(
          'ocr',
          `Parsed ${file.name} (${result.amounts.length} amounts, ${result.rates.length} rates)${result.ocrNote ? ` — ${result.ocrNote}` : ''}`,
        );
      } catch (e) {
        const message = e instanceof Error ? e.message : 'Upload failed';
        setFileStatuses((prev) =>
          prev.map((s, idx) =>
            idx === i ? { ...s, status: 'error', error: message } : s,
          ),
        );
        log('ocr_error', `${file.name}: ${message}`);
        setError(message);
      }
    }

    setText(mergedText.join('\n\n'));
    setAmounts(mergedAmounts.map(ensureLabeled));
    setRates(mergedRates);
    setAggregate(aggregateAmounts(mergedAmounts));
    setPipeline(pipelines);
    setTables(mergedTables);
    setBusy(false);
  }

  function setHitFrequency(index: number, frequency: AmountFrequency) {
    setAmounts((prev) =>
      prev.map((hit, i) => (i === index ? { ...hit, frequency } : hit)),
    );
    setAggregate(null);
  }

  function setHitLabel(index: number, label: string) {
    setAmounts((prev) =>
      prev.map((hit, i) => (i === index ? { ...hit, label } : hit)),
    );
  }

  function setHitFlow(index: number, flow: MoneyFlow | null) {
    setAmounts((prev) =>
      prev.map((hit, i) =>
        i === index
          ? {
              ...hit,
              suggestedFlow: flow,
              confidence: flow ? Math.max(hit.confidence, 0.7) : hit.confidence,
              noise: false,
            }
          : hit,
      ),
    );
    setAggregate(null);
  }

  function dismissHit(index: number) {
    setDismissed((prev) => new Set(prev).add(index));
  }

  function restoreHit(index: number) {
    setDismissed((prev) => {
      const next = new Set(prev);
      next.delete(index);
      return next;
    });
  }

  function dismissNoise() {
    const next = new Set(dismissed);
    amounts.forEach((hit, i) => {
      if (hit.noise && !hit.suggestedFlow) next.add(i);
    });
    setDismissed(next);
  }

  function applyDefaultFrequencyToAll() {
    setAmounts((prev) =>
      prev.map((hit) => ({ ...hit, frequency: defaultFrequency })),
    );
    setAggregate(null);
  }

  function addAmount(hit: AmountHit, flow: MoneyFlow, index?: number) {
    const frequency = hit.frequency ?? defaultFrequency;
    const monthly = toMonthlyAmount(hit.amount, frequency);
    const label =
      hit.label?.trim() ||
      labelForHit(hit.context, hit.amount, hit.sourceDoc) ||
      'OCR amount';
    addLine({
      flow,
      frequency,
      label: label.slice(0, 80),
      amount: Math.abs(hit.amount),
      category: hit.suggestedFlow ?? 'ocr',
      date: new Date().toISOString().slice(0, 10),
      source: 'ocr',
      sourceDoc: hit.sourceDoc,
      tags: ['document', 'ocr', hit.suggestedFlow ?? flow, 'workspace', 'transactions', 'dashboard', 'forecast'],
    });
    if (index != null) {
      setAdded((prev) => new Set(prev).add(index));
      dismissHit(index);
    }
    log(
      'ocr',
      `Routed ${label}: ${formatUsd(Math.abs(hit.amount))} ${formatFrequency(frequency)} → ${formatUsd(monthly)}/mo as ${flow}` +
        (hit.sourceDoc ? ` #${hit.sourceDoc.replace(/\s+/g, '-')}` : ''),
    );
  }

  function addSuggested() {
    amounts.forEach((hit, index) => {
      if (dismissed.has(index) || !hit.suggestedFlow || hit.noise) return;
      addAmount(hit, hit.suggestedFlow, index);
    });
  }

  function createDebtFromHits(balanceHit: AmountHit, rateHit: RateHit) {
    const debt = draftDebtFromOcr({
      name:
        balanceHit.label?.slice(0, 60) ||
        labelForHit(balanceHit.context, balanceHit.amount, balanceHit.sourceDoc).slice(0, 60) ||
        rateHit.context.slice(0, 60),
      balance: Math.abs(balanceHit.amount),
      aprAnnual: rateHit.rate,
      sourceDoc: balanceHit.sourceDoc ?? rateHit.sourceDoc,
    });
    upsertDebt(debt);
    log(
      'debt',
      `Draft debt ${debt.name}: ${formatUsd(debt.balance)} @ ${formatRatePct(debt.aprAnnual)}`,
    );
  }

  const display = aggregate ?? {
    count: liveAggregate.count,
    total: liveAggregate.total,
    byFlow: liveAggregate.byFlow,
    uniqueAmounts: liveAggregate.uniqueAmounts,
  };

  const topDebtBalance =
    amounts.find((a, i) => !dismissed.has(i) && a.suggestedFlow === 'debt') ??
    amounts.find((_, i) => !dismissed.has(i));
  const topApr =
    rates.find((r) => r.kind === 'apr') ??
    rates.find((r) => r.kind === 'interest') ??
    rates[0];
  const debtCandidates = useMemo(
    () => extractDebtCandidates(amounts, rates),
    [amounts, rates],
  );

  return (
    <WorkspaceShell title="Documents — multi-PDF OCR & parse">
      {!canPersist ? (
        <p className="panel muted" role="status" style={{ marginBottom: '1rem' }}>
          <a href="/login">Sign in</a> to save lines, debts, or documents. Guests see
          empty totals — nothing is cached in this browser.
        </p>
      ) : null}
      <section className="panel" aria-labelledby="import-source-title" style={{ marginBottom: '1rem' }}>
        <h2 id="import-source-title" style={{ marginTop: 0 }}>
          Add financial data
        </h2>
        <p className="muted">
          Choose a source. Bank Link imports structured accounts and transactions; PDF
          upload uses OCR and the review queue below.
        </p>
        <div
          role="tablist"
          aria-label="Data source"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(16rem, 1fr))',
            gap: '0.75rem',
            marginBottom: ingestSource === 'plaid' ? '1rem' : 0,
          }}
        >
          <button
            type="button"
            role="tab"
            aria-selected={ingestSource === 'pdf'}
            className={ingestSource === 'pdf' ? 'btn btn-primary' : 'btn btn-ghost'}
            onClick={() => setIngestSource('pdf')}
            style={{
              display: 'block',
              height: 'auto',
              padding: '1rem',
              textAlign: 'left',
            }}
          >
            <strong>Upload PDF statements</strong>
            <span
              className={ingestSource === 'pdf' ? undefined : 'muted'}
              style={{ display: 'block', marginTop: '0.3rem', opacity: ingestSource === 'pdf' ? 0.9 : 1 }}
            >
              Best for statements, bills, and documents not available from a bank.
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={ingestSource === 'plaid'}
            className={ingestSource === 'plaid' ? 'btn btn-primary' : 'btn btn-ghost'}
            onClick={() => setIngestSource('plaid')}
            style={{
              display: 'block',
              height: 'auto',
              padding: '1rem',
              textAlign: 'left',
            }}
          >
            <strong>Connect bank with Plaid</strong>
            <span
              style={{ display: 'block', marginTop: '0.3rem', opacity: 0.85 }}
            >
              Link a bank, then sync balances and named transactions — no OCR.
            </span>
          </button>
        </div>

        {ingestSource === 'plaid' ? (
          <div
            id="plaid-connect"
            style={{
              borderTop: '1px solid var(--fog)',
              paddingTop: '1rem',
            }}
          >
            {authStatus !== 'authenticated' ? (
              <p>
                <a href="/login">Sign in</a> to connect a bank account with Plaid.
              </p>
            ) : (
              <div className="cta-row" style={{ gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                <PlaidLinkButton
                  label="Connect bank with Plaid"
                  onLinked={(itemId) => {
                    setPlaidLinkedMsg(
                      itemId
                        ? `Bank linked. Sync balances and transactions in Banks.`
                        : 'Bank linked. Open Banks to sync.',
                    );
                    log('plaid', 'Linked bank from Documents via Plaid Link');
                  }}
                />
                <a className="btn btn-ghost" href="/workspace/plaid">
                  Open bank workspace
                </a>
              </div>
            )}
            {plaidLinkedMsg ? (
              <p className="muted" style={{ marginTop: '0.75rem', marginBottom: 0 }}>
                {plaidLinkedMsg}{' '}
                <a href="/workspace/plaid">Manage linked banks →</a>
              </p>
            ) : (
              <p className="muted" style={{ marginTop: '0.75rem', marginBottom: 0 }}>
                Sandbox login: <code>user_good</code> / <code>pass_good</code>
                {authStatus === 'authenticated' ? (
                  <>
                    {' '}
                    · Full tools (smoke test, sync, re-auth) live on{' '}
                    <a href="/workspace/plaid">Banks</a>.
                  </>
                ) : null}
              </p>
            )}
          </div>
        ) : null}
      </section>
      <div className="panel" style={{ marginBottom: '1rem' }}>
        <p className="muted" style={{ marginBottom: '0.75rem' }}>
          After OCR, review lines below — edit the <strong>name</strong>, pick Income /
          Expense / Debt, then Add or Dismiss. Raw statement text stays collapsed so
          stakeholders are not reading OCR noise. Added rows sync to{' '}
          <a href="/workspace">Workspace</a>, <a href="/dashboard">Dashboard</a>,{' '}
          <a href="/transactions">Transactions</a>, and <a href="/forecast">Forecast</a>.
          Prefer bank data? Use <button type="button" className="btn btn-ghost" style={{ padding: '0 0.25rem', verticalAlign: 'baseline' }} onClick={() => setIngestSource('plaid')}>Connect bank with Plaid</button> above.
        </p>
        <TagFilterBar lines={lines} basePath="/transactions" />
      </div>
      <div className="docs-grid">
        <div className="panel docs-panel" id="pdf-upload">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', gap: '0.75rem', flexWrap: 'wrap' }}>
            <h2 style={{ margin: 0 }}>Upload PDFs</h2>
            <button
              type="button"
              className="btn btn-ghost"
              style={{ fontSize: '0.875rem' }}
              onClick={() => {
                setIngestSource('plaid');
                document.getElementById('import-source-title')?.scrollIntoView({ behavior: 'smooth' });
              }}
            >
              or connect bank (Plaid) →
            </button>
          </div>
          <p className="muted">
            Pipeline: <strong>unpdf</strong> → Adobe OCR (scanned) → Adobe Extract
            → aggregate <strong>$xx.yy</strong> amounts and interest <strong>%</strong>.
            Select many PDFs at once.
          </p>
          <label className="muted" htmlFor="pdf-mode">
            Mode
          </label>
          <select
            id="pdf-mode"
            value={mode}
            disabled={busy}
            onChange={(e) => setMode(e.target.value as Mode)}
            style={{ display: 'block', marginBottom: '0.75rem' }}
          >
            <option value="auto">Auto (local → OCR if needed → extract)</option>
            <option value="local">Local only (unpdf)</option>
            <option value="ocr">Adobe OCR only</option>
            <option value="extract">Adobe Extract</option>
            <option value="both">OCR + Extract</option>
          </select>
          <input
            type="file"
            accept="application/pdf,.pdf"
            multiple
            disabled={busy}
            onChange={(e) => {
              void onUploadMany(e.target.files);
              e.target.value = '';
            }}
          />
          {busy ? <p>Running PDF pipeline on queue…</p> : null}
          {error ? <p style={{ color: 'var(--danger)' }}>{error}</p> : null}
          {fileStatuses.length ? (
            <ul className="file-status-list">
              {fileStatuses.map((f) => (
                <li key={f.name}>
                  <strong>{f.name}</strong> — {f.status}
                  {f.amountCount != null
                    ? ` · ${f.amountCount} amounts`
                    : ''}
                  {f.rateCount != null ? ` · ${f.rateCount} rates` : ''}
                  {f.error ? (
                    <span style={{ color: 'var(--danger)' }}> ({f.error})</span>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : null}
          {pipeline.length ? (
            <p className="muted">Steps: {pipeline.join(' | ')}</p>
          ) : null}

          <details style={{ marginTop: '1rem' }}>
            <summary style={{ cursor: 'pointer', fontWeight: 600 }}>
              Raw OCR text {text ? `(${text.length.toLocaleString()} chars)` : ''}
            </summary>
            <p className="muted" style={{ fontSize: '0.85rem' }}>
              Advanced: edit text to re-run parsers. Stakeholders normally stay on the
              review queue to the right.
            </p>
            <textarea
              value={text}
              onChange={(e) => {
                const next = e.target.value;
                setText(next);
                setAmounts(parseAmountsFromText(next).map(ensureLabeled));
                setRates(parseRatesFromText(next));
                setAggregate(null);
                setDismissed(new Set());
                setAdded(new Set());
              }}
              placeholder="Parsed text appears here — edit to re-run amount and rate aggregators."
            />
          </details>

          {tables.length ? (
            <div style={{ marginTop: '1rem' }}>
              <h3>Extracted tables</h3>
              {tables.map((table) => (
                <details key={table.sourceDoc} style={{ marginBottom: '0.75rem' }}>
                  <summary>{table.sourceDoc} · {table.rows.length} rows</summary>
                  <div className="table-scroll">
                    <table className="actuarial-table"><tbody>{table.rows.map((row, rowIndex) => <tr key={rowIndex}>{row.map((cell, cellIndex) => <td key={cellIndex}>{cell}</td>)}</tr>)}</tbody></table>
                  </div>
                </details>
              ))}
            </div>
          ) : null}
        </div>
        <div className="panel">
          {rates.length > 0 ? (
            <>
              <h2>Interest / APR</h2>
              <ol className="amount-list">
                {rates.map((r, i) => (
                  <li key={`${r.rate}-${i}`}>
                    <strong>{formatRatePct(r.rate)}</strong>
                    <span className="muted">
                      {' '}
                      · {r.kind} ({Math.round(r.confidence * 100)}%)
                      {r.sourceDoc ? ` · ${r.sourceDoc}` : ''}
                    </span>
                    <div className="muted" style={{ fontSize: '0.9em' }}>
                      {r.context}
                    </div>
                  </li>
                ))}
              </ol>
              {topDebtBalance && topApr ? (
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ marginBottom: '1rem' }}
                  onClick={() => createDebtFromHits(topDebtBalance, topApr)}
                >
                  Create debt draft ({formatUsd(Math.abs(topDebtBalance.amount))} @{' '}
                  {formatRatePct(topApr.rate)})
                </button>
              ) : null}
              {debtCandidates.length ? (
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ margin: '0 0 1rem 0.5rem' }}
                  onClick={() => {
                    for (const candidate of debtCandidates) {
                      upsertDebt(draftDebtFromOcr(candidate));
                    }
                    log('debt', `Created ${debtCandidates.length} document-matched debt draft${debtCandidates.length === 1 ? '' : 's'}`);
                  }}
                >
                  Create {debtCandidates.length} matched debt draft{debtCandidates.length === 1 ? '' : 's'}
                </button>
              ) : null}
              <p className="muted">
                Review drafts on{' '}
                <a href="/workspace/debt">Debt payoff</a>.
              </p>
            </>
          ) : null}

          {amounts.length > 0 ? (
            <>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '0.5rem',
                  gap: '0.75rem',
                  flexWrap: 'wrap',
                }}
              >
                <h2 style={{ margin: 0 }}>Review queue</h2>
                <button
                  type="button"
                  onClick={() => {
                    setAmounts([]);
                    setRates([]);
                    setText('');
                    setFileStatuses([]);
                    setTables([]);
                    setDismissed(new Set());
                    setAdded(new Set());
                    log('clear', 'Cleared amount aggregator');
                  }}
                  className="btn btn-ghost"
                  style={{
                    color: 'var(--danger)',
                    fontSize: '0.85rem',
                    padding: '0.4rem 0.75rem',
                  }}
                >
                  Clear ({amounts.length})
                </button>
              </div>
              <p className="muted">
                {keptCount} open · {dismissed.size} dismissed · {added.size} added ·{' '}
                {noiseCount} likely noise · OCR found {display.count} · sum{' '}
                {formatUsd(display.total)}
              </p>

              <div className="cta-row" style={{ marginBottom: '0.75rem', gap: '0.5rem', flexWrap: 'wrap' }}>
                <input
                  type="search"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setReviewPage(1);
                  }}
                  placeholder="Search name, amount, company…"
                  aria-label="Search review queue"
                  style={{ minWidth: '12rem', flex: '1 1 12rem' }}
                />
                <select
                  value={reviewFilter}
                  onChange={(e) => {
                    setReviewFilter(e.target.value as ReviewFilter);
                    setReviewPage(1);
                  }}
                  aria-label="Filter review queue"
                >
                  <option value="review">Needs review (hide noise)</option>
                  <option value="all">Show all hits</option>
                  <option value="income">Income only</option>
                  <option value="expense">Expense only</option>
                  <option value="debt">Debt only</option>
                  <option value="dismissed">Dismissed</option>
                </select>
                {noiseCount > 0 ? (
                  <button type="button" className="btn btn-ghost" onClick={dismissNoise}>
                    Dismiss {noiseCount} noise
                  </button>
                ) : null}
              </div>

              <div className="cta-row" style={{ marginBottom: '0.75rem', gap: '0.5rem' }}>
                <label className="muted" htmlFor="default-freq">
                  Default frequency
                </label>
                <select
                  id="default-freq"
                  value={defaultFrequency}
                  onChange={(e) =>
                    setDefaultFrequency(e.target.value as AmountFrequency)
                  }
                >
                  {AMOUNT_FREQUENCIES.map((f) => (
                    <option key={f} value={f}>
                      {formatFrequency(f)}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={applyDefaultFrequencyToAll}
                >
                  Apply to all
                </button>
                {amounts.some((a) => a.suggestedFlow && !a.noise) ? (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={addSuggested}
                  >
                    Add all suggested
                  </button>
                ) : null}
              </div>

              <div className="table-scroll review-queue">
                <table className="actuarial-table" style={{ width: '100%' }}>
                  <thead>
                    <tr>
                      <th scope="col">Name / company</th>
                      <th scope="col">Amount</th>
                      <th scope="col">Type</th>
                      <th scope="col">Freq</th>
                      <th scope="col">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reviewRows.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="muted">
                          {reviewFilter === 'dismissed'
                            ? 'No dismissed lines.'
                            : 'Nothing in this filter — try “Show all hits” or clear search.'}
                        </td>
                      </tr>
                    ) : (
                      visibleReviewRows.map(({ hit: a, index: i }) => {
                        const freq = a.frequency ?? defaultFrequency;
                        const monthly = toMonthlyAmount(a.amount, freq);
                        const isDismissed = dismissed.has(i);
                        return (
                          <tr key={`${a.amount}-${i}`} style={{ opacity: isDismissed ? 0.55 : 1 }}>
                            <td style={{ minWidth: '11rem' }}>
                              <input
                                value={a.label}
                                onChange={(e) => setHitLabel(i, e.target.value)}
                                aria-label={`Label for ${formatUsd(a.amount)}`}
                                style={{ width: '100%', marginBottom: '0.25rem' }}
                                disabled={isDismissed}
                              />
                              <details>
                                <summary className="muted" style={{ fontSize: '0.75rem', cursor: 'pointer' }}>
                                  OCR snippet{a.sourceDoc ? ` · ${a.sourceDoc}` : ''}
                                  {a.noise ? ' · noise?' : ''}
                                </summary>
                                <div className="muted" style={{ fontSize: '0.8rem', maxWidth: '18rem' }}>
                                  {a.context}
                                </div>
                              </details>
                            </td>
                            <td>
                              <strong>{formatUsd(a.amount)}</strong>
                              <div className="muted" style={{ fontSize: '0.75rem' }}>
                                → {formatUsd(monthly)}/mo
                              </div>
                            </td>
                            <td>
                              <select
                                value={a.suggestedFlow ?? ''}
                                onChange={(e) =>
                                  setHitFlow(
                                    i,
                                    (e.target.value || null) as MoneyFlow | null,
                                  )
                                }
                                disabled={isDismissed}
                                aria-label="Flow type"
                              >
                                <option value="">—</option>
                                <option value="income">Income</option>
                                <option value="expense">Expense</option>
                                <option value="debt">Debt</option>
                              </select>
                              <div className="muted" style={{ fontSize: '0.7rem' }}>
                                {Math.round((a.confidence ?? 0) * 100)}%
                              </div>
                            </td>
                            <td>
                              <select
                                value={freq}
                                onChange={(e) =>
                                  setHitFrequency(i, e.target.value as AmountFrequency)
                                }
                                disabled={isDismissed}
                                aria-label="Frequency"
                              >
                                {AMOUNT_FREQUENCIES.map((f) => (
                                  <option key={f} value={f}>
                                    {formatFrequency(f)}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td style={{ whiteSpace: 'nowrap' }}>
                              {isDismissed ? (
                                <button
                                  type="button"
                                  className="btn btn-ghost"
                                  onClick={() => restoreHit(i)}
                                >
                                  Restore
                                </button>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    className="btn btn-primary"
                                    style={{ marginRight: '0.35rem' }}
                                    disabled={!a.suggestedFlow}
                                    onClick={() =>
                                      a.suggestedFlow &&
                                      addAmount(a, a.suggestedFlow, i)
                                    }
                                    title={
                                      a.suggestedFlow
                                        ? `Add as ${a.suggestedFlow}`
                                        : 'Pick a type first'
                                    }
                                  >
                                    Add
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-ghost"
                                    style={{ color: 'var(--danger)' }}
                                    onClick={() => dismissHit(i)}
                                  >
                                    Dismiss
                                  </button>
                                </>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
              {reviewRows.length > REVIEW_PAGE_SIZE ? (
                <nav
                  aria-label="Review queue pages"
                  className="cta-row"
                  style={{
                    justifyContent: 'space-between',
                    marginTop: '0.75rem',
                    gap: '0.75rem',
                  }}
                >
                  <button
                    type="button"
                    className="btn btn-ghost"
                    disabled={safeReviewPage === 1}
                    onClick={() => setReviewPage((page) => Math.max(1, page - 1))}
                  >
                    Previous
                  </button>
                  <span className="muted" aria-live="polite">
                    Page {safeReviewPage} of {reviewPageCount} · showing{' '}
                    {(safeReviewPage - 1) * REVIEW_PAGE_SIZE + 1}–
                    {Math.min(safeReviewPage * REVIEW_PAGE_SIZE, reviewRows.length)} of{' '}
                    {reviewRows.length}
                  </span>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    disabled={safeReviewPage === reviewPageCount}
                    onClick={() =>
                      setReviewPage((page) => Math.min(reviewPageCount, page + 1))
                    }
                  >
                    Next
                  </button>
                </nav>
              ) : null}
            </>
          ) : null}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginTop: amounts.length > 0 ? '1.5rem' : 0,
            }}
          >
            <h3 style={{ margin: 0 }}>Activity</h3>
            {activity.length > 0 && (
              <button
                type="button"
                onClick={clearActivity}
                className="btn btn-ghost"
                style={{
                  color: 'var(--danger)',
                  fontSize: '0.85rem',
                  padding: '0.4rem 0.75rem',
                }}
              >
                Clear ({activity.length})
              </button>
            )}
          </div>
          <ActivityFeed activity={activity} />
        </div>
      </div>
    </WorkspaceShell>
  );
}
