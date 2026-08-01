import { useState } from 'react';
import type { AmountHit } from '@/domain/pdf-amounts';
import { formatUsd, type MoneyFlow } from '@/domain/finance';

interface DocumentMetadata {
  filename: string;
  company?: string;
  accountNumber?: string;
  statementDate?: string;
  totalBalance?: number;
  previousBalance?: number;
  newCharges?: number;
}

interface DocumentReviewPanelProps {
  metadata: DocumentMetadata;
  amounts: Array<AmountHit & { originalIndex: number }>;
  onAdd: (index: number, updates: Partial<AmountHit>) => void;
  onDismiss: (index: number) => void;
  onUpdateMetadata: (updates: Partial<DocumentMetadata>) => void;
}

export function DocumentReviewPanel({
  metadata,
  amounts,
  onAdd,
  onDismiss,
  onUpdateMetadata,
}: DocumentReviewPanelProps) {
  const [editingMetadata, setEditingMetadata] = useState(false);
  const [localMetadata, setLocalMetadata] = useState(metadata);

  const saveMetadata = () => {
    onUpdateMetadata(localMetadata);
    setEditingMetadata(false);
  };

  // Group amounts by flow
  const grouped = {
    income: amounts.filter((a) => a.suggestedFlow === 'income'),
    expense: amounts.filter((a) => a.suggestedFlow === 'expense'),
    debt: amounts.filter((a) => a.suggestedFlow === 'debt'),
    unknown: amounts.filter((a) => !a.suggestedFlow),
  };

  return (
    <div className="document-review-panel">
      {/* Document Header Card */}
      <div className="document-header-card">
        <div className="card-header">
          <h2>📄 {metadata.filename}</h2>
          <button
            type="button"
            className="btn-icon"
            onClick={() => setEditingMetadata(!editingMetadata)}
            title="Edit document info"
          >
            ✏️
          </button>
        </div>

        {editingMetadata ? (
          <div className="metadata-editor">
            <label>
              Company/Creditor
              <input
                type="text"
                value={localMetadata.company || ''}
                onChange={(e) =>
                  setLocalMetadata({ ...localMetadata, company: e.target.value })
                }
                placeholder="e.g., Chase Bank, Verizon"
              />
            </label>

            <label>
              Account Number (last 4)
              <input
                type="text"
                value={localMetadata.accountNumber || ''}
                onChange={(e) =>
                  setLocalMetadata({ ...localMetadata, accountNumber: e.target.value })
                }
                placeholder="e.g., ****1234"
              />
            </label>

            <label>
              Statement Date
              <input
                type="date"
                value={localMetadata.statementDate || ''}
                onChange={(e) =>
                  setLocalMetadata({ ...localMetadata, statementDate: e.target.value })
                }
              />
            </label>

            <div className="button-row">
              <button type="button" className="btn btn-primary" onClick={saveMetadata}>
                Save
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  setLocalMetadata(metadata);
                  setEditingMetadata(false);
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <dl className="metadata-grid">
            {metadata.company && (
              <>
                <dt>Company</dt>
                <dd>{metadata.company}</dd>
              </>
            )}
            {metadata.accountNumber && (
              <>
                <dt>Account</dt>
                <dd>{metadata.accountNumber}</dd>
              </>
            )}
            {metadata.statementDate && (
              <>
                <dt>Statement Date</dt>
                <dd>{new Date(metadata.statementDate).toLocaleDateString()}</dd>
              </>
            )}
            {metadata.totalBalance !== undefined && (
              <>
                <dt>Total Balance</dt>
                <dd className="amount-large">{formatUsd(metadata.totalBalance)}</dd>
              </>
            )}
          </dl>
        )}
      </div>

      {/* Transaction Groups */}
      {grouped.debt.length > 0 && (
        <TransactionGroup
          title="💳 Debt & Balances"
          color="debt"
          items={grouped.debt}
          onAdd={onAdd}
          onDismiss={onDismiss}
        />
      )}

      {grouped.income.length > 0 && (
        <TransactionGroup
          title="💰 Income"
          color="income"
          items={grouped.income}
          onAdd={onAdd}
          onDismiss={onDismiss}
        />
      )}

      {grouped.expense.length > 0 && (
        <TransactionGroup
          title="💸 Expenses"
          color="expense"
          items={grouped.expense}
          onAdd={onAdd}
          onDismiss={onDismiss}
        />
      )}

      {grouped.unknown.length > 0 && (
        <TransactionGroup
          title="❓ Needs Review"
          color="unknown"
          items={grouped.unknown}
          onAdd={onAdd}
          onDismiss={onDismiss}
        />
      )}
    </div>
  );
}

