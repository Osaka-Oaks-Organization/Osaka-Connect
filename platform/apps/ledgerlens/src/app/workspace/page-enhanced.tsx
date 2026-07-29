'use client';

import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  FileText,
  PieChart,
  Activity,
  AlertCircle,
  Plus,
} from 'lucide-react';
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
import { ClearDataDialog } from '@/components/clear-data-dialog';
import { formatUsd, sumByFlow } from '@/domain/finance';

export default function WorkspacePageEnhanced() {
  const { lines, activity, addLine, removeLine, clearAll, hydrated } = useLedgerStore();

  const stats = {
    totalIncome: sumByFlow(lines, 'income'),
    totalExpense: sumByFlow(lines, 'expense'),
    totalDebt: sumByFlow(lines, 'debt'),
    netCash: sumByFlow(lines, 'income') - sumByFlow(lines, 'expense'),
    entryCount: lines.length,
  };

  return (
    <WorkspaceShell title="Dashboard">
      {!hydrated ? (
        <div className="panel">
          <p className="muted">Loading workspace...</p>
        </div>
      ) : null}

      {/* Quick Stats Overview */}
      <div className="stats-overview" style={{ marginBottom: '1.5rem' }}>
        <div className="stat-card panel" style={{ padding: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
            <div
              style={{
                padding: '0.5rem',
                borderRadius: '8px',
                backgroundColor: 'var(--income-bg)',
              }}
            >
              <TrendingUp size={20} style={{ color: 'var(--mint-dim)' }} />
            </div>
            <div style={{ flex: 1 }}>
              <p className="muted" style={{ margin: 0, fontSize: '0.85rem' }}>
                Total Income
              </p>
              <p
                style={{
                  margin: 0,
                  fontSize: '1.5rem',
                  fontWeight: 'bold',
                  fontFamily: 'var(--font-display)',
                }}
              >
                {formatUsd(stats.totalIncome)}
              </p>
            </div>
          </div>
        </div>

        <div className="stat-card panel" style={{ padding: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
            <div
              style={{
                padding: '0.5rem',
                borderRadius: '8px',
                backgroundColor: 'var(--expense-bg)',
              }}
            >
              <TrendingDown size={20} style={{ color: 'var(--warn)' }} />
            </div>
            <div style={{ flex: 1 }}>
              <p className="muted" style={{ margin: 0, fontSize: '0.85rem' }}>
                Total Expense
              </p>
              <p
                style={{
                  margin: 0,
                  fontSize: '1.5rem',
                  fontWeight: 'bold',
                  fontFamily: 'var(--font-display)',
                }}
              >
                {formatUsd(stats.totalExpense)}
              </p>
            </div>
          </div>
        </div>

        <div className="stat-card panel" style={{ padding: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
            <div
              style={{
                padding: '0.5rem',
                borderRadius: '8px',
                backgroundColor: 'var(--debt-bg)',
              }}
            >
              <DollarSign size={20} style={{ color: 'var(--danger)' }} />
            </div>
            <div style={{ flex: 1 }}>
              <p className="muted" style={{ margin: 0, fontSize: '0.85rem' }}>
                Total Debt
              </p>
              <p
                style={{
                  margin: 0,
                  fontSize: '1.5rem',
                  fontWeight: 'bold',
                  fontFamily: 'var(--font-display)',
                }}
              >
                {formatUsd(stats.totalDebt)}
              </p>
            </div>
          </div>
        </div>

        <div className="stat-card panel" style={{ padding: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
            <div
              style={{
                padding: '0.5rem',
                borderRadius: '8px',
                backgroundColor: stats.netCash >= 0 ? 'var(--income-bg)' : 'var(--expense-bg)',
              }}
            >
              <Activity
                size={20}
                style={{ color: stats.netCash >= 0 ? 'var(--mint-dim)' : 'var(--warn)' }}
              />
            </div>
            <div style={{ flex: 1 }}>
              <p className="muted" style={{ margin: 0, fontSize: '0.85rem' }}>
                Net Cash Flow
              </p>
              <p
                style={{
                  margin: 0,
                  fontSize: '1.5rem',
                  fontWeight: 'bold',
                  fontFamily: 'var(--font-display)',
                  color: stats.netCash >= 0 ? 'var(--mint-dim)' : 'var(--danger)',
                }}
              >
                {formatUsd(stats.netCash)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      {lines.length === 0 && (
        <div className="panel" style={{ marginBottom: '1.5rem', textAlign: 'center', padding: '2rem' }}>
          <div
            style={{
              display: 'inline-flex',
              padding: '1rem',
              borderRadius: '50%',
              backgroundColor: 'var(--fog)',
              marginBottom: '1rem',
            }}
          >
            <FileText size={32} style={{ color: 'var(--ink)' }} />
          </div>
          <h3 style={{ margin: '0 0 0.5rem', fontFamily: 'var(--font-display)' }}>
            No entries yet
          </h3>
          <p className="muted" style={{ marginBottom: '1.5rem' }}>
            Start tracking your finances by adding entries manually or uploading documents
          </p>
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <a href="/workspace/documents" className="btn btn-primary">
              <FileText size={16} style={{ marginRight: '0.5rem' }} />
              Upload Document
            </a>
            <button
              type="button"
              onClick={() => {
                const form = document.getElementById('add-line-form');
                if (form) form.scrollIntoView({ behavior: 'smooth' });
              }}
              className="btn btn-ghost"
            >
              <Plus size={16} style={{ marginRight: '0.5rem' }} />
              Add Manually
            </button>
          </div>
        </div>
      )}

      {/* Period Cards */}
      <PeriodCards lines={lines} />

      {/* DTI Panel */}
      <div className="panel" style={{ marginTop: '1.25rem' }}>
        <DtiPanel lines={lines} />
      </div>

      {/* Main Content Grid */}
      <div className="split-2" style={{ marginTop: '1.25rem' }}>
        {/* Left: Ledger Table */}
        <div className="panel">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h2 style={{ margin: 0 }}>Ledger Entries</h2>
            {lines.length > 0 && (
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                <span className="muted" style={{ fontSize: '0.85rem' }}>
                  {stats.entryCount} {stats.entryCount === 1 ? 'entry' : 'entries'}
                </span>
                <ClearDataDialog
                  title="Clear All Ledger Entries?"
                  description={`This will permanently delete all ${stats.entryCount} entries from your ledger. This action cannot be undone.`}
                  itemCount={stats.entryCount}
                  onConfirm={clearAll}
                />
              </div>
            )}
          </div>

          <div id="add-line-form">
            <AddLineForm onAdd={addLine} />
          </div>

          {lines.length > 0 ? (
            <>
              <div style={{ marginTop: '1rem', marginBottom: '0.5rem' }}>
                <p className="muted" style={{ fontSize: '0.85rem', margin: 0 }}>
                  Recent entries (most recent first)
                </p>
              </div>
              <LineTable lines={lines} onRemove={removeLine} />
            </>
          ) : (
            <div
              style={{
                padding: '2rem',
                textAlign: 'center',
                border: '2px dashed var(--fog)',
                borderRadius: 'var(--radius)',
                marginTop: '1rem',
              }}
            >
              <p className="muted">No entries yet. Add your first entry above or upload a document.</p>
            </div>
          )}
        </div>

        {/* Right: Activity & Categories */}
        <div>
          {/* Activity Feed */}
          <div className="panel" style={{ marginBottom: '1.25rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h2 style={{ margin: 0 }}>Activity Log</h2>
              {activity.length > 0 && (
                <span className="muted" style={{ fontSize: '0.85rem' }}>
                  Last 12 events
                </span>
              )}
            </div>
            <ActivityFeed activity={activity} />
          </div>

          {/* Category Breakdown */}
          {lines.length > 0 && (
            <div className="panel">
              <h3 style={{ marginTop: 0 }}>By Category</h3>
              <CategoryBars lines={lines} />
            </div>
          )}

          {/* Quick Links */}
          <div className="panel" style={{ marginTop: '1.25rem' }}>
            <h3 style={{ marginTop: 0, marginBottom: '1rem' }}>Quick Links</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <a
                href="/workspace/documents"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  padding: '0.75rem',
                  borderRadius: 'var(--radius)',
                  border: '1px solid var(--fog)',
                  transition: 'background 0.2s',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = 'var(--fog)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = 'transparent';
                }}
              >
                <FileText size={18} />
                <div>
                  <p style={{ margin: 0, fontWeight: 500 }}>Upload Documents</p>
                  <p className="muted" style={{ margin: 0, fontSize: '0.8rem' }}>
                    OCR & extract amounts
                  </p>
                </div>
              </a>

              <a
                href="/workspace/budget"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  padding: '0.75rem',
                  borderRadius: 'var(--radius)',
                  border: '1px solid var(--fog)',
                  transition: 'background 0.2s',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = 'var(--fog)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = 'transparent';
                }}
              >
                <PieChart size={18} />
                <div>
                  <p style={{ margin: 0, fontWeight: 500 }}>Budget Planning</p>
                  <p className="muted" style={{ margin: 0, fontSize: '0.8rem' }}>
                    View budget breakdown
                  </p>
                </div>
              </a>

              <a
                href="/workspace/math"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  padding: '0.75rem',
                  borderRadius: 'var(--radius)',
                  border: '1px solid var(--fog)',
                  transition: 'background 0.2s',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = 'var(--fog)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = 'transparent';
                }}
              >
                <DollarSign size={18} />
                <div>
                  <p style={{ margin: 0, fontWeight: 500 }}>Math Lab</p>
                  <p className="muted" style={{ margin: 0, fontSize: '0.8rem' }}>
                    Advanced calculations
                  </p>
                </div>
              </a>
            </div>
          </div>
        </div>
      </div>
    </WorkspaceShell>
  );
}
