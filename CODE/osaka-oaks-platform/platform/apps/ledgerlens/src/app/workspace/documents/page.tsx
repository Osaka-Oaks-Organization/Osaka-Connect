'use client';

import { useMemo, useState } from 'react';
import {
  ActivityFeed,
  WorkspaceShell,
  useLedgerStore,
} from '@/components/ledger-ui';
import { TagFilterBar } from '@/components/hashtags';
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
  parseAmountsFromText,
  parseRatesFromText,
  tagHitsWithDoc,
  type AmountHit,
  type RateHit,
} from '@/domain/pdf-amounts';

type Mode = 'auto' | 'local' | 'extract' | 'ocr' | 'both';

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

export default function DocumentsPage() {
  const { addLine, activity, clearActivity, log, lines } = useLedgerStore();
  const { upsertDebt } = useDebtStore();
  const [text, setText] = useState('');
  const [amounts, setAmounts] = useState<AmountHit[]>([]);
  const [rates, setRates] = useState<RateHit[]>([]);
  const [aggregate, setAggregate] = useState<AggregatePayload | null>(null);
  const [pipeline, setPipeline] = useState<string[]>([]);
  const [tables, setTables] = useState<Array<{ sourceDoc: string; rows: string[][] }>>([]);
  const [mode, setMode] = useState<Mode>('auto');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fileStatuses, setFileStatuses] = useState<FileStatus[]>([]);
  const [defaultFrequency, setDefaultFrequency] =
    useState<AmountFrequency>('monthly');

  const liveAggregate = useMemo(() => {
    if (amounts.length) return aggregateAmounts(amounts);
    return aggregateAmounts(parseAmountsFromText(text));
  }, [amounts, text]);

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
      amounts: data.amounts ?? [],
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
    setAmounts(mergedAmounts);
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

  function applyDefaultFrequencyToAll() {
    setAmounts((prev) =>
      prev.map((hit) => ({ ...hit, frequency: defaultFrequency })),
    );
    setAggregate(null);
  }

  function addAmount(hit: AmountHit, flow: MoneyFlow) {
    const frequency = hit.frequency ?? defaultFrequency;
    const monthly = toMonthlyAmount(hit.amount, frequency);
    addLine({
      flow,
      frequency,
      label: hit.context.slice(0, 80) || 'OCR amount',
      amount: Math.abs(hit.amount),
      category: hit.suggestedFlow ?? 'ocr',
      date: new Date().toISOString().slice(0, 10),
      source: 'ocr',
      sourceDoc: hit.sourceDoc,
      tags: ['document', 'ocr', hit.suggestedFlow ?? flow, 'workspace', 'transactions', 'dashboard', 'forecast'],
    });
    log(
      'ocr',
      `Routed ${formatUsd(Math.abs(hit.amount))} ${formatFrequency(frequency)} → ${formatUsd(monthly)}/mo as ${flow}` +
        (hit.sourceDoc ? ` #${hit.sourceDoc.replace(/\s+/g, '-')}` : ''),
    );
  }

  function addSuggested() {
    for (const hit of amounts) {
      if (hit.suggestedFlow) addAmount(hit, hit.suggestedFlow);
    }
  }

  function createDebtFromHits(balanceHit: AmountHit, rateHit: RateHit) {
    const debt = draftDebtFromOcr({
      name: balanceHit.context.slice(0, 60) || rateHit.context.slice(0, 60),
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
    amounts.find((a) => a.suggestedFlow === 'debt') ?? amounts[0];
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
      <div className="panel" style={{ marginBottom: '1rem' }}>
        <p className="muted" style={{ marginBottom: '0.75rem' }}>
          Routing: amounts you add become shared ledger rows with colored hashtags
          (#document, #income/#expense/#debt, statement filename) and show on{' '}
          <a href="/workspace">Workspace</a>, <a href="/dashboard">Dashboard</a>,{' '}
          <a href="/transactions">Transactions</a>, and <a href="/forecast">Forecast</a>.
        </p>
        <TagFilterBar lines={lines} basePath="/transactions" />
      </div>
      <div className="docs-grid">
        <div className="panel docs-panel">
          <h2>Upload PDFs</h2>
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
          <h3>Extracted text</h3>
          <textarea
            value={text}
            onChange={(e) => {
              const next = e.target.value;
              setText(next);
              setAmounts(parseAmountsFromText(next));
              setRates(parseRatesFromText(next));
              setAggregate(null);
            }}
            placeholder="Parsed text appears here — edit to re-run amount and rate aggregators."
          />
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
                }}
              >
                <h2 style={{ margin: 0 }}>Amount aggregator ($xx.yy)</h2>
                <button
                  type="button"
                  onClick={() => {
                    setAmounts([]);
                    setRates([]);
                    setText('');
                    setFileStatuses([]);
                    setTables([]);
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
                {display.count} hits · sum {formatUsd(display.total)} · income{' '}
                {formatUsd(display.byFlow.income)} · expense{' '}
                {formatUsd(display.byFlow.expense)} · debt{' '}
                {formatUsd(display.byFlow.debt)}
              </p>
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
                  Apply to all hits
                </button>
              </div>
              {amounts.some((a) => a.suggestedFlow) ? (
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ marginBottom: '0.75rem' }}
                  onClick={addSuggested}
                >
                  Add all suggested flows
                </button>
              ) : null}
              <ol className="amount-list">
                {amounts.map((a, i) => {
                  const freq = a.frequency ?? defaultFrequency;
                  const monthly = toMonthlyAmount(a.amount, freq);
                  return (
                    <li key={`${a.amount}-${i}`}>
                      <strong>{formatUsd(a.amount)}</strong>
                      {a.suggestedFlow ? (
                        <span className="muted">
                          {' '}
                          · suggested {a.suggestedFlow} (
                          {Math.round((a.confidence ?? 0) * 100)}%)
                        </span>
                      ) : null}
                      {a.sourceDoc ? (
                        <span className="muted"> · {a.sourceDoc}</span>
                      ) : null}
                      <div className="muted" style={{ fontSize: '0.9em' }}>
                        {a.context}
                      </div>
                      <div
                        className="cta-row"
                        style={{ marginTop: '0.35rem', alignItems: 'center' }}
                      >
                        <label className="muted" htmlFor={`freq-${i}`}>
                          Frequency
                        </label>
                        <select
                          id={`freq-${i}`}
                          value={freq}
                          onChange={(e) =>
                            setHitFrequency(
                              i,
                              e.target.value as AmountFrequency,
                            )
                          }
                        >
                          {AMOUNT_FREQUENCIES.map((f) => (
                            <option key={f} value={f}>
                              {formatFrequency(f)}
                            </option>
                          ))}
                        </select>
                        <span className="muted">
                          → {formatUsd(monthly)}/mo
                        </span>
                      </div>
                      <div className="cta-row" style={{ marginTop: '0.35rem' }}>
                        <button
                          type="button"
                          className="btn btn-ghost"
                          onClick={() => addAmount(a, 'income')}
                        >
                          + Income
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost"
                          onClick={() => addAmount(a, 'expense')}
                        >
                          + Expense
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost"
                          onClick={() => addAmount(a, 'debt')}
                        >
                          + Debt
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ol>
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
