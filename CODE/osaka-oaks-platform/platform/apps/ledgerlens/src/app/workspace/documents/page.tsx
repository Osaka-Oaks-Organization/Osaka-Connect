'use client';

import { useState } from 'react';
import {
  ActivityFeed,
  WorkspaceShell,
  useLedgerStore,
} from '@/components/ledger-ui';
import { formatUsd, type MoneyFlow } from '@/domain/finance';

type AmountHit = { amount: number; context: string };

export default function DocumentsPage() {
  const { addLine, activity, log } = useLedgerStore();
  const [text, setText] = useState('');
  const [amounts, setAmounts] = useState<AmountHit[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filename, setFilename] = useState<string | null>(null);

  async function onUpload(file: File) {
    setBusy(true);
    setError(null);
    setFilename(file.name);
    const body = new FormData();
    body.set('file', file);
    body.set('mode', 'extract');
    try {
      const apiBase = (process.env.NEXT_PUBLIC_PDF_API_URL ?? '').replace(/\/$/, '');
      const res = await fetch(`${apiBase}/api/pdf/extract`, { method: 'POST', body });
      if (res.status === 404) {
        setError(
          'PDF extract API is not on this Hosting build. Deploy LedgerLens to Vercel for OCR, or set NEXT_PUBLIC_PDF_API_URL.',
        );
        log('ocr_error', 'api missing on static hosting');
        return;
      }
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        text?: string;
        amounts?: AmountHit[];
      };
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
      category: 'ocr',
      date: new Date().toISOString().slice(0, 10),
      source: 'ocr',
    });
  }

  return (
    <WorkspaceShell title="Documents — OCR & parse">
      <div className="docs-grid">
        <div className="panel docs-panel">
          <h2>Upload PDF</h2>
          <p className="muted">
            Adobe PDF Services Extract (+ optional OCR). Set{' '}
            <code>ADOBE_PDF_CLIENT_ID</code> / <code>ADOBE_PDF_CLIENT_SECRET</code>{' '}
            in env. Rotate any key shared in chat.
          </p>
          <input
            type="file"
            accept="application/pdf,.pdf"
            disabled={busy}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void onUpload(f);
            }}
          />
          {busy ? <p>Running OCR / extract…</p> : null}
          {error ? <p style={{ color: 'var(--danger)' }}>{error}</p> : null}
          {filename ? (
            <p className="muted">Last file: {filename}</p>
          ) : null}
          <h3>Extracted text</h3>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Parsed text appears here — edit before sending to the math lab."
          />
        </div>
        <div className="panel">
          <h2>Amount aggregator</h2>
          <p className="muted">Detected dollar amounts → push into ledger</p>
          <ol className="amount-list">
            {amounts.map((a, i) => (
              <li key={`${a.amount}-${i}`}>
                <strong>{formatUsd(a.amount)}</strong> — {a.context}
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
          {amounts.length === 0 ? (
            <p className="muted">No amounts yet.</p>
          ) : null}
          <h3 style={{ marginTop: '1.5rem' }}>Activity</h3>
          <ActivityFeed activity={activity} />
        </div>
      </div>
    </WorkspaceShell>
  );
}
