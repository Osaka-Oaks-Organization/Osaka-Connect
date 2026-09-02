'use client';

import { GoalsBoard } from '@/components/goals-board';
import { InsightsPanel } from '@/components/insights-panel';
import { SubscriptionList } from '@/components/subscription-list';
import { WorkspaceShell } from '@/components/ledger-ui';

export default function InsightsPage() {
  return (
    <WorkspaceShell
      title="Insights & goals"
      kicker="Runway insights fire from reconciled period totals. Goal contributions are detected from the ledger, not typed in."
    >
      <div className="panel">
        <InsightsPanel includeAccountFeed />
      </div>
      <div className="panel" style={{ marginTop: '1.5rem' }}>
        <h2>Detected subscriptions</h2>
        <SubscriptionList />
      </div>
      <div className="panel" style={{ marginTop: '1.5rem' }}>
        <h2>Savings goals</h2>
        <GoalsBoard />
      </div>
    </WorkspaceShell>
  );
}
