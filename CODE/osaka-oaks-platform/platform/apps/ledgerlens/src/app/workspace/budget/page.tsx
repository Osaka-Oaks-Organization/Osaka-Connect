'use client';

import {
  CategoryBars,
  DtiPanel,
  LineTable,
  PeriodCards,
  WorkspaceShell,
  useLedgerStore,
} from '@/components/ledger-ui';

export default function BudgetPage() {
  const { lines } = useLedgerStore();
  return (
    <WorkspaceShell title="Budget — week to year">
      <p className="muted" style={{ marginTop: '-0.75rem', marginBottom: '1.25rem' }}>
        Totals roll from your tracked lines for weekly, monthly, quarterly, and
        yearly windows. Forecast uses the last ~30 days of net cash flow.
      </p>
      <PeriodCards lines={lines} />
      <div className="panel" style={{ marginTop: '1.25rem' }}>
        <DtiPanel lines={lines} />
      </div>
      <div className="split-2">
        <div className="panel">
          <h2>All lines</h2>
          <LineTable lines={lines} />
        </div>
        <div className="panel">
          <h2>Category mix</h2>
          <CategoryBars lines={lines} />
        </div>
      </div>
    </WorkspaceShell>
  );
}
