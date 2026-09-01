'use client';

import {
  AddLineForm,
  CategoryBars,
  DtiPanel,
  LineTable,
  PeriodCards,
  WorkspaceShell,
  useLedgerStore,
} from '@/components/ledger-ui';

export default function BudgetPage() {
  const { lines, addLine, updateLine } = useLedgerStore();
  return (
    <WorkspaceShell title="Budget — week to year">
      <p className="muted" style={{ marginTop: '-0.75rem', marginBottom: '1.25rem' }}>
        Mark each income, expense, or debt as daily, bi-weekly, or monthly. Totals
        convert to the week/month/quarter/year cards: daily × 30, bi-weekly ×
        26 ÷ 12, monthly as entered.
      </p>
      <PeriodCards lines={lines} />
      <div className="panel" style={{ marginTop: '1.25rem' }}>
        <DtiPanel lines={lines} />
      </div>
      <div className="split-2">
        <div className="panel">
          <h2>All lines</h2>
          <AddLineForm onAdd={addLine} />
          <LineTable lines={lines} onUpdate={updateLine} />
        </div>
        <div className="panel">
          <h2>Category mix</h2>
          <CategoryBars lines={lines} />
        </div>
      </div>
    </WorkspaceShell>
  );
}
