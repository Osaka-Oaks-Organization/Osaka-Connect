'use client';

import {
  ActivityFeed,
  AddLineForm,
  CategoryBars,
  DtiPanel,
  LineTable,
  PeriodCards,
  WorkspaceShell,
  useLedgerStore,
} from '@/components/ledger-ui';

export default function WorkspacePage() {
  const { lines, activity, addLine, removeLine, hydrated } = useLedgerStore();

  return (
    <WorkspaceShell title="Track & forecast">
      {!hydrated ? <p className="muted">Loading ledger…</p> : null}
      <PeriodCards lines={lines} />
      <div className="panel" style={{ marginTop: '1.25rem' }}>
        <DtiPanel lines={lines} />
      </div>
      <div className="split-2">
        <div className="panel">
          <h2>Ledger table</h2>
          <AddLineForm onAdd={addLine} />
          <LineTable lines={lines} onRemove={removeLine} />
        </div>
        <div className="panel">
          <h2>Activity</h2>
          <ActivityFeed activity={activity} />
          <h3 style={{ marginTop: '1.5rem' }}>By category</h3>
          <CategoryBars lines={lines} />
        </div>
      </div>
    </WorkspaceShell>
  );
}
