'use client';

import {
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
import { type LinePatch } from '@/lib/ledger-api';
import { suggestLedgerLabel } from '@/lib/money-format';
import { parseHashtags, uniqueTags, vendorTag } from '@/domain/labels';
import { rememberVendor, useCachedVendors } from '@/lib/label-cache';
import { TagEditor, TagList } from '@/components/tag-chips';
import { VendorMark } from '@/components/vendor-mark';
import { VendorPicker } from '@/components/vendor-picker';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ChevronDown } from 'lucide-react';

export { LedgerProvider, useLedgerStore } from '@/components/ledger-provider';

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

const FLOW_OPTIONS: Array<{
  value: MoneyFlow;
  label: string;
  description: string;
}> = [
  { value: 'income', label: 'Income', description: 'Money coming in, like payroll or benefits.' },
  {
    value: 'expense',
    label: 'Expense',
    description: 'Everyday spending, bills, and planned costs.',
  },
  { value: 'debt', label: 'Debt', description: 'Credit, loan, or payoff obligations.' },
];

const CADENCE_OPTIONS: Array<{
  value: PayCadence;
  label: string;
  description: string;
}> = PAY_CADENCES.map((cadence) => ({
  value: cadence,
  label: CADENCE_LABEL[cadence],
  description:
    cadence === 'once'
      ? 'Count this line only on the selected date.'
      : cadence === 'daily'
        ? 'Spread it across a 30-day month for forecasting.'
        : cadence === 'biweekly'
          ? 'Uses 26 pay periods per year for accurate monthly math.'
          : 'Repeat it once per month as entered.',
}));

