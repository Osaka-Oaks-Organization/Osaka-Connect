'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type {
  ActivityEvent,
  BudgetPeriod,
  FinanceLine,
  MoneyFlow,
} from '@/domain/finance';
import {
  aggregateByCategory,
  debtToIncome,
  forecastNet,
  formatPct,
  formatUsd,
  periodTotals,
} from '@/domain/finance';

const LINES_KEY = 'ledgerlens.lines.v1';
const ACTIVITY_KEY = 'ledgerlens.activity.v1';

function uid(): string {
  return crypto.randomUUID();
}

function loadJson<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function useLedgerStore() {
  const [lines, setLines] = useState<FinanceLine[]>([]);
  const [activity, setActivity] = useState<ActivityEvent[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setLines(loadJson(LINES_KEY, []));
    setActivity(loadJson(ACTIVITY_KEY, []));
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(LINES_KEY, JSON.stringify(lines));
  }, [lines, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(ACTIVITY_KEY, JSON.stringify(activity.slice(0, 200)));
  }, [activity, hydrated]);

  const log = useCallback((kind: string, summary: string) => {
    setActivity((a) => [
      { id: uid(), at: new Date().toISOString(), kind, summary },
      ...a,
    ]);
  }, []);

  const addLine = useCallback(
    (partial: Omit<FinanceLine, 'id'>) => {
      const line: FinanceLine = { ...partial, id: uid() };
      setLines((prev) => [line, ...prev]);
      log('entry', `${partial.flow} ${partial.label} ${partial.amount}`);
      return line;
    },
    [log],
  );

  const removeLine = useCallback(
    (id: string) => {
      setLines((prev) => prev.filter((l) => l.id !== id));
      log('delete', `Removed ${id.slice(0, 8)}`);
    },
    [log],
  );

  const clearAll = useCallback(() => {
    setLines([]);
    log('clear', 'Cleared all lines');
  }, [log]);

  const clearActivity = useCallback(() => {
    setActivity([]);
  }, []);

  return { lines, activity, hydrated, addLine, removeLine, clearAll, clearActivity, log };
}

export function SiteNav() {
  return (
    <header className="nav">
      <a className="brand" href="/">
        Ledger<span>Lens</span>
      </a>
      <nav className="nav-links">
        <a href="/#products">Products</a>
        <a href="/workspace">Track</a>
        <a href="/workspace/documents">Documents</a>
        <a href="/workspace/budget">Budget</a>
        <a href="/workspace/math">Math lab</a>
        <a href="/workspace/credit">Credit</a>
        <a href="/workspace/disputes">Disputes</a>
      </nav>
      <a className="btn btn-primary" href="/workspace">
        Open workspace
      </a>
    </header>
  );
}

export function WorkspaceShell({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="shell">
      <SiteNav />
      <main className="workspace">
        <h1 className="workspace-title">{title}</h1>
        {children}
      </main>
    </div>
  );
}

export function PeriodCards({ lines }: { lines: FinanceLine[] }) {
  const periods: BudgetPeriod[] = ['weekly', 'monthly', 'quarterly', 'yearly'];
  return (
    <div className="period-grid">
      {periods.map((p) => {
        const t = periodTotals(lines, p);
        return (
          <article key={p} className="stat-block">
            <h3>{p}</h3>
            <p>
              <span>Income</span> {formatUsd(t.income)}
            </p>
            <p>
              <span>Expense</span> {formatUsd(t.expense)}
            </p>
            <p>
              <span>Debt</span> {formatUsd(t.debt)}
            </p>
            <p className={t.net >= 0 ? 'pos' : 'neg'}>
              <span>Net</span> {formatUsd(t.net)}
            </p>
          </article>
        );
      })}
    </div>
  );
}

