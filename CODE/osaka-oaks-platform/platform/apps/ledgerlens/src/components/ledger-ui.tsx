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
  AmountFrequency,
  BudgetPeriod,
  FinanceLine,
  MoneyFlow,
} from '@/domain/finance';
import {
  AMOUNT_FREQUENCIES,
  aggregateByCategory,
  debtToIncome,
  forecastNet,
  formatFrequency,
  formatUsd,
  periodTotals,
  toMonthlyAmount,
} from '@/domain/finance';
import { buildRouteTags } from '@/domain/tags';
import { LineHashtags } from '@/components/hashtags';
import {
  clearClientPersistedData,
  isAuthenticatedStatus,
} from '@/lib/client-persist';
import { useSession } from 'next-auth/react';

function uid(): string {
  return crypto.randomUUID();
}

type ApiLedgerEntry = {
  id: string;
  flow: MoneyFlow;
  label: string;
  category: string;
  amount: string | number;
  date: string;
  source?: FinanceLine['source'];
  metadata?: {
    frequency?: AmountFrequency;
    tags?: string[];
    sourceDoc?: string;
    [key: string]: unknown;
  };
};

function entryToLine(entry: ApiLedgerEntry): FinanceLine {
  return {
    id: entry.id,
    flow: entry.flow,
    label: entry.label,
    category: entry.category,
    amount: Number(entry.amount),
    date: entry.date,
    source: entry.source ?? 'manual',
    frequency: entry.metadata?.frequency ?? 'monthly',
    tags: entry.metadata?.tags ?? [],
    sourceDoc: entry.metadata?.sourceDoc,
    metadata: entry.metadata,
  };
}

export function useLedgerStore() {
  const { status } = useSession();
  const canPersist = isAuthenticatedStatus(status);
  const [lines, setLines] = useState<FinanceLine[]>([]);
  const [activity, setActivity] = useState<ActivityEvent[]>([]);
  // Start settled at empty/zero; auth fetch replaces with server rows when ready.
  const [hydrated, setHydrated] = useState(true);

  useEffect(() => {
    if (status === 'loading') return;

    let cancelled = false;
    // Always drop deprecated browser caches — server owns ledger state.
    clearClientPersistedData();

    if (!canPersist) {
      setLines([]);
      setActivity([]);
      setHydrated(true);
      return () => {
        cancelled = true;
      };
    }

    void (async () => {
      try {
        const res = await fetch('/api/ledger', { cache: 'no-store' });
        if (cancelled) return;
        if (!res.ok) {
          setLines([]);
          setActivity([]);
        } else {
          const data = (await res.json()) as {
            entries?: ApiLedgerEntry[];
          };
          setLines((data.entries ?? []).map(entryToLine));
          setActivity([]);
        }
      } catch {
        if (cancelled) return;
        setLines([]);
        setActivity([]);
      } finally {
        if (!cancelled) setHydrated(true);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [status, canPersist]);

  const log = useCallback(
    (kind: string, summary: string) => {
      if (!canPersist) return;
      setActivity((a) => [
        { id: uid(), at: new Date().toISOString(), kind, summary },
        ...a,
      ]);
    },
    [canPersist],
  );

  const addLine = useCallback(
    (partial: Omit<FinanceLine, 'id'>) => {
      if (!canPersist) return null;
      const tags = buildRouteTags({
        flow: partial.flow,
        category: partial.category,
        source: partial.source,
        sourceDoc: partial.sourceDoc,
        tags: partial.tags,
      });
      const optimistic: FinanceLine = {
        ...partial,
        id: uid(),
        tags,
        sourceDoc: partial.sourceDoc,
      };
      setLines((prev) => [optimistic, ...prev]);
      log(
        'entry',
        `${partial.flow} ${partial.label} ${partial.amount} ${tags.map((t) => `#${t}`).join(' ')}`,
      );

      void (async () => {
        try {
          const res = await fetch('/api/ledger', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
              flow: partial.flow,
              label: partial.label,
              category: partial.category,
              amount: partial.amount,
              date: partial.date,
              source: partial.source ?? 'manual',
              metadata: {
                ...(partial.metadata ?? {}),
                frequency: partial.frequency ?? 'monthly',
                tags,
                sourceDoc: partial.sourceDoc,
              },
            }),
          });
          if (!res.ok) {
            setLines((prev) => prev.filter((l) => l.id !== optimistic.id));
            return;
          }
          const data = (await res.json()) as { entry?: ApiLedgerEntry };
          if (data.entry) {
            const saved = entryToLine(data.entry);
            setLines((prev) =>
              prev.map((l) => (l.id === optimistic.id ? saved : l)),
            );
          }
        } catch {
          setLines((prev) => prev.filter((l) => l.id !== optimistic.id));
        }
      })();

      return optimistic;
    },
    [log, canPersist],
  );

  const removeLine = useCallback(
    (id: string) => {
      if (!canPersist) return;
      setLines((prev) => prev.filter((l) => l.id !== id));
      log('delete', `Removed ${id.slice(0, 8)}`);
      void fetch(`/api/ledger/${id}`, { method: 'DELETE' });
    },
    [log, canPersist],
  );

  const clearAll = useCallback(() => {
    if (!canPersist) return;
    const ids = lines.map((l) => l.id);
    setLines([]);
    log('clear', 'Cleared all lines');
    ids.forEach((id) => {
      void fetch(`/api/ledger/${id}`, { method: 'DELETE' });
    });
  }, [log, canPersist, lines]);

  const clearActivity = useCallback(() => {
    if (!canPersist) return;
    setActivity([]);
  }, [canPersist]);

  const reloadLines = useCallback(async () => {
    if (!canPersist) return;
    try {
      const res = await fetch('/api/ledger', { cache: 'no-store' });
      if (!res.ok) return;
      const data = (await res.json()) as { entries?: ApiLedgerEntry[] };
      setLines((data.entries ?? []).map(entryToLine));
    } catch {
      /* keep current */
    }
  }, [canPersist]);

  return {
    lines,
    activity,
    hydrated,
    canPersist,
    addLine,
    removeLine,
    clearAll,
    clearActivity,
    reloadLines,
    log,
  };
}

/** @deprecated Marketing/app dual nav — root layout uses GlobalNav only. */
export function SiteNav() {
  return null;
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
      <main className="workspace pb-16 lg:pb-0">
        {title ? <h1 className="workspace-title">{title}</h1> : null}
        {children}
      </main>
    </div>
  );
}

