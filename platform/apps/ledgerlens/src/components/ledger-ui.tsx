'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import type {
  ActivityEvent,
  BudgetPeriod,
  FinanceLine,
  MoneyFlow,
  PayCadence,
} from '@/domain/finance';
import {
  aggregateByCategory,
  CADENCE_LABEL,
  debtToIncome,
  forecastNet,
  formatPct,
  formatUsd,
  localIsoDate,
  monthlyEquivalentUsd,
  normalizeCadence,
  PAY_CADENCES,
  periodTotals,
  PERIOD_LABEL,
  PERIOD_SUBTITLE,
} from '@/domain/finance';
import {
  createLedgerLine,
  deleteLedgerLine,
  fetchLedgerLines,
  patchLedgerLine,
  type LinePatch,
} from '@/lib/ledger-api';
import { suggestLedgerLabel } from '@/lib/money-format';

const LINES_KEY = 'ledgerlens.lines.v1';
const ACTIVITY_KEY = 'ledgerlens.activity.v1';

function uid(): string {
  return crypto.randomUUID();
}

export function CadenceSelect({
  value,
  onChange,
  disabled,
  id,
}: {
  value: PayCadence;
  onChange: (cadence: PayCadence) => void;
  disabled?: boolean;
  id?: string;
}) {
  return (
    <select
      id={id}
      className="cadence-select"
      aria-label="How often"
      disabled={disabled}
      value={normalizeCadence(value)}
      onChange={(event) => onChange(normalizeCadence(event.target.value))}
      onClick={(event) => event.stopPropagation()}
    >
      {PAY_CADENCES.map((cadence) => (
        <option key={cadence} value={cadence}>
          {CADENCE_LABEL[cadence]}
        </option>
      ))}
    </select>
  );
}

