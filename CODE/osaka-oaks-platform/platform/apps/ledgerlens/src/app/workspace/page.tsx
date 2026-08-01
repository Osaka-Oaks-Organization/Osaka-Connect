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
import { TagFilterBar } from '@/components/hashtags';
import { filterLinesByTag } from '@/domain/tags';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';

function WorkspaceBody() {
  const { lines, activity, addLine, removeLine, hydrated } = useLedgerStore();
  const searchParams = useSearchParams();
  const tag = searchParams.get('tag');
  const visible = filterLinesByTag(lines, tag);

  return (
    <WorkspaceShell title="Track & forecast">
      {!hydrated ? <p className="muted">Loading ledger…</p> : null}
      <div className="panel" style={{ marginBottom: '1rem' }}>
        <TagFilterBar lines={lines} activeTag={tag} basePath="/workspace" />
      </div>
      <PeriodCards lines={visible} />
      <div className="panel" style={{ marginTop: '1.25rem' }}>
        <DtiPanel lines={visible} />
      </div>
      <div className="split-2">
        <div className="panel">
          <h2>Ledger table</h2>
          <AddLineForm onAdd={addLine} />
          <LineTable lines={visible} onRemove={removeLine} />
        </div>
        <div className="panel">
          <h2>Activity</h2>
          <ActivityFeed activity={activity} />
          <h3 style={{ marginTop: '1.5rem' }}>By category</h3>
          <CategoryBars lines={visible} />
        </div>
      </div>
    </WorkspaceShell>
  );
}

export default function WorkspacePage() {
  return (
    <Suspense
      fallback={
        <WorkspaceShell title="Track & forecast">
          <p className="muted">Loading…</p>
        </WorkspaceShell>
      }
    >
      <WorkspaceBody />
    </Suspense>
  );
}