export function PeriodCards({ lines }: { lines: FinanceLine[] }) {
  const { result, error } = useDecimalFinance(lines);
  const periods: BudgetPeriod[] = ['weekly', 'monthly', 'quarterly', 'yearly'];
  return (
    <div className="period-grid">
      {periods.map((p) => {
        const t = result?.periods[p];
        return (
          <article key={p} className="stat-block">
            <h3>{p}</h3>
            <p>
              <span>Income</span> {t ? formatDecimalUsd(t.income) : '—'}
            </p>
            <p>
              <span>Expense</span> {t ? formatDecimalUsd(t.expense) : '—'}
            </p>
            <p>
              <span>Debt</span> {t ? formatDecimalUsd(t.debt) : '—'}
            </p>
            <p className={!t || !t.net.startsWith('-') ? 'pos' : 'neg'}>
              <span>Net</span> {t ? formatDecimalUsd(t.net) : '—'}
            </p>
            {error ? <small className="neg">Calculation unavailable</small> : null}
          </article>
        );
      })}
    </div>
  );
}

export function DtiPanel({ lines }: { lines: FinanceLine[] }) {
  const { result, error } = useDecimalFinance(lines);
  return (
    <div className="dti-panel">
      <div>
        <h3>Debt-to-income</h3>
        <p className="big-num">{result?.debtToIncomePct == null ? '—' : `${result.debtToIncomePct}%`}</p>
        <p className="muted">Monthly debt payments ÷ monthly income</p>
      </div>
      <div>
        <h3>90-day forecast</h3>
        <p className="big-num">{result ? formatDecimalUsd(result.forecast.projectedNet) : '—'}</p>
        <p className="muted">
          {result
            ? `${result.forecast.days}-day projection using unrounded Decimal math`
            : error ?? 'Calculating with Python Decimal…'}
        </p>
        {error ? (
          <p className="muted" style={{ fontSize: '0.8rem' }}>
            Using local fallback — {error}
          </p>
        ) : (
          <p className="muted" style={{ fontSize: '0.8rem' }}>
            Engine: Python Decimal
          </p>
        )}
      </div>
    </div>
  );
}

