'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { AppLayout } from '@/components/app-layout';
import { LineHashtags, TagFilterBar } from '@/components/hashtags';
import { useLedgerStore } from '@/components/ledger-ui';
import {
  formatUsd,
  periodTotals,
  toMonthlyAmount,
} from '@/domain/finance';
import { filterLinesByTag } from '@/domain/tags';

function DashboardBody() {
  const { lines, hydrated } = useLedgerStore();
  const searchParams = useSearchParams();
  const tag = searchParams.get('tag');
  const visible = filterLinesByTag(lines, tag);
  const monthly = periodTotals(visible, 'monthly');
  const recent = visible.slice(0, 8);

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-4xl font-bold">Dashboard</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Live from the same ledger as Workspace, Documents, Transactions, and Forecast.
            </p>
          </div>
          <Link
            href="/workspace/documents"
            className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
          >
            Upload statement
          </Link>
        </div>

        <div className="mb-6">
          <TagFilterBar lines={lines} activeTag={tag} basePath="/dashboard" />
        </div>

        {!hydrated ? (
          <p className="text-muted-foreground">Loading ledger…</p>
        ) : (
          <>
            <div className="mb-8 grid grid-cols-1 gap-6 md:grid-cols-3">
              <div className="rounded-lg border border-border bg-card p-6">
                <h3 className="mb-2 text-sm font-medium text-muted-foreground">Monthly income</h3>
                <p className="text-3xl font-bold text-emerald-700 dark:text-emerald-400">
                  {formatUsd(monthly.income)}
                </p>
              </div>
              <div className="rounded-lg border border-border bg-card p-6">
                <h3 className="mb-2 text-sm font-medium text-muted-foreground">Monthly expenses</h3>
                <p className="text-3xl font-bold text-rose-700 dark:text-rose-400">
                  {formatUsd(monthly.expense + monthly.debt)}
                </p>
              </div>
              <div className="rounded-lg border border-border bg-card p-6">
                <h3 className="mb-2 text-sm font-medium text-muted-foreground">Net (monthly)</h3>
                <p className="text-3xl font-bold text-sky-700 dark:text-sky-400">
                  {formatUsd(monthly.net)}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="rounded-lg border border-border bg-card p-6">
                <h2 className="mb-4 text-xl font-semibold">
                  {tag ? `Tagged ${tag}` : 'Recent'} transactions
                </h2>
                {recent.length === 0 ? (
                  <p className="text-muted-foreground">
                    No transactions yet.{' '}
                    <Link href="/workspace/documents" className="underline">
                      Upload a statement
                    </Link>{' '}
                    or{' '}
                    <Link href="/transactions/new" className="underline">
                      add one manually
                    </Link>
                    .
                  </p>
                ) : (
                  <ul className="space-y-3">
                    {recent.map((line) => (
                      <li
                        key={line.id}
                        className="flex items-start justify-between gap-3 border-b border-border pb-3 last:border-0"
                      >
                        <div>
                          <p className="font-medium">{line.label}</p>
                          <p className="text-xs text-muted-foreground">{line.date.slice(0, 10)}</p>
                          <LineHashtags line={line} basePath="/dashboard" />
                        </div>
                        <p
                          className={
                            line.flow === 'income'
                              ? 'font-semibold text-emerald-700 dark:text-emerald-400'
                              : 'font-semibold text-rose-700 dark:text-rose-400'
                          }
                        >
                          {line.flow === 'income' ? '+' : '-'}
                          {formatUsd(
                            toMonthlyAmount(line.amount, line.frequency ?? 'monthly'),
                          )}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="rounded-lg border border-border bg-card p-6">
                <h2 className="mb-4 text-xl font-semibold">Quick actions</h2>
                <div className="space-y-3">
                  <Link
                    href="/workspace/documents"
                    className="block rounded-lg bg-primary px-4 py-3 text-center text-primary-foreground hover:bg-primary/90"
                  >
                    Upload statement
                  </Link>
                  <Link
                    href="/workspace/hub"
                    className="block rounded-lg bg-secondary px-4 py-3 text-center text-secondary-foreground hover:bg-secondary/80"
                  >
                    Entity hub (Credit · Bank · Tax)
                  </Link>
                  <Link
                    href="/workspace/credit"
                    className="block rounded-lg border border-input px-4 py-3 text-center hover:bg-accent"
                  >
                    Credit health & disputes
                  </Link>
                  <Link
                    href="/transactions/new"
                    className="block rounded-lg border border-input px-4 py-3 text-center hover:bg-accent"
                  >
                    Add transaction
                  </Link>
                  <Link
                    href="/workspace"
                    className="block rounded-lg border border-input px-4 py-3 text-center hover:bg-accent"
                  >
                    Open workspace
                  </Link>
                  <Link
                    href="/forecast"
                    className="block rounded-lg border border-input px-4 py-3 text-center hover:bg-accent"
                  >
                    Forecast
                  </Link>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <AppLayout>
      <Suspense fallback={<div className="p-8 text-muted-foreground">Loading dashboard…</div>}>
        <DashboardBody />
      </Suspense>
    </AppLayout>
  );
}
