'use client';

import { useMemo, useState } from 'react';
import {
  AddLineForm,
  LineTable,
  WorkspaceShell,
  useLedgerStore,
} from '@/components/ledger-ui';
import { formatUsd, localIsoDate, parseAmountsFromText } from '@/domain/finance';

export default function MathLabPage() {
  const { lines, addLine, removeLine, updateLine } = useLedgerStore();
  const [scratch, setScratch] = useState(
    'Paste OCR or notes here.\nExample: Rent $1,450.00  Paycheck $3,200.50',
  );

  const parsed = useMemo(() => parseAmountsFromText(scratch), [scratch]);
  const sum = parsed.reduce((s, p) => s + p.amount, 0);

  return (
    <WorkspaceShell title="Math lab">
      <div className="docs-grid">
        <div className="panel">
          <h2>Scratch pad → table</h2>
          <textarea value={scratch} onChange={(e) => setScratch(e.target.value)} />
          <p>
            Detected sum: <strong>{formatUsd(sum)}</strong> ({parsed.length}{' '}
            numbers)
          </p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              for (const p of parsed) {
                addLine({
                  flow: p.amount >= 0 ? 'expense' : 'income',
                  label: p.context.slice(0, 80),
                  amount: Math.abs(p.amount),
                  category: 'math-lab',
                  date: localIsoDate(),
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
