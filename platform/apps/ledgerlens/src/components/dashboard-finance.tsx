'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { money } from '@/lib/money-format';

type Overview = {
  missingSchema?: boolean;
  netWorth: number;
  month: { income: number; expense: number; net: number };
  bars: Array<{
    categorySlug: string;
    assigned: number;
    spent: number;
    remaining: number;
    state: 'under' | 'near' | 'over';
  }>;
  recurringCount: number;
  recent: Array<{
    id: string;
    posted_date: string;
    merchant_clean: string | null;
    merchant_raw: string | null;
    amount: string;
    category_slug: string;
  }>;
};

const BAR_COLOR = {
  under: 'bg-emerald-600',
  near: 'bg-amber-500',
  over: 'bg-red-600',
};

export function DashboardFinance() {
  const [data, setData] = useState<Overview | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/pf/overview')
      .then((r) => r.json())
      .then((j) => {
        if (!j.ok) setErr(j.error || 'Failed');
        else setData(j);
      })
      .catch((e) => setErr(String(e)));
  }, []);

  if (err) {
    return <p className="text-sm text-muted-foreground">{err}</p>;
  }
  if (!data) {
    return <p className="text-sm text-muted-foreground">Loading balances…</p>;
  }

  return (
    <div className="space-y-8">
      {data.missingSchema ? (
        <p className="text-sm rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-amber-900">
          Personal-finance tables are not on this database yet. Run{' '}
          <code className="font-mono text-xs">schema/002_personal_finance.sql</code> against{' '}
          <code className="font-mono text-xs">DATABASE_URL</code>, then add an account and a
          transaction.
        </p>
      ) : null}

      <div>
        <p className="text-sm text-muted-foreground">Net worth</p>
        <p className="text-4xl font-semibold tabular-nums tracking-tight">{money(data.netWorth)}</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Safe to spend this month:{' '}
          <span className="tabular-nums font-medium text-foreground">
            {money(Math.max(0, data.month.income - data.month.expense))}
          </span>
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Stat label="Income" value={data.month.income} tone="in" />
        <Stat label="Spending" value={-data.month.expense} tone="out" />
        <Stat label="Subscriptions" value={data.recurringCount} tone="count" suffix="detected" />
      </div>

      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold">Budget</h2>
          <Link href="/budget" className="text-sm text-primary hover:underline">
            All categories
          </Link>
        </div>
        {data.bars.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No category caps yet. Set $400/month for groceries on the Budget screen.
          </p>
        ) : (
          <ul className="space-y-3">
            {data.bars.map((b) => (
              <li key={b.categorySlug}>
                <div className="flex justify-between text-sm mb-1">
                  <span className="capitalize">{b.categorySlug.replace(/_/g, ' ')}</span>
                  <span className="tabular-nums">
                    {money(b.spent)} / {money(b.assigned)}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-muted overflow-hidden">
                  <div
                    className={`h-full ${BAR_COLOR[b.state]}`}
                    style={{ width: `${Math.min(100, (b.spent / Math.max(b.assigned, 0.01)) * 100)}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold">Recent</h2>
          <Link href="/transactions" className="text-sm text-primary hover:underline">
            All transactions
          </Link>
        </div>
        {data.recent.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border p-6 text-sm text-muted-foreground">
            No transactions yet. Bank syncs fail often — start with a statement upload or a
            manual row.
            <div className="mt-3 flex gap-2">
              <Link className="px-3 py-2 rounded-md bg-primary text-primary-foreground" href="/workspace/documents">
                Upload statement
              </Link>
              <Link className="px-3 py-2 rounded-md border" href="/transactions">
                Add transaction
              </Link>
            </div>
          </div>
        ) : (
          <ul className="divide-y divide-border rounded-lg border border-border">
            {data.recent.map((t) => {
              const amt = Number(t.amount);
              return (
                <li key={t.id} className="flex items-center gap-3 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">
                      {t.merchant_clean || t.merchant_raw || 'Unknown'}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {String(t.posted_date).slice(0, 10)} · {t.category_slug.replace(/_/g, ' ')}
                    </p>
                  </div>
                  <span
                    className={`tabular-nums font-medium ${amt > 0 ? 'text-emerald-700' : 'text-foreground'}`}
                  >
                    {money(amt, { signed: true })}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

function Stat({
  label,
  value,
  tone,
  suffix,
}: {
  label: string;
  value: number;
  tone: 'in' | 'out' | 'count';
  suffix?: string;
}) {
  return (
    <div className="p-4 rounded-lg border border-border bg-card">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p
        className={`text-2xl font-semibold tabular-nums ${
          tone === 'in' ? 'text-emerald-700' : 'text-foreground'
        }`}
      >
        {tone === 'count' ? value : money(Math.abs(value), { signed: tone === 'in' })}
      </p>
      {suffix ? <p className="text-xs text-muted-foreground mt-1">{suffix}</p> : null}
    </div>
  );
}