export function CadenceChips({
  value,
  onChange,
  disabled,
}: {
  value: PayCadence;
  onChange: (cadence: PayCadence) => void;
  disabled?: boolean;
}) {
  return (
    <div className="cadence-chips" role="radiogroup" aria-label="How often">
      {PAY_CADENCES.map((cadence) => (
        <button
          key={cadence}
          type="button"
          role="radio"
          aria-checked={normalizeCadence(value) === cadence}
          disabled={disabled}
          className={`cadence-chip${normalizeCadence(value) === cadence ? ' is-on' : ''}`}
          onClick={(event) => {
            event.stopPropagation();
            onChange(cadence);
          }}
        >
          {CADENCE_LABEL[cadence]}
        </button>
      ))}
    </div>
  );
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

function looksLikeOcrDump(label: string): boolean {
  return label.length > 36 || /\$[\d,]+\.\d{2}.+\$/.test(label);
}

export function useLedgerStore() {
  const [lines, setLines] = useState<FinanceLine[]>([]);
  const [activity, setActivity] = useState<ActivityEvent[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [syncState, setSyncState] = useState<'local' | 'server'>('local');

  useEffect(() => {
    const local = loadJson<FinanceLine[]>(LINES_KEY, []);
    setLines(local);
    setActivity(loadJson(ACTIVITY_KEY, []));
    setHydrated(true);

    void fetchLedgerLines().then((result) => {
      if (!result.ok) return;
      setSyncState('server');
      if (result.lines.length > 0) {
        setLines(result.lines);
      }
    });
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
      log('entry', `${partial.flow} ${partial.label} ${formatUsd(partial.amount)}`);
      void createLedgerLine(partial).then((saved) => {
        if (!saved) return;
        setSyncState('server');
        setLines((prev) =>
          prev.map((item) =>
            item.id === line.id
              ? {
                  ...saved,
                  label: item.label,
                  category: item.category,
                  flow: item.flow,
                  amount: item.amount,
                  cadence: item.cadence,
                }
              : item,
          ),
        );
      });
      return line;
    },
    [log],
  );

  const updateLine = useCallback(
    (id: string, patch: LinePatch) => {
      let snapshot: FinanceLine | undefined;
      setLines((prev) => {
        const next = prev.map((item) => {
          if (item.id !== id) return item;
          snapshot = { ...item, ...patch };
          return snapshot;
        });
        return next;
      });
      const summary = Object.entries(patch)
        .map(([key, value]) => `${key}=${String(value)}`)
        .join(', ');
      log('update', `Edited ${summary}`);
      void (async () => {
        const saved = await patchLedgerLine(id, patch);
        if (saved) {
          setSyncState('server');
          setLines((prev) =>
            prev.map((item) =>
              item.id === id || item.id === saved.id
                ? { ...item, ...saved, ...patch }
                : item,
            ),
          );
          return;
        }
        if (!snapshot) return;
        const created = await createLedgerLine({
          flow: snapshot.flow,
          label: snapshot.label,
          amount: snapshot.amount,
          category: snapshot.category,
          date: snapshot.date,
          cadence: snapshot.cadence,
          source: snapshot.source ?? 'manual',
        });
        if (!created) return;
        setSyncState('server');
        setLines((prev) =>
          prev.map((item) => (item.id === id ? { ...created, ...patch } : item)),
        );
      })();
    },
    [log],
  );

  const removeLine = useCallback(
    (id: string) => {
      setLines((prev) => prev.filter((item) => item.id !== id));
      log('delete', `Removed ${id.slice(0, 8)}`);
      void deleteLedgerLine(id);
    },
    [log],
  );

  const tidyOcrLabels = useCallback(() => {
    setLines((prev) =>
      prev.map((item) => {
        if (!looksLikeOcrDump(item.label)) return item;
        const next = suggestLedgerLabel(item.label, item.amount);
        if (!next || next === item.label) return item;
        void patchLedgerLine(item.id, { label: next });
        return { ...item, label: next };
      }),
    );
    log('update', 'Cleaned OCR labels');
  }, [log]);

  const clearAll = useCallback(() => {
    setLines([]);
    log('clear', 'Cleared all lines');
  }, [log]);

  const clearActivity = useCallback(() => {
    setActivity([]);
  }, []);

  return {
    lines,
    activity,
    hydrated,
    syncState,
    addLine,
    updateLine,
    removeLine,
    tidyOcrLabels,
    clearAll,
    clearActivity,
    log,
  };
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
        <a href="/workspace/insights">Insights</a>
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
  kicker,
  children,
}: {
  title: string;
  kicker?: string;
  children: ReactNode;
}) {
  return (
    <div className="workspace-page">
      <h1 className="workspace-title">{title}</h1>
      {kicker ? <p className="workspace-kicker muted">{kicker}</p> : null}
      {children}
    </div>
  );
}

export function PeriodCards({
  lines,
  selected = 'all',
  onSelect,
}: {
  lines: FinanceLine[];
  selected?: BudgetPeriod | 'all';
  onSelect?: (period: BudgetPeriod | 'all') => void;
}) {
  const periods: BudgetPeriod[] = ['weekly', 'monthly', 'quarterly', 'yearly'];

  return (
    <div>
    <div className="period-grid" role={onSelect ? 'tablist' : undefined} aria-label="Time window">
      {periods.map((period) => {
        const totals = periodTotals(lines, period);
        const active = selected === period;
        const body = (
          <>
            <h3>{PERIOD_LABEL[period]}</h3>
            <p className="period-sub">{PERIOD_SUBTITLE[period]}</p>
            <p>
              <span>Income</span> {formatUsd(totals.income)}
            </p>
            <p>
              <span>Expense</span> {formatUsd(totals.expense)}
            </p>
            <p>
              <span>Debt</span> {formatUsd(totals.debt)}
            </p>
            <p className={totals.net >= 0 ? 'pos' : 'neg'}>
              <span>Net</span> {formatUsd(totals.net)}
            </p>
          </>
        );
        if (onSelect) {
          return (
            <button
              key={period}
              type="button"
              role="tab"
              aria-selected={active}
              className={`stat-block is-interactive${active ? ' is-selected' : ''}`}
              onClick={() => onSelect(active ? 'all' : period)}
            >
              {body}
            </button>
          );
        }
        return (
          <article key={period} className="stat-block">
            {body}
          </article>
        );
      })}
    </div>
      {lines.length > 0 ? (
        <p className="muted period-note">
          Daily, bi-weekly, and monthly lines convert into each window (bi-weekly
          is 26 pays a year, not × 2). One-time lines count on their date.
        </p>
      ) : null}
    </div>
  );
}

export function FlowFilter({
  value,
  onChange,
}: {
  value: MoneyFlow | 'all';
  onChange: (flow: MoneyFlow | 'all') => void;
}) {
  const options: Array<MoneyFlow | 'all'> = ['all', 'income', 'expense', 'debt'];
  return (
    <div className="flow-filter" role="tablist" aria-label="Cash flow">
      {options.map((option) => (
        <button
          key={option}
          type="button"
          role="tab"
          aria-selected={value === option}
          className={`flow-chip${value === option ? ' is-selected' : ''}`}
          onClick={() => onChange(option)}
        >
          {option === 'all' ? 'All flows' : option}
        </button>
      ))}
    </div>
  );
}

export function DtiPanel({ lines }: { lines: FinanceLine[] }) {
  const dti = debtToIncome(lines);
  const forecast = forecastNet(lines, 90);
  const monthly = periodTotals(lines, 'monthly');
  return (
    <div className="dti-panel">
      <div>
        <h3>Debt-to-income</h3>
        <p className="big-num">{formatPct(dti)}</p>
        <p className="muted">
          Monthly equivalent: {formatUsd(monthly.debt)} debt ÷ {formatUsd(monthly.income)} income
        </p>
      </div>
      <div>
        <h3>90-day forecast</h3>
        <p className={`big-num${forecast.projected < 0 ? ' neg' : ''}`}>{formatUsd(forecast.projected)}</p>
        <p className="muted">
          Monthly net {formatUsd(monthly.net)} × 3
        </p>
      </div>
    </div>
  );
}

function NameEditor({
  value,
  amount,
  onSave,
}: {
  value: string;
  amount?: number;
  onSave?: (next: string) => void;
}) {
  const [draft, setDraft] = useState(value);
  const [saved, setSaved] = useState(false);
  const suggested =
    amount != null && looksLikeOcrDump(value)
      ? suggestLedgerLabel(value, amount)
      : '';
  const long = draft.length > 42 || value.length > 42;

  useEffect(() => {
    setDraft(value);
    setSaved(false);
  }, [value]);

  const dirty = draft.trim() !== value && draft.trim().length > 0;

  function save(nextValue = draft) {
    if (!onSave) return;
    const next = nextValue.trim();
    if (!next || next === value) return;
    onSave(next);
    setDraft(next);
    setSaved(true);
  }

  const fieldProps = {
    className: `name-editor-input${long ? ' is-long' : ''}`,
    'aria-label': 'Name',
    value: draft,
    onChange: (
      event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
    ) => {
      setDraft(event.target.value);
      setSaved(false);
    },
    onBlur: () => save(),
    onKeyDown: (
      event: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>,
    ) => {
      if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        save();
      }
      if (event.key === 'Escape') {
        setDraft(value);
        setSaved(false);
        event.currentTarget.blur();
      }
    },
  };

  return (
    <div className="name-editor" onClick={(event) => event.stopPropagation()}>
      {long ? <textarea {...fieldProps} rows={3} /> : <input {...fieldProps} />}
      {suggested && suggested !== draft.trim() ? (
        <button
          type="button"
          className="name-editor-suggest"
          onClick={() => {
            setDraft(suggested);
            save(suggested);
          }}
        >
          Use “{suggested}”
        </button>
      ) : null}
      {onSave ? (
        <button
          type="button"
          className="btn btn-primary name-editor-save"
          disabled={!dirty}
          onClick={() => save()}
        >
          {saved ? 'Saved' : 'Save'}
        </button>
      ) : null}
    </div>
  );
}

