'use client';

import { useMemo, useState } from 'react';
import {
  ActivityFeed,
  WorkspaceShell,
  useLedgerStore,
} from '@/components/ledger-ui';
import {
  formatUsd,
  type AmountHit,
  type MoneyFlow,
} from '@/domain/finance';
import { aggregateAmounts, parseAmountsFromText } from '@/domain/pdf-amounts';

type Mode = 'auto' | 'local' | 'extract' | 'both' | 'engine';

type AggregatePayload = {
  count: number;
  total: number;
  byFlow: Record<MoneyFlow, number>;
  uniqueAmounts: number[];
};

export default function DocumentsPage() {
  const { addLine, activity, clearActivity, log } = useLedgerStore();
  const [text, setText] = useState('');
  const [amounts, setAmounts] = useState<AmountHit[]>([]);
  const [aggregate, setAggregate] = useState<AggregatePayload | null>(null);
  const [pipeline, setPipeline] = useState<string[]>([]);
  const [mode, setMode] = useState<Mode>('auto');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filename, setFilename] = useState<string | null>(null);

  const liveAggregate = useMemo(() => {
    if (amounts.length) return aggregateAmounts(amounts);
    return aggregateAmounts(parseAmountsFromText(text));
  }, [amounts, text]);

  async function onUpload(file: File) {
    setBusy(true);
    setError(null);
    setFilename(file.name);
    const body = new FormData();
    body.set('file', file);
    body.set('mode', mode);
    try {
      const apiBase = (process.env.NEXT_PUBLIC_PDF_API_URL ?? '').replace(
        /\/$/,
        '',
      );
      const res = await fetch(`${apiBase}/api/pdf/extract`, {
        method: 'POST',
        body,
      });
      if (res.status === 404) {
        setError(
          'PDF extract API is not on this Hosting build. Use Vercel for OCR, or set NEXT_PUBLIC_PDF_API_URL.',
        );
        log('ocr_error', 'api missing on static hosting');
        return;
      }
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        text?: string;
        amounts?: AmountHit[];
        aggregate?: AggregatePayload;
        pipeline?: string[];
        ocrNote?: string;
      };
      if (!res.ok || !data.ok) {
        setError(data.error ?? 'Extract failed');
        log('ocr_error', data.error ?? 'extract failed');
        return;
      }
      setText(data.text ?? '');
      setAmounts(data.amounts ?? []);
      setAggregate(data.aggregate ?? null);
      setPipeline(data.pipeline ?? []);
      log(
        'ocr',
        `Parsed ${file.name} (${(data.amounts ?? []).length} amounts)${data.ocrNote ? ` — ${data.ocrNote}` : ''}`,
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Upload failed');
    } finally {
      setBusy(false);
    }
  }

  function addAmount(hit: AmountHit, flow: MoneyFlow) {
    addLine({
      flow,
      label: hit.context.slice(0, 80) || 'OCR amount',
      amount: Math.abs(hit.amount),
      category: hit.suggestedFlow ?? 'ocr',
      date: new Date().toISOString().slice(0, 10),
      source: 'ocr',
    });
  }

  function addSuggested() {
    for (const hit of amounts) {
      if (hit.suggestedFlow) addAmount(hit, hit.suggestedFlow);
    }
  }

  const display = aggregate ?? {
    count: liveAggregate.count,
    total: liveAggregate.total,
    byFlow: liveAggregate.byFlow,
    uniqueAmounts: liveAggregate.uniqueAmounts,
  };

  return (
    <WorkspaceShell title="Documents — OCR & parse">
      <div style={{
        padding: '1rem',
        marginBottom: '1.5rem',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        borderRadius: '8px',
        color: '#fff',
      }}>
        <h3 style={{ margin: '0 0 0.5rem 0', color: '#fff' }}>
          🆕 New Document Manager Available!
        </h3>
        <p style={{ margin: '0 0 1rem 0', fontSize: '0.95rem', opacity: 0.9 }}>
          Upload, view, name, and label your documents with the new comprehensive document library interface.
        </p>
        <a
          href="/workspace/documents/manage"
          style={{
            display: 'inline-block',
            padding: '0.75rem 1.5rem',
            background: '#fff',
            color: '#667eea',
            borderRadius: '6px',
            textDecoration: 'none',
            fontWeight: 600,
            transition: 'transform 0.2s',
          }}
          onMouseOver={(e) => {
            e.currentTarget.style.transform = 'scale(1.05)';
          }}
          onMouseOut={(e) => {
            e.currentTarget.style.transform = 'scale(1)';
          }}
        >
          → Open Document Manager
        </a>
      </div>
      <div className="docs-grid">
        <div className="panel docs-panel">
          <h2>Upload PDF</h2>
          <p className="muted">
            Pipeline: <strong>unpdf</strong> (local text) → Adobe OCR (scanned)
            → Adobe Extract (structure/tables) → amount aggregator → statement
            categorizer + reconcile gate. Optional Python sidecar when
            STATEMENT_ENGINE_URL is set. Existing upload modes are unchanged.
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
            <option value="extract">Adobe Extract</option>
            <option value="both">OCR + Extract</option>
            <option value="engine">Python sidecar (STATEMENT_ENGINE_URL)</option>
          </select>
          <input
            type="file"
            accept="application/pdf,.pdf"
            disabled={busy}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void onUpload(f);
            }}
          />
          {busy ? <p>Running PDF pipeline…</p> : null}
          {error ? <p style={{ color: 'var(--danger)' }}>{error}</p> : null}
          {filename ? <p className="muted">Last file: {filename}</p> : null}
          {pipeline.length ? (
            <p className="muted">Steps: {pipeline.join(' → ')}</p>
          ) : null}
          <h3>Extracted text</h3>
          <textarea
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setAmounts(parseAmountsFromText(e.target.value));
              setAggregate(null);
            }}
            placeholder="Parsed text appears here — edit to re-run the amount aggregator."
          />
        </div>
        <div className="panel">
          {amounts.length > 0 ? (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                <h2 style={{ margin: 0 }}>Amount aggregator</h2>
                <button
                  type="button"
                  onClick={() => {
                    setAmounts([]);
                    setText('');
                    log('clear', 'Cleared amount aggregator');
                  }}
                  className="btn btn-ghost"
                  style={{ color: 'var(--danger)', fontSize: '0.85rem', padding: '0.4rem 0.75rem' }}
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
                {amounts.map((a, i) => (
                  <li key={`${a.amount}-${i}`}>
                    <strong>{formatUsd(a.amount)}</strong>
                    {a.suggestedFlow ? (
                      <span className="muted">
                        {' '}
                        · suggested {a.suggestedFlow} (
                        {Math.round((a.confidence ?? 0) * 100)}%)
                      </span>
                    ) : null}
                    <div className="muted" style={{ fontSize: '0.9em' }}>
                      {a.context}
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
                ))}
              </ol>
            </>
          ) : null}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: amounts.length > 0 ? '1.5rem' : 0 }}>
            <h3 style={{ margin: 0 }}>Activity</h3>
            {activity.length > 0 && (
              <button
                type="button"
                onClick={clearActivity}
                className="btn btn-ghost"
                style={{ color: 'var(--danger)', fontSize: '0.85rem', padding: '0.4rem 0.75rem' }}
                title="Clear activity log"
              >
                🔄 Clear ({activity.length})
              </button>
            )}
          </div>
          <ActivityFeed activity={activity} />
        </div>
      </div>
    </WorkspaceShell>
  );
}