export function DtiPanel({ lines }: { lines: FinanceLine[] }) {
  const dti = debtToIncome(lines);
  const forecast = forecastNet(lines, 90);
  return (
    <div className="dti-panel">
      <div>
        <h3>Debt-to-income</h3>
        <p className="big-num">{formatPct(dti)}</p>
        <p className="muted">Debt ÷ income (all recorded debt vs income)</p>
      </div>
      <div>
        <h3>90-day forecast</h3>
        <p className="big-num">{formatUsd(forecast.projected)}</p>
        <p className="muted">
          Avg daily net {formatUsd(forecast.avgDailyNet)} × 90
        </p>
      </div>
    </div>
  );
}

export function LineTable({
  lines,
  onRemove,
}: {
  lines: FinanceLine[];
  onRemove?: (id: string) => void;
}) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Date</th>
            <th>Flow</th>
            <th>Label</th>
            <th>Category</th>
            <th>Amount</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {lines.length === 0 ? (
            <tr>
              <td colSpan={6} className="muted">
                No lines yet — add manually or from OCR.
              </td>
            </tr>
          ) : (
            lines.map((l) => (
              <tr key={l.id}>
                <td>{l.date.slice(0, 10)}</td>
                <td>
                  <span className={`pill ${l.flow}`}>{l.flow}</span>
                </td>
                <td>{l.label}</td>
                <td>{l.category}</td>
                <td>{formatUsd(l.amount)}</td>
                <td>
                  {onRemove ? (
                    <button
                      type="button"
                      className="linkish"
                      onClick={() => onRemove(l.id)}
                    >
                      Remove
                    </button>
                  ) : null}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

export function AddLineForm({
  onAdd,
}: {
  onAdd: (line: Omit<FinanceLine, 'id'>) => void;
}) {
  const [flow, setFlow] = useState<MoneyFlow>('expense');
  const [label, setLabel] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('general');

  return (
    <form
      className="add-form"
      onSubmit={(e) => {
        e.preventDefault();
        const n = Number(amount);
        if (!label || !Number.isFinite(n)) return;
        onAdd({
          flow,
          label,
          amount: Math.abs(n),
          category,
          date: new Date().toISOString().slice(0, 10),
          source: 'manual',
        });
        setLabel('');
        setAmount('');
      }}
    >
      <select value={flow} onChange={(e) => setFlow(e.target.value as MoneyFlow)}>
        <option value="income">Income</option>
        <option value="expense">Expense</option>
        <option value="debt">Debt</option>
      </select>
      <input
        placeholder="Label"
        value={label}
        onChange={(e) => setLabel(e.target.value)}
      />
      <input
        placeholder="Category"
        value={category}
        onChange={(e) => setCategory(e.target.value)}
      />
      <input
        placeholder="Amount"
        inputMode="decimal"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
      />
      <button type="submit" className="btn btn-primary">
        Add to table
      </button>
    </form>
  );
}

export function ActivityFeed({ activity }: { activity: ActivityEvent[] }) {
  return (
    <ul className="activity">
      {activity.slice(0, 12).map((a) => (
        <li key={a.id}>
          <time>{new Date(a.at).toLocaleString()}</time>
          <strong>{a.kind}</strong>
          <span>{a.summary}</span>
        </li>
      ))}
      {activity.length === 0 ? (
        <li className="muted">Activity will appear as you upload and edit.</li>
      ) : null}
    </ul>
  );
}

export function CategoryBars({ lines }: { lines: FinanceLine[] }) {
  const agg = useMemo(() => aggregateByCategory(lines), [lines]);
  const entries = Object.entries(agg).sort((a, b) => b[1] - a[1]);
  const max = entries[0]?.[1] ?? 1;
  return (
    <div className="bars">
      {entries.slice(0, 10).map(([k, v]) => (
        <div key={k} className="bar-row">
          <span>{k}</span>
          <div className="bar-track">
            <div style={{ width: `${(v / max) * 100}%` }} />
          </div>
          <em>{formatUsd(v)}</em>
        </div>
      ))}
    </div>
  );
}
