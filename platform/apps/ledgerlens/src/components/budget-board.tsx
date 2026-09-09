'use client';

import { useEffect, useState } from 'react';
import { SEED_CATEGORIES } from '@/domain/pf/categories';
import type { SubscriptionCadence, TrackedRecurringExpense } from '@/domain/pf/subscriptions';
import { money } from '@/lib/money-format';

const BAR_COLOR = {
  under: 'bg-emerald-600',
  near: 'bg-amber-500',
  over: 'bg-red-600',
};

type Bar = {
  categorySlug: string;
  assigned: number;
  spent: number;
  committed: number;
  projectedSpent: number;
  projectedRemaining: number;
  remaining: number;
  state: 'under' | 'near' | 'over';
};

function todayIso() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function BudgetBoard() {
  const [bars, setBars] = useState<Bar[]>([]);
  const [tracked, setTracked] = useState<TrackedRecurringExpense[]>([]);
  const [model, setModel] = useState<'forecast' | 'envelope'>('forecast');
  const [slug, setSlug] = useState('groceries');
  const [assigned, setAssigned] = useState('400');
  const [recurringName, setRecurringName] = useState('');
  const [recurringCategory, setRecurringCategory] = useState('subscriptions');
  const [recurringAmount, setRecurringAmount] = useState('');
  const [recurringCadence, setRecurringCadence] = useState<SubscriptionCadence>('monthly');
  const [nextDueDate, setNextDueDate] = useState(todayIso());
  const [recurringNotes, setRecurringNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  async function load() {
    const [subscriptionsResponse, budgetsResponse] = await Promise.all([
      fetch('/api/pf/subscriptions'),
      fetch('/api/pf/budgets'),
    ]);
    const subscriptionsJson = await subscriptionsResponse.json();
    const budgetsJson = await budgetsResponse.json();
    if (!subscriptionsJson.ok && !subscriptionsJson.missingSchema) {
      throw new Error(subscriptionsJson.error || 'Failed to load subscriptions');
    }
    if (!budgetsJson.ok && !budgetsJson.missingSchema) {
      throw new Error(budgetsJson.error || 'Failed to load budgets');
    }
    setTracked(subscriptionsJson.tracked ?? []);
    setBars(budgetsJson.bars ?? []);
    if (budgetsJson.model) setModel(budgetsJson.model);
  }

  useEffect(() => {
    load().catch((err) => setError(err instanceof Error ? err.message : 'Failed to load budget'));
  }, []);

  async function saveBudget(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const response = await fetch('/api/pf/budgets', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        category_slug: slug,
        assigned: Number(assigned),
        model,
      }),
    });
    const json = await response.json();
    if (!response.ok || !json.ok) {
      setError(json.error || 'Failed to save budget');
      return;
    }
    await load();
  }

  async function saveRecurring(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const response = await fetch('/api/pf/subscriptions', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        name: recurringName,
        category_slug: recurringCategory,
        amount: Number(recurringAmount),
        cadence: recurringCadence,
        next_due_date: nextDueDate,
        notes: recurringNotes || undefined,
      }),
    });
    const json = await response.json();
    if (!response.ok || !json.ok) {
      setError(json.error || 'Failed to save recurring expense');
      return;
    }
    setRecurringName('');
    setRecurringCategory('subscriptions');
    setRecurringAmount('');
    setRecurringCadence('monthly');
    setNextDueDate(todayIso());
    setRecurringNotes('');
    await load();
  }

  return (
    <div className="space-y-8">
      <p className="text-muted-foreground text-sm">
        Forecast (Monarch/Simplifi): cap vs spend, resets monthly. Envelope (YNAB): leftover and
        overspend roll forward. Recurring bills count toward the projected bar before they post.
      </p>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      <form onSubmit={saveBudget} className="flex flex-wrap items-end gap-2">
        <label className="text-sm">
          Model
          <select
            className="bg-background mt-1 block rounded-md border px-3 py-2"
            value={model}
            onChange={(e) => setModel(e.target.value as 'forecast' | 'envelope')}
          >
            <option value="forecast">Forecast</option>
            <option value="envelope">Envelope</option>
          </select>
        </label>
        <label className="text-sm">
          Category
          <select
            className="bg-background mt-1 block rounded-md border px-3 py-2"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
          >
            {SEED_CATEGORIES.filter((c) => c.group === 'expense').map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          Monthly amount
          <input
            className="bg-background mt-1 block rounded-md border px-3 py-2 tabular-nums"
            value={assigned}
            onChange={(e) => setAssigned(e.target.value)}
          />
        </label>
        <button className="bg-primary text-primary-foreground rounded-md px-4 py-2">
          Save cap
        </button>
      </form>

      {bars.length === 0 ? (
        <p className="text-muted-foreground text-sm">No budgets this month.</p>
      ) : (
        <ul className="space-y-4">
          {bars.map((b) => (
            <li key={b.categorySlug}>
              <div className="mb-1 flex justify-between text-sm">
                <span className="capitalize">{b.categorySlug.replace(/_/g, ' ')}</span>
                <span className="tabular-nums">
                  {money(b.projectedSpent)} of {money(b.assigned)}
                  {b.state === 'over' ? (
                    <span className="ml-2 text-red-600">over</span>
                  ) : (
                    <span className="text-muted-foreground ml-2">
                      {money(b.projectedRemaining)} left
                    </span>
                  )}
                </span>
              </div>
              <p className="text-muted-foreground mb-2 text-xs">
                {money(b.spent)} spent
                {b.committed > 0 ? ` · ${money(b.committed)} scheduled` : ''}
              </p>
              <div className="bg-muted h-2.5 overflow-hidden rounded-full">
                <div
                  className={`h-full ${BAR_COLOR[b.state]}`}
                  style={{
                    width: `${Math.min(100, (b.projectedSpent / Math.max(b.assigned, 0.01)) * 100)}%`,
                  }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}

      <section className="border-border space-y-4 rounded-lg border p-4">
        <div>
          <h2 className="text-lg font-semibold">Recurring expenses</h2>
          <p className="text-muted-foreground text-sm">
            Add bills like gym, Netflix, rent, or any scheduled expense with its next due date.
          </p>
        </div>

        <form onSubmit={saveRecurring} className="grid gap-3 md:grid-cols-2">
          <label className="text-sm">
            Name
            <input
              className="bg-background mt-1 block w-full rounded-md border px-3 py-2"
              value={recurringName}
              onChange={(e) => setRecurringName(e.target.value)}
              placeholder="Netflix"
              required
            />
          </label>
          <label className="text-sm">
            Category
            <select
              className="bg-background mt-1 block w-full rounded-md border px-3 py-2"
              value={recurringCategory}
              onChange={(e) => setRecurringCategory(e.target.value)}
            >
              {SEED_CATEGORIES.filter((c) => c.group === 'expense').map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm">
            Amount
            <input
              className="bg-background mt-1 block w-full rounded-md border px-3 py-2 tabular-nums"
              value={recurringAmount}
              onChange={(e) => setRecurringAmount(e.target.value)}
              placeholder="17.99"
              required
            />
          </label>
          <label className="text-sm">
            Cadence
            <select
              className="bg-background mt-1 block w-full rounded-md border px-3 py-2"
              value={recurringCadence}
              onChange={(e) => setRecurringCadence(e.target.value as SubscriptionCadence)}
            >
              <option value="weekly">Weekly</option>
              <option value="biweekly">Biweekly</option>
              <option value="monthly">Monthly</option>
              <option value="quarterly">Quarterly</option>
              <option value="annual">Annual</option>
            </select>
          </label>
          <label className="text-sm">
            Next due date
            <input
              className="bg-background mt-1 block w-full rounded-md border px-3 py-2"
              type="date"
              value={nextDueDate}
              onChange={(e) => setNextDueDate(e.target.value)}
              required
            />
          </label>
          <label className="text-sm">
            Notes
            <input
              className="bg-background mt-1 block w-full rounded-md border px-3 py-2"
              value={recurringNotes}
              onChange={(e) => setRecurringNotes(e.target.value)}
              placeholder="Optional"
            />
          </label>
          <div className="md:col-span-2">
            <button className="bg-primary text-primary-foreground rounded-md px-4 py-2">
              Add recurring expense
            </button>
          </div>
        </form>

        {tracked.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            No recurring expenses tracked yet. Detected subscriptions will appear here after enough
            transaction history.
          </p>
        ) : (
          <ul className="space-y-3">
            {tracked.map((item) => (
              <li key={item.id} className="border-border rounded-md border p-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-medium">{item.name}</p>
                    <p className="text-muted-foreground text-sm">
                      {item.cadence} · due {item.nextDueDate} ·{' '}
                      {item.categorySlug.replace(/_/g, ' ')}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="tabular-nums">{money(item.amount)}</p>
                    <p className="text-muted-foreground text-xs capitalize">
                      {item.source} · {item.status}
                    </p>
                  </div>
                </div>
                {item.notes ? (
                  <p className="text-muted-foreground mt-2 text-sm">{item.notes}</p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
