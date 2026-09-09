'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { money } from '@/lib/money-format';

type Overview = {
  missingSchema?: boolean;
  netWorth: number;
  month: {
    income: number;
    expense: number;
    net: number;
    plannedRecurring: number;
    projectedExpense: number;
    projectedNet: number;
  };
  bars: Array<{
    categorySlug: string;
    assigned: number;
    spent: number;
    committed: number;
    projectedSpent: number;
    projectedRemaining: number;
    remaining: number;
    state: 'under' | 'near' | 'over';
  }>;
  recurringCount: number;
  recurringUpcoming: Array<{
    recurringId: string;
    name: string;
    categorySlug: string;
    amount: number;
    dueDate: string;
    source: 'manual' | 'detected';
  }>;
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
    return <p className="text-muted-foreground text-sm">{err}</p>;
  }
  if (!data) {
    return <p className="text-muted-foreground text-sm">Loading balances…</p>;
  }

  return (
    <div className="space-y-8">
      {data.missingSchema ? (
        <p className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          Personal-finance tables are not on this database yet. Run{' '}
          <code className="font-mono text-xs">schema/002_personal_finance.sql</code> against{' '}
          <code className="font-mono text-xs">DATABASE_URL</code>, then add an account and a
          transaction.
        </p>
      ) : null}

      <div>
        <p className="text-muted-foreground text-sm">Net worth</p>
        <p className="text-4xl font-semibold tabular-nums tracking-tight">{money(data.netWorth)}</p>
        <p className="text-muted-foreground mt-1 text-sm">
          After scheduled recurring bills:{' '}
          <span className="text-foreground font-medium tabular-nums">
            {money(Math.max(0, data.month.projectedNet))}
          </span>
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Stat label="Income" value={data.month.income} tone="in" />
        <Stat label="Spent" value={-data.month.expense} tone="out" />
        <Stat label="Scheduled bills" value={-data.month.plannedRecurring} tone="out" />
      </div>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Budget</h2>
          <Link href="/budget" className="text-primary text-sm hover:underline">
            All categories
          </Link>
        </div>
        {data.bars.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            No category caps yet. Set $400/month for groceries on the Budget screen.
          </p>
        ) : (
          <ul className="space-y-3">
            {data.bars.map((b) => (
              <li key={b.categorySlug}>
                <div className="mb-1 flex justify-between text-sm">
                  <span className="capitalize">{b.categorySlug.replace(/_/g, ' ')}</span>
                  <span className="text-right tabular-nums">
                    {money(b.projectedSpent)} / {money(b.assigned)}
                  </span>
                </div>
                <p className="text-muted-foreground mb-2 text-xs">
                  {money(b.spent)} spent
                  {b.committed > 0 ? ` · ${money(b.committed)} scheduled` : ''}
                </p>
                <div className="bg-muted h-2 overflow-hidden rounded-full">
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
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Recent</h2>
          <Link href="/transactions" className="text-primary text-sm hover:underline">
            All transactions
          </Link>
        </div>
        {data.recent.length === 0 ? (
          <div className="border-border text-muted-foreground rounded-lg border border-dashed p-6 text-sm">
            No transactions yet. Bank syncs fail often — start with a statement upload or a manual
            row.
            <div className="mt-3 flex gap-2">
              <Link
                className="bg-primary text-primary-foreground rounded-md px-3 py-2"
                href="/workspace/documents"
              >
                Upload statement
              </Link>
              <Link className="rounded-md border px-3 py-2" href="/transactions">
                Add transaction
              </Link>
            </div>
          </div>
        ) : (
          <ul className="divide-border border-border divide-y rounded-lg border">
            {data.recent.map((t) => {
              const amt = Number(t.amount);
              return (
                <li key={t.id} className="flex items-center gap-3 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">
                      {t.merchant_clean || t.merchant_raw || 'Unknown'}
                    </p>
                    <p className="text-muted-foreground text-xs">
                      {String(t.posted_date).slice(0, 10)} · {t.category_slug.replace(/_/g, ' ')}
                    </p>
                  </div>
                  <span
                    className={`font-medium tabular-nums ${amt > 0 ? 'text-emerald-700' : 'text-foreground'}`}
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
    <div className="border-border bg-card rounded-lg border p-4">
      <p className="text-muted-foreground text-sm">{label}</p>
      <p
        className={`text-2xl font-semibold tabular-nums ${
          tone === 'in' ? 'text-emerald-700' : 'text-foreground'
        }`}
      >
        {tone === 'count' ? value : money(Math.abs(value), { signed: tone === 'in' })}
      </p>
      {suffix ? <p className="text-muted-foreground mt-1 text-xs">{suffix}</p> : null}
    </div>
  );
}