export function LineTable({
  lines,
  onRemove,
  onUpdate,
  selectedId,
  onSelect,
}: {
  lines: FinanceLine[];
  onRemove?: (id: string) => void;
  onUpdate?: (id: string, patch: LinePatch) => void;
  selectedId?: string | null;
  onSelect?: (id: string | null) => void;
}) {
  return (
    <div className="table-wrap">
      <table className="ledger-table">
        <thead>
          <tr>
            <th>Date</th>
            <th>Flow</th>
            <th>Name</th>
            <th>How often</th>
            <th>Category</th>
            <th>Amount</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {lines.length === 0 ? (
            <tr>
              <td colSpan={7} className="muted">
                Nothing in this view — add a line, upload a document, or clear filters.
              </td>
            </tr>
          ) : (
            lines.map((line) => (
              <tr
                key={line.id}
                className={selectedId === line.id ? 'is-selected' : ''}
                onClick={onSelect ? () => onSelect(line.id) : undefined}
              >
                <td>{line.date.slice(0, 10)}</td>
                <td>
                  <span className={`pill ${line.flow}`}>{line.flow}</span>
                </td>
                <td>
                  <NameEditor
                    value={line.label}
                    amount={line.amount}
                    onSave={
                      onUpdate
                        ? (label) => onUpdate(line.id, { label })
                        : undefined
                    }
                  />
                </td>
                <td>
                  {onUpdate ? (
                    <CadenceChips
                      value={normalizeCadence(line.cadence)}
                      onChange={(cadence) => onUpdate(line.id, { cadence })}
                    />
                  ) : (
                    CADENCE_LABEL[normalizeCadence(line.cadence)]
                  )}
                </td>
                <td>{line.category}</td>
                <td>
                  {formatUsd(line.amount)}
                  {normalizeCadence(line.cadence) !== 'once' ? (
                    <span className="muted amount-equiv">
                      {formatUsd(monthlyEquivalentUsd(line.amount, normalizeCadence(line.cadence)))}
                      /mo
                    </span>
                  ) : null}
                </td>
                <td>
                  {onRemove ? (
                    <button
                      type="button"
                      className="linkish"
                      onClick={(event) => {
                        event.stopPropagation();
                        onRemove(line.id);
                      }}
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

export function LineDetail({
  line,
  onUpdate,
  onClose,
  onRemove,
}: {
  line: FinanceLine;
  onUpdate: (id: string, patch: LinePatch) => void;
  onClose: () => void;
  onRemove?: (id: string) => void;
}) {
  const [label, setLabel] = useState(line.label);
  const [category, setCategory] = useState(line.category);
  const [flow, setFlow] = useState<MoneyFlow>(line.flow);
  const [amount, setAmount] = useState(String(line.amount));
  const [date, setDate] = useState(line.date.slice(0, 10));
  const [cadence, setCadence] = useState<PayCadence>(normalizeCadence(line.cadence));
  const suggested = looksLikeOcrDump(line.label)
    ? suggestLedgerLabel(line.label, line.amount)
    : '';

  useEffect(() => {
    setLabel(line.label);
    setCategory(line.category);
    setFlow(line.flow);
    setAmount(String(line.amount));
    setDate(line.date.slice(0, 10));
    setCadence(normalizeCadence(line.cadence));
  }, [line]);

  function save() {
    const nextAmount = Number(amount);
    const patch: LinePatch = {};
    if (label.trim() && label.trim() !== line.label) patch.label = label.trim();
    if (category.trim() && category.trim() !== line.category) {
      patch.category = category.trim();
    }
    if (flow !== line.flow) patch.flow = flow;
    if (date !== line.date.slice(0, 10)) patch.date = date;
    if (cadence !== normalizeCadence(line.cadence)) patch.cadence = cadence;
    if (Number.isFinite(nextAmount) && nextAmount !== line.amount) {
      patch.amount = Math.abs(nextAmount);
    }
    if (Object.keys(patch).length) onUpdate(line.id, patch);
  }

  return (
    <form
      className="line-detail"
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
    >
      <div className="line-detail-head">
        <h3>Edit line</h3>
        <button type="button" className="linkish" onClick={onClose}>
          Close
        </button>
      </div>
      <label>
        Name
        <input value={label} onChange={(event) => setLabel(event.target.value)} />
      </label>
      {suggested && suggested !== label ? (
        <button
          type="button"
          className="line-suggest"
          onClick={() => setLabel(suggested)}
        >
          Use “{suggested}”
        </button>
      ) : null}
      <label>
        Category
        <input
          value={category}
          onChange={(event) => setCategory(event.target.value)}
        />
      </label>
      <label>
        Flow
        <select
          value={flow}
          onChange={(event) => setFlow(event.target.value as MoneyFlow)}
        >
          <option value="income">Income</option>
          <option value="expense">Expense</option>
          <option value="debt">Debt</option>
        </select>
      </label>
      <label>
        Amount
        <input
          inputMode="decimal"
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
        />
      </label>
      <label>
        How often
        <CadenceChips value={cadence} onChange={setCadence} />
        {cadence !== 'once' ? (
          <span className="muted">
            {formatUsd(monthlyEquivalentUsd(Number(amount) || 0, cadence))} / month
          </span>
        ) : null}
      </label>
      <label>
        Date
        <input
          type="date"
          value={date}
          onChange={(event) => setDate(event.target.value)}
        />
      </label>
      <p className="muted line-detail-meta">
        {line.source ?? 'manual'} · saved on blur in the table, or here with Save
      </p>
      <div className="line-detail-actions">
        <button type="submit" className="btn btn-primary">
          Save
        </button>
        {onRemove ? (
          <button
            type="button"
            className="linkish"
            onClick={() => {
              onRemove(line.id);
              onClose();
            }}
          >
            Remove
          </button>
        ) : null}
      </div>
    </form>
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
  const [cadence, setCadence] = useState<PayCadence>('monthly');

  return (
    <form
      className="add-form"
      onSubmit={(event) => {
        event.preventDefault();
        const n = Number(amount);
        if (!label || !Number.isFinite(n)) return;
        onAdd({
          flow,
          label,
          amount: Math.abs(n),
          category,
          date: localIsoDate(),
          cadence,
          source: 'manual',
        });
        setLabel('');
        setAmount('');
      }}
    >
      <select value={flow} onChange={(event) => setFlow(event.target.value as MoneyFlow)}>
        <option value="income">Income</option>
        <option value="expense">Expense</option>
        <option value="debt">Debt</option>
      </select>
      <input
        placeholder="Name"
        value={label}
        onChange={(event) => setLabel(event.target.value)}
      />
      <input
        placeholder="Category"
        value={category}
        onChange={(event) => setCategory(event.target.value)}
      />
      <input
        placeholder="Amount"
        inputMode="decimal"
        value={amount}
        onChange={(event) => setAmount(event.target.value)}
      />
      <div className="add-form-schedule">
        <CadenceChips value={cadence} onChange={setCadence} />
        {cadence !== 'once' ? (
          <span className="muted">
            {formatUsd(monthlyEquivalentUsd(Number(amount) || 0, cadence))} / month
          </span>
        ) : null}
      </div>
      <button type="submit" className="btn btn-primary">
        Add to table
      </button>
    </form>
  );
}

export function ActivityFeed({ activity }: { activity: ActivityEvent[] }) {
  return (
    <ul className="activity">
      {activity.slice(0, 12).map((event) => (
        <li key={event.id}>
          <time>{new Date(event.at).toLocaleString()}</time>
          <strong>{event.kind}</strong>
          <span>{event.summary}</span>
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
      {entries.slice(0, 10).map(([key, value]) => (
        <div key={key} className="bar-row">
          <span>{key}</span>
          <div className="bar-track">
            <div style={{ width: `${(value / max) * 100}%` }} />
          </div>
          <em>{formatUsd(value)}</em>
        </div>
      ))}
    </div>
  );
}
