'use client';

import { useEffect, useMemo, useState } from 'react';
import { money } from '@/lib/money-format';
import { centsToUsd } from '@/engine/money';
import { dollarsToCents, projectGoal } from '@/engine/goals';

type Goal = {
  id: string;
  name: string;
  target_amount: string;
  target_date: string;
  progress: {
    ratio: number;
    remaining: number;
    currentBalance: number;
    requiredMonthly?: number;
    monthsRemaining?: number;
    status?: string;
  };
};

type Account = { id: string; name: string; current_bal: string };

export function GoalsBoard() {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [name, setName] = useState('Emergency fund');
  const [target, setTarget] = useState('5000');
  const [date, setDate] = useState('2027-06-30');
  const [accountId, setAccountId] = useState('');

  async function load() {
    const r = await fetch('/api/pf/goals');
    const j = await r.json();
    setGoals(j.goals ?? []);
    setAccounts(j.accounts ?? []);
    if (!accountId && j.accounts?.[0]?.id) setAccountId(j.accounts[0].id);
  }

  useEffect(() => {
    load().catch(() => undefined);
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    await fetch('/api/pf/goals', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        name,
        target_amount: Number(target),
        target_date: date,
        account_id: accountId || undefined,
      }),
    });
    await load();
  }

  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">
        Name, target amount, and target date. The name cannot be changed after setup. Required
        monthly contribution is ceiling-divided from remaining cents. Ledger-detected
        contributions land in the statement engine; this board still reads the linked account
        balance until that sidecar is wired for the signed-in profile.
      </p>

      <form onSubmit={save} className="flex flex-wrap gap-2 items-end">
        <label className="text-sm flex-1 min-w-[10rem]">
          Name
          <input
            className="mt-1 w-full px-3 py-2 border rounded-md bg-background"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </label>
        <label className="text-sm">
          Target
          <input
            className="mt-1 block px-3 py-2 border rounded-md bg-background tabular-nums"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
          />
        </label>
        <label className="text-sm">
          Date
          <input
            className="mt-1 block px-3 py-2 border rounded-md bg-background"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </label>
        <label className="text-sm">
          Account
          <select
            className="mt-1 block px-3 py-2 border rounded-md bg-background"
            value={accountId}
            onChange={(e) => setAccountId(e.target.value)}
          >
            <option value="">None</option>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </label>
        {accounts.length === 0 ? (
          <button
            type="button"
            className="px-3 py-2 text-sm border rounded-md"
            onClick={async () => {
              await fetch('/api/pf/accounts', {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({
                  name: 'Checking',
                  type: 'depository',
                  current_bal: 0,
                }),
              });
              await load();
            }}
          >
            Add checking account
          </button>
        ) : null}
        <button className="px-4 py-2 rounded-md bg-primary text-primary-foreground">Add goal</button>
      </form>

      {goals.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No goals yet. Add a linked account, then a target amount and date.
        </p>
      ) : (
        <ul className="space-y-4">
          {goals.map((g) => (
            <GoalRow key={g.id} goal={g} />
          ))}
        </ul>
      )}
    </div>
  );
}

function GoalRow({ goal }: { goal: Goal }) {
  const proj = useMemo(() => {
    const targetDate = new Date(`${String(goal.target_date).slice(0, 10)}T00:00:00`);
    return projectGoal({
      targetCents: dollarsToCents(Number(goal.target_amount)),
      savedCents: dollarsToCents(goal.progress.currentBalance),
      targetDate,
    });
  }, [goal]);
  const requiredCents =
    goal.progress.requiredMonthly != null
      ? dollarsToCents(goal.progress.requiredMonthly)
      : proj.requiredCents;
  const months = goal.progress.monthsRemaining ?? proj.monthsRemaining;
  const status = goal.progress.status ?? proj.status;

  return (
    <li className="rounded-lg border border-border p-4">
      <div className="flex justify-between gap-4">
        <div>
          <p className="font-medium">{goal.name}</p>
          <p className="text-sm text-muted-foreground">
            {money(goal.progress.currentBalance)} of {money(Number(goal.target_amount))} by{' '}
            {String(goal.target_date).slice(0, 10)}
            {status !== 'active' ? ` · ${status}` : ''}
          </p>
          {requiredCents != null && status === 'active' ? (
            <p className="text-sm mt-1">
              Required monthly: {centsToUsd(requiredCents)}
              {months > 0 ? ` for ${months} months` : ''}
            </p>
          ) : null}
        </div>
        <p className="tabular-nums text-sm">{Math.round(goal.progress.ratio * 100)}%</p>
      </div>
      <div className="h-2 rounded-full bg-muted mt-3 overflow-hidden">
        <div
          className="h-full bg-emerald-600"
          style={{ width: `${Math.min(100, goal.progress.ratio * 100)}%` }}
        />
      </div>
    </li>
  );
}