function DropdownChoice<T extends string>({
  label,
  value,
  options,
  onChange,
  disabled,
}: {
  label: string;
  value: T;
  options: Array<{ value: T; label: string; description?: string }>;
  onChange: (value: T) => void;
  disabled?: boolean;
}) {
  const current = options.find((option) => option.value === value) ?? options[0];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="outline"
          disabled={disabled}
          className="border-border bg-background h-auto w-full justify-between rounded-xl px-3 py-2 text-left shadow-sm"
        >
          <span className="flex min-w-0 flex-col items-start gap-0.5">
            <span className="text-muted-foreground text-[0.68rem] font-semibold uppercase tracking-[0.14em]">
              {label}
            </span>
            <span className="text-foreground truncate text-sm font-semibold">{current?.label}</span>
          </span>
          <ChevronDown className="text-muted-foreground h-4 w-4 shrink-0" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-72 max-w-[calc(100vw-2rem)]">
        <DropdownMenuLabel>{label}</DropdownMenuLabel>
        <DropdownMenuRadioGroup value={value} onValueChange={(next) => onChange(next as T)}>
          {options.map((option) => (
            <DropdownMenuRadioItem
              key={option.value}
              value={option.value}
              className="flex flex-col items-start gap-0.5"
            >
              <span className="font-medium">{option.label}</span>
              {option.description ? (
                <span className="text-muted-foreground pr-4 text-xs leading-5">
                  {option.description}
                </span>
              ) : null}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function FlowDropdown({
  value,
  onChange,
  disabled,
}: {
  value: MoneyFlow;
  onChange: (flow: MoneyFlow) => void;
  disabled?: boolean;
}) {
  return (
    <DropdownChoice
      label="Flow"
      value={value}
      options={FLOW_OPTIONS}
      onChange={onChange}
      disabled={disabled}
    />
  );
}

function CadenceDropdown({
  value,
  onChange,
  disabled,
}: {
  value: PayCadence;
  onChange: (cadence: PayCadence) => void;
  disabled?: boolean;
}) {
  return (
    <DropdownChoice
      label="Schedule"
      value={normalizeCadence(value)}
      options={CADENCE_OPTIONS}
      onChange={onChange}
      disabled={disabled}
    />
  );
}

function looksLikeOcrDump(label: string): boolean {
  return label.length > 36 || /\$[\d,]+\.\d{2}.+\$/.test(label);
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
          Daily, bi-weekly, and monthly lines convert into each window (bi-weekly is 26 pays a year,
          not × 2). One-time lines count on their date.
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
        <p className={`big-num${forecast.projected < 0 ? ' neg' : ''}`}>
          {formatUsd(forecast.projected)}
        </p>
        <p className="muted">Monthly net {formatUsd(monthly.net)} × 3</p>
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
    amount != null && looksLikeOcrDump(value) ? suggestLedgerLabel(value, amount) : '';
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
    onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setDraft(event.target.value);
      setSaved(false);
    },
    onBlur: () => save(),
    onKeyDown: (event: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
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
            <th>Vendor</th>
            <th>Name</th>
            <th>How often</th>
            <th>Labels</th>
            <th>Amount</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {lines.length === 0 ? (
            <tr>
              <td colSpan={8} className="muted">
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
                  <span className="vendor-cell">
                    <VendorMark vendor={line.vendor || line.category} />
                    <span>{line.vendor || line.category}</span>
                  </span>
                </td>
                <td>
                  <NameEditor
                    value={line.label}
                    amount={line.amount}
                    onSave={onUpdate ? (label) => onUpdate(line.id, { label }) : undefined}
                  />
                </td>
                <td>
                  {onUpdate ? (
                    <CadenceSelect
                      value={normalizeCadence(line.cadence)}
                      onChange={(cadence) => onUpdate(line.id, { cadence })}
                    />
                  ) : (
                    CADENCE_LABEL[normalizeCadence(line.cadence)]
                  )}
                </td>
                <td>
                  <TagList tags={line.tags} />
                </td>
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
  const [vendor, setVendor] = useState(line.vendor ?? line.category);
  const [tags, setTags] = useState<string[]>(uniqueTags(line.tags ?? []));
  const [flow, setFlow] = useState<MoneyFlow>(line.flow);
  const [amount, setAmount] = useState(String(line.amount));
  const [date, setDate] = useState(line.date.slice(0, 10));
  const [cadence, setCadence] = useState<PayCadence>(normalizeCadence(line.cadence));
  const vendors = useCachedVendors();
  const suggested = looksLikeOcrDump(line.label) ? suggestLedgerLabel(line.label, line.amount) : '';

  useEffect(() => {
    setLabel(line.label);
    setCategory(line.category);
    setVendor(line.vendor ?? line.category);
    setTags(uniqueTags(line.tags ?? []));
    setFlow(line.flow);
    setAmount(String(line.amount));
    setDate(line.date.slice(0, 10));
    setCadence(normalizeCadence(line.cadence));
  }, [line]);

  function save() {
    const nextAmount = Number(amount);
    const parsed = parseHashtags(label);
    const nextTags = uniqueTags([...parsed.tags, ...tags]);
    const nextVendor = vendor.trim();
    const patch: LinePatch = {};
    if (parsed.label && parsed.label !== line.label) patch.label = parsed.label;
    if (category.trim() && category.trim() !== line.category) {
      patch.category = category.trim();
    }
    if (nextVendor !== (line.vendor ?? '')) patch.vendor = nextVendor;
    if (nextTags.join() !== (line.tags ?? []).join()) patch.tags = nextTags;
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
        <button type="button" className="line-suggest" onClick={() => setLabel(suggested)}>
          Use “{suggested}”
        </button>
      ) : null}
      <label>
        Vendor
        <span className="vendor-field">
          <VendorMark vendor={vendor} />
          <input
            list="ledger-vendors-detail"
            value={vendor}
            placeholder="Netflix, Costco…"
            onChange={(event) => setVendor(event.target.value)}
          />
        </span>
      </label>
      <label>
        Category
        <input value={category} onChange={(event) => setCategory(event.target.value)} />
      </label>
      <div>
        <span className="muted">Hashtags</span>
        <TagEditor value={tags} onChange={setTags} />
      </div>
      <label>
        Flow
        <FlowDropdown value={flow} onChange={setFlow} />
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
        Schedule
        <CadenceDropdown value={cadence} onChange={setCadence} />
        {cadence !== 'once' ? (
          <span className="muted">
            {formatUsd(monthlyEquivalentUsd(Number(amount) || 0, cadence))} / month
          </span>
        ) : null}
      </label>
      <label>
        Date
        <input type="date" value={date} onChange={(event) => setDate(event.target.value)} />
      </label>
      <datalist id="ledger-vendors-detail">
        {vendors.map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>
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

export function AddLineForm({ onAdd }: { onAdd: (line: Omit<FinanceLine, 'id'>) => void }) {
  const [flow, setFlow] = useState<MoneyFlow>('expense');
  const [label, setLabel] = useState('');
  const [amount, setAmount] = useState('');
  const [vendor, setVendor] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [cadence, setCadence] = useState<PayCadence>('monthly');
  const [date, setDate] = useState(localIsoDate());
  const parsed = useMemo(() => parseHashtags(label), [label]);
  const nextVendor = vendor.trim();
  const normalizedCadence = normalizeCadence(cadence);
  const amountNumber = Number(amount);
  const hasAmount = Number.isFinite(amountNumber);
  const nextLabel = parsed.label || label.trim();
  const nextTags = useMemo(
    () => uniqueTags([...parsed.tags, ...tags, vendorTag(nextVendor) ?? '']),
    [nextVendor, parsed.tags, tags]
  );
  const monthlyPreview =
    normalizedCadence === 'once' || !hasAmount
      ? null
      : formatUsd(monthlyEquivalentUsd(Math.abs(amountNumber), normalizedCadence));
  const canSubmit = nextLabel.length > 0 && hasAmount;

  return (
    <form
      className="add-form"
      onSubmit={(event) => {
        event.preventDefault();
        if (!canSubmit) return;
        if (nextVendor) rememberVendor(nextVendor);
        onAdd({
          flow,
          label: nextLabel,
          amount: Math.abs(amountNumber),
          category: nextVendor || 'general',
          date,
          cadence: normalizedCadence,
          source: 'manual',
          tags: nextTags,
          vendor: nextVendor || undefined,
        });
        setLabel('');
        setAmount('');
        setVendor('');
        setTags([]);
        setDate(localIsoDate());
      }}
    >
      <div className="add-form-head">
        <div>
          <h3>Add a line</h3>
          <p className="muted">Use clearer selections for flow, schedule, date, and tags.</p>
        </div>
        <div className="add-form-preview">
          <div>
            <span>Monthly view</span>
            <strong>{monthlyPreview ?? 'One-time entry'}</strong>
          </div>
          <div>
            <span>Auto tags</span>
            <strong>{nextTags.length ? `${nextTags.length} selected` : 'None yet'}</strong>
          </div>
          <div>
            <span>Status</span>
            <strong>{canSubmit ? 'Ready to add' : 'Enter name + amount'}</strong>
          </div>
        </div>
      </div>

      <div className="add-form-grid">
        <div className="add-form-field add-form-span-3">
          <span className="add-form-label">Flow</span>
          <FlowDropdown value={flow} onChange={setFlow} />
        </div>

        <label className="add-form-field add-form-span-5">
          <span className="add-form-label">Name</span>
          <input
            placeholder="Name — add #hashtags"
            value={label}
            onChange={(event) => setLabel(event.target.value)}
          />
        </label>

        <label className="add-form-field add-form-span-2">
          <span className="add-form-label">Amount</span>
          <input
            placeholder="0.00"
            inputMode="decimal"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
          />
        </label>

        <label className="add-form-field add-form-span-2">
          <span className="add-form-label">Date</span>
          <input type="date" value={date} onChange={(event) => setDate(event.target.value)} />
        </label>

        <div className="add-form-field add-form-span-7">
          <span className="add-form-label">Vendor</span>
          <VendorPicker value={vendor} onChange={setVendor} />
        </div>

        <div className="add-form-field add-form-span-3">
          <span className="add-form-label">Schedule</span>
          <CadenceDropdown value={normalizedCadence} onChange={setCadence} />
        </div>

        <div className="add-form-insight add-form-span-2">
          <span>Forecast</span>
          <strong>
            {monthlyPreview ? `${monthlyPreview} / month` : 'Shows once on the selected date'}
          </strong>
        </div>

        <div className="add-form-selection add-form-span-12">
          <span className="add-form-label">Selections</span>
          <div className="add-form-selection-list">
            <span className="hash-chip is-on">
              {FLOW_OPTIONS.find((option) => option.value === flow)?.label}
            </span>
            <span className="hash-chip">{CADENCE_LABEL[normalizedCadence]}</span>
            <span className="hash-chip">{date}</span>
            {nextVendor ? <span className="hash-chip">{nextVendor}</span> : null}
            {nextTags.slice(0, 5).map((tag) => (
              <span key={tag} className="hash-chip">
                #{tag}
              </span>
            ))}
            {nextTags.length > 5 ? (
              <span className="hash-chip">+{nextTags.length - 5} more</span>
            ) : null}
          </div>
        </div>

        <div className="add-form-field add-form-span-9 add-form-tags">
          <span className="add-form-label">Hashtags</span>
          <TagEditor value={tags} onChange={setTags} />
        </div>

        <div className="add-form-actions add-form-span-3">
          <Button type="submit" className="w-full rounded-xl" disabled={!canSubmit}>
            Add line
          </Button>
        </div>
      </div>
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
