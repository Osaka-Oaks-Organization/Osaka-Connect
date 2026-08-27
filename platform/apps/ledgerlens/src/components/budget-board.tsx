'use client';

import { useEffect, useState } from 'react';
import { SEED_CATEGORIES } from '@/domain/pf/categories';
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
  remaining: number;
  state: 'under' | 'near' | 'over';
};

export function BudgetBoard() {
  const [bars, setBars] = useState<Bar[]>([]);
  const [model, setModel] = useState<'forecast' | 'envelope'>('forecast');
  const [slug, setSlug] = useState('groceries');
  const [assigned, setAssigned] = useState('400');

  async function load() {
    const r = await fetch('/api/pf/budgets');
    const j = await r.json();
    setBars(j.bars ?? []);
    if (j.model) setModel(j.model);
  }

  useEffect(() => {
    load().catch(() => undefined);
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    await fetch('/api/pf/budgets', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        category_slug: slug,
        assigned: Number(assigned),
        model,
      }),
    });
    await load();
  }

  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">
        Forecast (Monarch/Simplifi): cap vs spend, resets monthly. Envelope (YNAB): leftover and
        overspend roll forward. Color is state only — under / near / over — never the category.
      </p>

      <form onSubmit={save} className="flex flex-wrap gap-2 items-end">
        <label className="text-sm">
          Model
          <select
            className="mt-1 block px-3 py-2 border rounded-md bg-background"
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
            className="mt-1 block px-3 py-2 border rounded-md bg-background"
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
            className="mt-1 block px-3 py-2 border rounded-md bg-background tabular-nums"
            value={assigned}
            onChange={(e) => setAssigned(e.target.value)}
          />
        </label>
        <button className="px-4 py-2 rounded-md bg-primary text-primary-foreground">Save cap</button>
      </form>

      {bars.length === 0 ? (
        <p className="text-sm text-muted-foreground">No budgets this month.</p>
      ) : (
        <ul className="space-y-4">
          {bars.map((b) => (
            <li key={b.categorySlug}>
              <div className="flex justify-between text-sm mb-1">
                <span className="capitalize">{b.categorySlug.replace(/_/g, ' ')}</span>
                <span className="tabular-nums">
                  {money(b.spent)} of {money(b.assigned)}
                  {b.state === 'over' ? (
                    <span className="text-red-600 ml-2">over</span>
                  ) : (
                    <span className="text-muted-foreground ml-2">
                      {money(b.remaining)} left
                    </span>
                  )}
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-muted overflow-hidden">
                <div
                  className={`h-full ${BAR_COLOR[b.state]}`}
                  style={{
                    width: `${Math.min(100, (b.spent / Math.max(b.assigned, 0.01)) * 100)}%`,
                  }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
