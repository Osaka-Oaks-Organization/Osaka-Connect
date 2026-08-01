'use client';

import { Suspense, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { WorkspaceShell, useLedgerStore } from '@/components/ledger-ui';
import { TagFilterBar } from '@/components/hashtags';
import { useDebtStore } from '@/components/debt-store';
import { simulatePayoffStrategy } from '@/domain/debt';
import { formatUsd, sumByFlow } from '@/domain/finance';
import { filterLinesByTag } from '@/domain/tags';

type Scenario = 'conservative' | 'moderate' | 'optimistic';
const factors: Record<Scenario, { income: number; expense: number }> = {
  conservative: { income: 0.9, expense: 1.1 },
  moderate: { income: 1, expense: 1 },
  optimistic: { income: 1.08, expense: 0.95 },
};

function ForecastBody() {
  const { lines } = useLedgerStore();
  const { debts } = useDebtStore();
  const searchParams = useSearchParams();
  const tag = searchParams.get('tag');
  const scoped = filterLinesByTag(lines, tag);
  const [months, setMonths] = useState(12);
  const [startingBalance, setStartingBalance] = useState(0);
  const [scenario, setScenario] = useState<Scenario>('moderate');
  const [extraDebt, setExtraDebt] = useState(100);

  const forecast = useMemo(() => {
    const factor = factors[scenario];
    const income = sumByFlow(scoped, 'income') * factor.income;
    const expenses = sumByFlow(scoped, 'expense') * factor.expense;
    const minimumDebt = debts.reduce((sum, debt) => sum + debt.minPayment, 0);
    let balance = startingBalance;
    return Array.from({ length: months }, (_, index) => {
      const debtPayment = minimumDebt + (debts.length ? extraDebt : 0);
      const net = income - expenses - debtPayment;
      balance += net;
      return { month: index + 1, income, expenses, debtPayment, net, balance };
    });
  }, [debts, extraDebt, scoped, months, scenario, startingBalance]);
  const payoff = useMemo(
    () => simulatePayoffStrategy(debts, extraDebt, 'avalanche'),
    [debts, extraDebt],
  );
  const ending = forecast.at(-1)?.balance ?? startingBalance;
  const maxMagnitude = Math.max(1, ...forecast.map((row) => Math.abs(row.balance)));

  return (
    <WorkspaceShell title="Cash flow & payoff forecast">
      <section className="panel mb-4">
        <TagFilterBar lines={lines} activeTag={tag} basePath="/forecast" />
      </section>
      <section className="panel">
        <div className="grid gap-4 md:grid-cols-4">
          <Field label="Forecast months">
            <input
              type="number"
              min="1"
              max="60"
              value={months}
              onChange={(e) => setMonths(Math.min(60, Math.max(1, Number(e.target.value))))}
            />
          </Field>
          <Field label="Starting cash">
            <input
              type="number"
              step="0.01"
              value={startingBalance}
              onChange={(e) => setStartingBalance(Number(e.target.value) || 0)}
            />
          </Field>
          <Field label="Scenario">
            <select value={scenario} onChange={(e) => setScenario(e.target.value as Scenario)}>
              <option value="conservative">Conservative</option>
              <option value="moderate">Moderate</option>
              <option value="optimistic">Optimistic</option>
            </select>
          </Field>
          <Field label="Extra debt payment">
            <input
              type="number"
              min="0"
              step="0.01"
              value={extraDebt}
              onChange={(e) => setExtraDebt(Math.max(0, Number(e.target.value)))}
            />
          </Field>
        </div>
      </section>

      <section className="my-6 grid gap-4 md:grid-cols-4">
        <Metric label="Ending cash" value={formatUsd(ending)} />
        <Metric
          label="Debt-free estimate"
          value={debts.length ? `${payoff.months} months` : 'No debts'}
        />
        <Metric label="Payoff interest" value={formatUsd(payoff.totalInterest)} />
        <Metric
          label="Documents/entries used"
          value={`${scoped.length} entries · ${debts.length} debts`}
        />
      </section>

      <section className="panel">
        <h2 className="text-xl font-semibold">Projected balance</h2>
        <div className="mt-5 flex h-52 items-end gap-2 border-b border-border">
          {forecast.map((row) => (
            <div
              key={row.month}
              className="flex h-full flex-1 items-end"
              title={`Month ${row.month}: ${formatUsd(row.balance)}`}
            >
              <div
                className={`w-full rounded-t-sm ${row.balance >= 0 ? 'bg-emerald-500' : 'bg-red-500'}`}
                style={{
                  height: `${Math.max(3, (Math.abs(row.balance) / maxMagnitude) * 100)}%`,
                }}
              />
            </div>
          ))}
        </div>
        <div className="table-scroll mt-6">
          <table className="actuarial-table">
            <thead>
              <tr>
                <th>Month</th>
                <th>Income</th>
                <th>Expenses</th>
                <th>Debt payment</th>
                <th>Net</th>
                <th>Cash balance</th>
              </tr>
            </thead>
            <tbody>
              {forecast.map((row) => (
                <tr key={row.month}>
                  <td>{row.month}</td>
                  <td>{formatUsd(row.income)}</td>
                  <td>{formatUsd(row.expenses)}</td>
                  <td>{formatUsd(row.debtPayment)}</td>
                  <td>{formatUsd(row.net)}</td>
                  <td>{formatUsd(row.balance)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!scoped.length ? (
          <p className="muted mt-4">
            Add parsed document amounts to the ledger table to produce a meaningful forecast.
          </p>
        ) : null}
      </section>
    </WorkspaceShell>
  );
}

export default function ForecastPage() {
  return (
    <Suspense
      fallback={
        <WorkspaceShell title="Cash flow & payoff forecast">
          <p className="muted">Loading…</p>
        </WorkspaceShell>
      }
    >
      <ForecastBody />
    </Suspense>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="grid gap-2 text-sm font-medium">
      {label}
      {children}
    </label>
  );
}
function Metric({ label, value }: { label: string; value: string }) {
  return (
    <article className="panel">
      <p className="muted text-sm">{label}</p>
      <strong className="mt-2 block text-xl">{value}</strong>
    </article>
  );
}