interface TransactionGroupProps {
  title: string;
  color: 'debt' | 'income' | 'expense' | 'unknown';
  items: Array<AmountHit & { originalIndex: number }>;
  onAdd: (index: number, updates: Partial<AmountHit>) => void;
  onDismiss: (index: number) => void;
}

function TransactionGroup({
  title,
  color,
  items,
  onAdd,
  onDismiss,
}: TransactionGroupProps) {
  return (
    <section className={`transaction-group transaction-group-${color}`}>
      <h3>
        {title} <span className="count">({items.length})</span>
      </h3>

      <div className="transaction-cards">
        {items.map((item) => (
          <TransactionCard
            key={item.originalIndex}
            item={item}
            onAdd={onAdd}
            onDismiss={onDismiss}
          />
        ))}
      </div>
    </section>
  );
}

interface TransactionCardProps {
  item: AmountHit & { originalIndex: number };
  onAdd: (index: number, updates: Partial<AmountHit>) => void;
  onDismiss: (index: number) => void;
}

function TransactionCard({ item, onAdd, onDismiss }: TransactionCardProps) {
  const [editing, setEditing] = useState(false);
  const [label, setLabel] = useState(item.label || '');
  const [flow, setFlow] = useState<MoneyFlow | 'unknown'>(
    item.suggestedFlow || 'unknown',
  );

  const saveEdits = () => {
    onAdd(item.originalIndex, {
      label,
      suggestedFlow: flow === 'unknown' ? null : flow,
    });
    setEditing(false);
  };

  return (
    <div className="transaction-card">
      <div className="card-header">
        <span className={`amount amount-${item.amount >= 0 ? 'positive' : 'negative'}`}>
          {formatUsd(Math.abs(item.amount))}
        </span>
        <div className="card-actions">
          {!editing && (
            <button
              type="button"
              className="btn-icon"
              onClick={() => setEditing(true)}
              title="Edit"
            >
              ✏️
            </button>
          )}
          <button
            type="button"
            className="btn-icon btn-danger"
            onClick={() => onDismiss(item.originalIndex)}
            title="Dismiss"
          >
            ✖
          </button>
        </div>
      </div>

      {editing ? (
        <div className="card-editor">
          <label>
            Description
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="e.g., Monthly payment, Purchase at..."
            />
          </label>

          <label>
            Type
            <select
              value={flow}
              onChange={(e) =>
                setFlow(e.target.value as MoneyFlow | 'unknown')
              }
            >
              <option value="income">Income</option>
              <option value="expense">Expense</option>
              <option value="debt">Debt/Balance</option>
              <option value="unknown">Unknown</option>
            </select>
          </label>

          <div className="button-row">
            <button type="button" className="btn btn-sm btn-primary" onClick={saveEdits}>
              Save
            </button>
            <button
              type="button"
              className="btn btn-sm btn-ghost"
              onClick={() => {
                setLabel(item.label || '');
                setFlow(item.suggestedFlow || 'unknown');
                setEditing(false);
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="card-label">{item.label || 'No description'}</div>
          {item.context && (
            <div className="card-context" title={item.context}>
              "{item.context.slice(0, 80)}..."
            </div>
          )}
          {item.sourceDoc && (
            <div className="card-source">📄 {item.sourceDoc}</div>
          )}
          <button
            type="button"
            className="btn btn-sm btn-primary"
            onClick={() => onAdd(item.originalIndex, {})}
            style={{ marginTop: '0.5rem', width: '100%' }}
          >
            ➕ Add to Ledger
          </button>
        </>
      )}

      {item.confidence !== undefined && (
        <div className={`confidence confidence-${Math.round(item.confidence * 10)}`}>
          {Math.round(item.confidence * 100)}% confidence
        </div>
      )}
    </div>
  );
}
