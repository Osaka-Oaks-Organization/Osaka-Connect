'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useMemo, useState } from 'react';
import { AppLayout } from '@/components/app-layout';
import { LineHashtags, TagFilterBar } from '@/components/hashtags';
import { useLedgerStore } from '@/components/ledger-ui';
import { formatUsd, toMonthlyAmount, type MoneyFlow } from '@/domain/finance';
import { filterLinesByTag, slugifyTag } from '@/domain/tags';

function TransactionsBody() {
  const { lines, hydrated, removeLine } = useLedgerStore();
  const searchParams = useSearchParams();
  const tag = searchParams.get('tag');
  const [query, setQuery] = useState('');
  const [flow, setFlow] = useState<'all' | MoneyFlow>('all');

  const visible = useMemo(() => {
    let rows = filterLinesByTag(lines, tag);
    if (flow !== 'all') rows = rows.filter((l) => l.flow === flow);
    const q = query.trim().toLowerCase();
    if (q) {
      rows = rows.filter(
        (l) =>
          l.label.toLowerCase().includes(q) ||
          l.category.toLowerCase().includes(q) ||
          (l.sourceDoc ?? '').toLowerCase().includes(q) ||
          (l.tags ?? []).some((t) => t.includes(slugifyTag(q))),
      );
    }
    return rows;
  }, [lines, tag, flow, query]);

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-4xl font-bold">Transactions</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Shared ledger — additions from Documents or Workspace appear here with colored hashtags.
            </p>
          </div>
          <Link
            href="/transactions/new"
            className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
          >
            Add transaction
          </Link>
        </div>

        <div className="mb-4">
          <TagFilterBar lines={lines} activeTag={tag} basePath="/transactions" />
        </div>

        <div className="rounded-lg border border-border bg-card p-6">
          <div className="mb-4 flex flex-wrap gap-4">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search label, category, or #tag…"
              className="min-w-[200px] flex-1 rounded-lg border border-input bg-background px-4 py-2 focus:outline-none focus:ring-2 focus:ring-ring"
            />
            <select
              value={flow}
              onChange={(e) => setFlow(e.target.value as 'all' | MoneyFlow)}
              className="rounded-lg border border-input bg-background px-4 py-2"
            >
              <option value="all">All flows</option>
              <option value="income">Income</option>
              <option value="expense">Expense</option>
              <option value="debt">Debt</option>
            </select>
          </div>

          {!hydrated ? (
            <p className="py-8 text-center text-muted-foreground">Loading…</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="border-b border-border">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold">Date</th>
                    <th className="px-4 py-3 text-left font-semibold">Description</th>
                    <th className="px-4 py-3 text-left font-semibold">Hashtags</th>
                    <th className="px-4 py-3 text-right font-semibold">Amount</th>
                    <th className="px-4 py-3 text-right font-semibold" />
                  </tr>
                </thead>
                <tbody>
                  {visible.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">
                        No transactions yet. Upload a statement or add one manually.
                      </td>
                    </tr>
                  ) : (
                    visible.map((line) => (
                      <tr key={line.id} className="border-b border-border/60">
                        <td className="px-4 py-3 align-top text-sm">{line.date.slice(0, 10)}</td>
                        <td className="px-4 py-3 align-top">
                          <div className="font-medium">{line.label}</div>
                          <div className="text-xs text-muted-foreground">
                            {line.flow} · {line.category}
                            {line.sourceDoc ? ` · ${line.sourceDoc}` : ''}
                          </div>
                        </td>
                        <td className="px-4 py-3 align-top">
                          <LineHashtags line={line} basePath="/transactions" />
                        </td>
                        <td
                          className={
                            'px-4 py-3 text-right align-top font-semibold ' +
                            (line.flow === 'income'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-rose-700 dark:text-rose-400')
                          }
                        >
                          {formatUsd(toMonthlyAmount(line.amount, line.frequency ?? 'monthly'))}
                          <div className="text-xs font-normal text-muted-foreground">/mo eq.</div>
                        </td>
                        <td className="px-4 py-3 text-right align-top">
                          <button
                            type="button"
                            className="text-sm text-muted-foreground underline hover:text-foreground"
                            onClick={() => removeLine(line.id)}
                          >
                            Remove
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function TransactionsPage() {
  return (
    <AppLayout>
      <Suspense fallback={<div className="p-8 text-muted-foreground">Loading transactions…</div>}>
        <TransactionsBody />
      </Suspense>
    </AppLayout>
  );
}