type DecimalPeriod = { income: string; expense: string; debt: string; net: string };
type DecimalFinanceResult = {
  basis: 'monthly';
  periods: Record<BudgetPeriod, DecimalPeriod>;
  debtToIncomePct: string | null;
  forecast: { days: number; averageDailyNet: string; projectedNet: string };
};

function useDecimalFinance(lines: FinanceLine[]) {
  const [result, setResult] = useState<DecimalFinanceResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const payload = useMemo(
    () =>
      lines.map(({ id, flow, amount, frequency, date, label, category }) => ({
        id,
        flow,
        amount: Number(amount).toFixed(2),
        frequency: frequency ?? 'monthly',
        date,
        label,
        category,
      })),
    [lines],
  );

  useEffect(() => {
    const controller = new AbortController();
    setError(null);

    // Local fallback while Python responds (or if offline)
    const localPeriods = {
      weekly: periodTotals(lines, 'weekly'),
      monthly: periodTotals(lines, 'monthly'),
      quarterly: periodTotals(lines, 'quarterly'),
      yearly: periodTotals(lines, 'yearly'),
    };
    const localForecast = forecastNet(lines, 90);
    const localDti = debtToIncome(lines);
    const toPeriod = (t: { income: number; expense: number; debt: number; net: number }) => ({
      income: t.income.toFixed(2),
      expense: t.expense.toFixed(2),
      debt: t.debt.toFixed(2),
      net: t.net.toFixed(2),
    });
    setResult({
      basis: 'monthly',
      periods: {
        weekly: toPeriod(localPeriods.weekly),
        monthly: toPeriod(localPeriods.monthly),
        quarterly: toPeriod(localPeriods.quarterly),
        yearly: toPeriod(localPeriods.yearly),
      },
      debtToIncomePct:
        localDti == null ? null : (localDti * 100).toFixed(2),
      forecast: {
        days: 90,
        averageDailyNet: localForecast.avgDailyNet.toFixed(2),
        projectedNet: localForecast.projected.toFixed(2),
      },
    });

    fetch('/api/calculate', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ lines: payload, horizonDays: 90 }),
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) {
          const err = await response.json().catch(() => ({}));
          throw new Error(err.error ?? `Calculation failed (${response.status})`);
        }
        return response.json() as Promise<DecimalFinanceResult>;
      })
      .then(setResult)
      .catch((reason: unknown) => {
        if (reason instanceof DOMException && reason.name === 'AbortError') return;
        setError(reason instanceof Error ? reason.message : 'Calculation failed');
      });
    return () => controller.abort();
  }, [payload, lines]);

  return { result, error };
}

/** Formats an exact backend decimal string without performing JS arithmetic. */
function formatDecimalUsd(value: string): string {
  const negative = value.startsWith('-');
  const unsigned = negative ? value.slice(1) : value;
  const [whole, fraction = '00'] = unsigned.split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${negative ? '-' : ''}$${grouped}.${fraction.padEnd(2, '0').slice(0, 2)}`;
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
            <th>Frequency</th>
            <th>Monthly eq.</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {lines.length === 0 ? (
            <tr>
              <td colSpan={8} className="muted">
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
                <td>
                  <div>{l.category}</div>
                  <LineHashtags line={l} />
                </td>
                <td>{formatUsd(l.amount)}</td>
                <td>{formatFrequency(l.frequency ?? 'monthly')}</td>
                <td>
                  {formatUsd(toMonthlyAmount(l.amount, l.frequency ?? 'monthly'))}
                </td>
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

/** @deprecated Prefer LineHashtags from @/components/hashtags */
export function RouteTags({ line }: { line: FinanceLine }) {
  return <LineHashtags line={line} />;
}

export function AddLineForm({
  onAdd,
}: {
  onAdd: (line: Omit<FinanceLine, 'id'>) => void;
}) {
  const [flow, setFlow] = useState<MoneyFlow>('expense');
  const [frequency, setFrequency] = useState<AmountFrequency>('monthly');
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
          frequency,
          label,
          amount: Math.abs(n),
          category,
          date: new Date().toISOString().slice(0, 10),
          source: 'manual',
          tags: ['manual', 'workspace', flow, category],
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
      <select
        value={frequency}
        onChange={(e) => setFrequency(e.target.value as AmountFrequency)}
        aria-label="Amount frequency"
      >
        {AMOUNT_FREQUENCIES.map((f) => (
          <option key={f} value={f}>
            {formatFrequency(f)}
          </option>
        ))}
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
