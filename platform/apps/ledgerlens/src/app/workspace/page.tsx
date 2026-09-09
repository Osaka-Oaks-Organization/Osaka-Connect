'use client';

import { useMemo, useState } from 'react';
import {
  ActivityFeed,
  AddLineForm,
  CategoryBars,
  DtiPanel,
  FlowFilter,
  LineDetail,
  LineTable,
  PeriodCards,
  WorkspaceShell,
  useLedgerStore,
} from '@/components/ledger-ui';
import { InsightsPanel } from '@/components/insights-panel';
import {
  filterLinesByPeriod,
  type BudgetPeriod,
  type MoneyFlow,
} from '@/domain/finance';

type PeriodSel = BudgetPeriod | 'all';
type FlowSel = MoneyFlow | 'all';

export default function WorkspacePage() {
  const {
    lines,
    activity,
    addLine,
    updateLine,
    removeLine,
    tidyOcrLabels,
    hydrated,
    syncState,
  } = useLedgerStore();
  const [period, setPeriod] = useState<PeriodSel>('all');
  const [flow, setFlow] = useState<FlowSel>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [showActivity, setShowActivity] = useState(false);

  const visible = useMemo(() => {
    let next = period === 'all' ? lines : filterLinesByPeriod(lines, period);
    if (flow !== 'all') next = next.filter((line) => line.flow === flow);
    const q = query.trim().toLowerCase();
    if (q) {
      next = next.filter(
        (line) =>
          line.label.toLowerCase().includes(q) ||
          line.category.toLowerCase().includes(q) ||
          (line.vendor ?? '').toLowerCase().includes(q) ||
          (line.tags ?? []).some((tag) => tag.includes(q.replace(/^#/, ''))),
      );
    }
    return next;
  }, [lines, period, flow, query]);

  const selected =
    lines.find((line) => line.id === selectedId) ??
    visible.find((line) => line.id === selectedId) ??
    null;

  const messyCount = lines.filter(
    (line) => line.label.length > 36 || /\$[\d,]+\.\d{2}.+\$/.test(line.label),
  ).length;

  return (
    <WorkspaceShell
      title="Track & forecast"
      kicker="Set each line to daily, bi-weekly, or monthly so week-to-year totals convert. Net is income minus expenses minus debt."
    >
      {!hydrated ? <p className="muted">Loading ledger…</p> : null}
      <PeriodCards lines={lines} selected={period} onSelect={setPeriod} />
      <div className="panel" style={{ marginTop: '1.25rem' }}>
        <DtiPanel lines={lines} />
      </div>
      <div className="panel" style={{ marginTop: '1.25rem' }}>
        <InsightsPanel />
      </div>
      <div className={`workspace-split${selected ? ' has-detail' : ''}`}>
        <div className="panel">
          <div className="ledger-toolbar">
            <div>
              <h2>Ledger</h2>
              <p className="muted">
                {visible.length} of {lines.length} lines
                {syncState === 'server' ? ' · saved to account' : ' · saved on this device'}
              </p>
            </div>
            <input
              className="ledger-search"
              placeholder="Search name, vendor, or #tag"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label="Search ledger names"
            />
          </div>
          <FlowFilter value={flow} onChange={setFlow} />
          {messyCount > 0 ? (
            <div className="ledger-tidy">
              <span className="muted">
                {messyCount} OCR name{messyCount === 1 ? '' : 's'} look noisy.
              </span>
              <button type="button" className="linkish" onClick={tidyOcrLabels}>
                Clean names
              </button>
            </div>
          ) : null}
          <AddLineForm onAdd={addLine} />
          <LineTable
            lines={visible}
            onRemove={(id) => {
              removeLine(id);
              if (selectedId === id) setSelectedId(null);
            }}
            onUpdate={updateLine}
            selectedId={selectedId}
            onSelect={(id) => setSelectedId((current) => (current === id ? null : id))}
          />
        </div>
        <div className="panel workspace-side">
          {selected ? (
            <LineDetail
              line={selected}
              onUpdate={updateLine}
              onClose={() => setSelectedId(null)}
              onRemove={removeLine}
            />
          ) : (
            <>
              <h2>This view</h2>
              <p className="muted">
                {period === 'all' ? 'All dates' : period} ·{' '}
                {flow === 'all' ? 'all flows' : flow}. Select a row to edit the
                saved name.
              </p>
              <h3>By category</h3>
              <CategoryBars lines={visible.length ? visible : lines} />
              <button
                type="button"
                className="linkish activity-toggle"
                onClick={() => setShowActivity((open) => !open)}
              >
                {showActivity ? 'Hide activity' : 'Show activity'}
              </button>
              {showActivity ? <ActivityFeed activity={activity} /> : null}
            </>
          )}
        </div>
      </div>
    </WorkspaceShell>
  );
}
