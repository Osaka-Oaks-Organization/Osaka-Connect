'use client';

import { useState } from 'react';
import { FileText, Trash2 } from 'lucide-react';
import {
  ActivityFeed,
  WorkspaceShell,
  useLedgerStore,
} from '@/components/ledger-ui';
import { ClearDataDialog } from '@/components/clear-data-dialog';
import {
  formatUsd,
  type AmountHit,
  type MoneyFlow,
} from '@/domain/finance';
import { aggregateAmounts, parseAmountsFromText } from '@/domain/pdf-amounts';

type Mode = 'auto' | 'local' | 'extract' | 'both';

export default function DocumentsPageEnhanced() {
  const { addLine, activity, clearActivity, log } = useLedgerStore();
  const [text, setText] = useState('');
  const [amounts, setAmounts] = useState<AmountHit[]>([]);
  const [mode, setMode] = useState<Mode>('auto');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filename, setFilename] = useState<string | null>(null);

  async function onUpload(file: File) {
    setBusy(true);
    setError(null);
    setFilename(file.name);
    const body = new FormData();
    body.set('file', file);
    body.set('mode', mode);
    
    try {
      const apiBase = (process.env.NEXT_PUBLIC_PDF_API_URL ?? '').replace(/\/$/, '');
      const res = await fetch(`${apiBase}/api/pdf/extract`, {
        method: 'POST',
        body,
      });
      
      if (res.status === 404) {
        setError('PDF extract API not available on this build. Use Vercel for OCR.');
        log('ocr_error', 'API missing');
        return;
      }
      
      const data = await res.json();
      
      if (!res.ok || !data.ok) {
        setError(data.error ?? 'Extract failed');
        log('ocr_error', data.error ?? 'extract failed');
        return;
      }
      
      setText(data.text ?? '');
      setAmounts(data.amounts ?? []);
      log('ocr', `Parsed ${file.name} (${(data.amounts ?? []).length} amounts)`);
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

  function clearResults() {
    setText('');
    setAmounts([]);
    setFilename(null);
    setError(null);
  }

  const stats = amounts.length > 0 ? aggregateAmounts(amounts) : null;

  return (
    <WorkspaceShell title="Documents — OCR & Parse">
      <div className="docs-grid">
        {/* Left Column: Upload */}
        <div className="panel docs-panel">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h2 style={{ margin: 0 }}>Upload PDF</h2>
            {(text || amounts.length > 0) && (
              <ClearDataDialog
                title="Clear Document Results?"
                description="This will clear the extracted text and amounts from this session. Your ledger entries are safe."
                onConfirm={clearResults}
              />
            )}
          </div>

          <p className="muted" style={{ marginBottom: '1rem' }}>
            Pipeline: <strong>unpdf</strong> (local text) → Adobe OCR (scanned) →
            Adobe Extract (structure/tables) → amount aggregator.
          </p>

          <label className="muted" htmlFor="pdf-mode" style={{ display: 'block', marginBottom: '0.5rem' }}>
            Processing Mode
          </label>
          <select
            id="pdf-mode"
            value={mode}
            disabled={busy}
            onChange={(e) => setMode(e.target.value as Mode)}
            style={{ display: 'block', marginBottom: '0.75rem', width: '100%' }}
          >
            <option value="auto">Auto (local → OCR if needed → extract)</option>
            <option value="local">Local only (unpdf)</option>
            <option value="extract">Adobe Extract</option>
            <option value="both">OCR + Extract</option>
          </select>

          <input
            type="file"
            accept="application/pdf,.pdf"
            disabled={busy}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void onUpload(f);
            }}
            style={{ marginBottom: '1rem' }}
          />

          {busy && <p className="muted">Running PDF pipeline…</p>}
          {error && <p style={{ color: 'var(--danger)', marginTop: '0.5rem' }}>{error}</p>}
          {filename && <p className="muted">Last file: {filename}</p>}

          {stats && (
            <div
              style={{
                marginTop: '1.5rem',
                padding: '1rem',
                backgroundColor: 'var(--fog)',
                borderRadius: 'var(--radius)',
              }}
            >
              <h3 style={{ margin: '0 0 0.75rem', fontSize: '0.95rem' }}>Summary</h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', fontSize: '0.9rem' }}>
                <div>
                  <p className="muted" style={{ margin: '0 0 0.25rem' }}>Total</p>
                  <p style={{ margin: 0, fontWeight: 'bold' }}>{formatUsd(stats.total)}</p>
                </div>
                <div>
                  <p className="muted" style={{ margin: '0 0 0.25rem' }}>Count</p>
                  <p style={{ margin: 0, fontWeight: 'bold' }}>{stats.count}</p>
                </div>
                <div>
                  <p className="muted" style={{ margin: '0 0 0.25rem' }}>Income</p>
                  <p style={{ margin: 0, fontWeight: 'bold' }}>{formatUsd(stats.byFlow.income)}</p>
                </div>
                <div>
                  <p className="muted" style={{ margin: '0 0 0.25rem' }}>Expense</p>
                  <p style={{ margin: 0, fontWeight: 'bold' }}>{formatUsd(stats.byFlow.expense)}</p>
                </div>
              </div>
            </div>
          )}

          <h3 style={{ marginTop: '1.5rem' }}>Extracted Text</h3>
          <textarea
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setAmounts(parseAmountsFromText(e.target.value));
            }}
            placeholder="Parsed text appears here — edit to re-run the amount aggregator."
            style={{ minHeight: '200px' }}
          />
        </div>

        {/* Right Column: Amounts */}
        <div className="panel">
          {amounts.length > 0 ? (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <h2 style={{ margin: 0 }}>Amount Aggregator</h2>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  <span className="muted" style={{ fontSize: '0.85rem' }}>
                    {amounts.length} detected
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setAmounts([]);
                      log('clear', 'Cleared amount aggregator');
                    }}
                    className="btn btn-ghost"
                    style={{ color: 'var(--danger)', fontSize: '0.85rem', padding: '0.4rem 0.75rem' }}
                  >
                    Clear
                  </button>
                </div>
              </div>

              {stats && (
                <p className="muted" style={{ marginBottom: '1rem' }}>
                  {stats.count} hits · sum {formatUsd(stats.total)} · income{' '}
                  {formatUsd(stats.byFlow.income)} · expense {formatUsd(stats.byFlow.expense)} ·
                  debt {formatUsd(stats.byFlow.debt)}
                </p>
              )}

              <ol className="amount-list" style={{ maxHeight: '400px' }}>
                {amounts.map((a, i) => (
                  <li key={`${a.amount}-${i}`}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                      <strong>{formatUsd(a.amount)}</strong>
                      {a.suggestedFlow && (
                        <span className="muted" style={{ fontSize: '0.85rem' }}>
                          {a.suggestedFlow} ({Math.round((a.confidence ?? 0) * 100)}%)
                        </span>
                      )}
                    </div>
                    <div className="muted" style={{ fontSize: '0.9em', margin: '0.25rem 0 0.5rem' }}>
                      {a.context}
                    </div>
                    <div className="cta-row" style={{ marginTop: '0.35rem' }}>
                      <button
                        type="button"
                        className="btn btn-ghost"
                        style={{ fontSize: '0.85rem', padding: '0.4rem 0.75rem' }}
                        onClick={() => addAmount(a, 'income')}
                      >
                        + Income
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost"
                        style={{ fontSize: '0.85rem', padding: '0.4rem 0.75rem' }}
                        onClick={() => addAmount(a, 'expense')}
                      >
                        + Expense
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost"
                        style={{ fontSize: '0.85rem', padding: '0.4rem 0.75rem' }}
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
