'use client';

import { useMemo, useState } from 'react';
import { CadenceChips, AddLineForm, LineTable, WorkspaceShell, useLedgerStore } from '@/components/ledger-ui';
import {
  formatUsd,
  localIsoDate,
  monthlyEquivalentUsd,
  parseAmountsFromText,
  type MoneyFlow,
  type PayCadence,
} from '@/domain/finance';

export default function MathLabPage() {
  const { lines, addLine, removeLine, updateLine } = useLedgerStore();
  const [scratch, setScratch] = useState(
    'Paste OCR or notes here.\nExample: Rent $1,450.00  Paycheck $3,200.50',
  );
  const [cadence, setCadence] = useState<PayCadence>('monthly');
  const [flow, setFlow] = useState<MoneyFlow>('expense');

  const parsed = useMemo(() => parseAmountsFromText(scratch), [scratch]);
  const sum = parsed.reduce((s, p) => s + p.amount, 0);
  const monthlySum =
    cadence === 'once' ? 0 : monthlyEquivalentUsd(sum, cadence);

  return (
    <WorkspaceShell title="Math lab">
      <p className="muted" style={{ marginTop: '-0.75rem', marginBottom: '1.25rem' }}>
        Mark the batch as income, expense, or debt, then daily, bi-weekly, or
        monthly. Totals on Budget convert that schedule to a monthly figure.
      </p>
      <div className="docs-grid">
        <div className="panel">
          <h2>Scratch pad → table</h2>
          <textarea value={scratch} onChange={(e) => setScratch(e.target.value)} />
          <p>
            Detected sum: <strong>{formatUsd(sum)}</strong> ({parsed.length}{' '}
            numbers)
          </p>
          <div className="doc-hit-flow" role="group" aria-label="Amount type">
            {(['income', 'expense', 'debt'] as MoneyFlow[]).map((f) => (
              <button
                key={f}
                type="button"
                className={`doc-chip${flow === f ? ' is-on' : ''}`}
                onClick={() => setFlow(f)}
              >
                {f === 'income' ? 'Income' : f === 'expense' ? 'Expense' : 'Debt'}
              </button>
            ))}
          </div>
          <div className="doc-cadence-default">
            <span>How often</span>
            <CadenceChips value={cadence} onChange={setCadence} />
          </div>
          {cadence !== 'once' ? (
            <p className="muted">
              That batch is {formatUsd(monthlySum)} / month as {flow}.
            </p>
          ) : (
            <p className="muted">One-time amounts count on today&apos;s date only.</p>
          )}
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              for (const p of parsed) {
                addLine({
                  flow,
                  label: p.context.slice(0, 80),
                  amount: Math.abs(p.amount),
                  category: 'math-lab',
                  date: localIsoDate(),
                  cadence,
                  source: 'import',
                });
              }
            }}
          >
            Push all to ledger table
          </button>
        </div>
        <div className="panel">
          <h2>Manual entry</h2>
          <AddLineForm onAdd={addLine} />
          <LineTable lines={lines} onRemove={removeLine} onUpdate={updateLine} />
        </div>
      </div>
    </WorkspaceShell>
  );
}
