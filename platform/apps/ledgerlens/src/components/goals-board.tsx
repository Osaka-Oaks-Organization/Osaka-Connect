'use client';

import { useEffect, useState } from 'react';
import { money } from '@/lib/money-format';

type Goal = {
  id: string;
  name: string;
  target_amount: string;
  target_date: string;
  progress: { ratio: number; remaining: number; currentBalance: number };
};

type Account = { id: string; name: string; current_bal: string };

export function GoalsBoard() {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [name, setName] = useState('Save $5,000 by June');
  const [target, setTarget] = useState('5000');
  const [date, setDate] = useState('2026-06-30');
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
        A goal is a target amount, a date, and a linked account. Progress is current balance ÷
        target — CRUD, not a model.
      </p>

      <form onSubmit={save} className="flex flex-wrap gap-2 items-end">
        <label className="text-sm flex-1 min-w-[10rem]">
          Name
          <input
            className="mt-1 w-full px-3 py-2 border rounded-md bg-background"
            value={name}
            onChange={(e) => setName(e.target.value)}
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
        <p className="text-sm text-muted-foreground">No goals yet. Add a linked account on this page after creating one under Dashboard empty-state, or POST /api/pf/accounts.</p>
      ) : (
        <ul className="space-y-4">
          {goals.map((g) => (
            <li key={g.id} className="rounded-lg border border-border p-4">
              <div className="flex justify-between gap-4">
                <div>
                  <p className="font-medium">{g.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {money(g.progress.currentBalance)} of {money(Number(g.target_amount))} by{' '}
                    {String(g.target_date).slice(0, 10)}
                  </p>
                </div>
                <p className="tabular-nums text-sm">{Math.round(g.progress.ratio * 100)}%</p>
              </div>
              <div className="h-2 rounded-full bg-muted mt-3 overflow-hidden">
                <div
                  className="h-full bg-emerald-600"
                  style={{ width: `${Math.min(100, g.progress.ratio * 100)}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
