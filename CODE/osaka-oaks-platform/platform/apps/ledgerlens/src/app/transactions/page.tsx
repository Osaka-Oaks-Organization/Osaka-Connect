'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { useSession } from 'next-auth/react';
import { AppLayout } from '@/components/app-layout';
import { PlaidLinkButton } from '@/components/plaid-link-button';
import { useLedgerStore } from '@/components/ledger-ui';
import { formatUsd, type MoneyFlow } from '@/domain/finance';
import { findRecurringPatterns, type PatternTransaction } from '@/domain/transaction-patterns';

type PlaidRow = {
  transaction_id: string;
  name: string;
  merchant_name: string | null;
  amount: string;
  iso_currency_code: string | null;
  transaction_date: string;
  authorized_date: string | null;
  pending: boolean;
  personal_finance_category: { primary?: string; detailed?: string } | null;
  account_name: string | null;
  account_mask: string | null;
  account_type: string | null;
  institution_name: string | null;
  location: { address?: string; city?: string; region?: string; postal_code?: string } | null;
  website: string | null;
  user_category: string | null;
  user_labels: string[];
};

function locationLine(row: PlaidRow) {
  const l = row.location;
  return l ? [l.address, l.city, l.region, l.postal_code].filter(Boolean).join(', ') : '';
}
function category(row: PlaidRow) {
  return (
    row.user_category ||
    row.personal_finance_category?.detailed ||
    row.personal_finance_category?.primary ||
    'Uncategorized'
  )
    .replaceAll('_', ' ')
    .toLowerCase();
}

export default function TransactionsPage() {
  const { status } = useSession();
  const { lines, hydrated } = useLedgerStore();
  const [plaid, setPlaid] = useState<PlaidRow[]>([]);
  const [query, setQuery] = useState('');
  const [flow, setFlow] = useState<'all' | MoneyFlow>('all');
  const [loadingBanks, setLoadingBanks] = useState(false);
  const [bankError, setBankError] = useState<string | null>(null);

  async function loadPlaid() {
    if (status !== 'authenticated') return;
    setLoadingBanks(true);
    setBankError(null);
    try {
      const res = await fetch('/api/plaid/transactions?limit=1000', { cache: 'no-store' });
      const data = (await res.json()) as { transactions?: PlaidRow[]; error?: string };
      if (!res.ok) throw new Error(data.error ?? 'Could not load bank transactions');
      setPlaid(data.transactions ?? []);
    } catch (e) {
      setBankError(e instanceof Error ? e.message : 'Bank data unavailable');
    } finally {
      setLoadingBanks(false);
    }
  }
  useEffect(() => {
    void loadPlaid();
  }, [status]);

  async function setPlaidCategory(transactionId: string, nextCategory: string) {
    setPlaid((prev) =>
      prev.map((row) =>
        row.transaction_id === transactionId
          ? { ...row, user_category: nextCategory, user_labels: [nextCategory] }
          : row,
      ),
    );
    const res = await fetch('/api/plaid/transactions', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ transactionId, category: nextCategory, labels: [nextCategory] }),
    });
    if (!res.ok) {
      setBankError('Could not save that label');
      void loadPlaid();
    }
  }

  const rows = useMemo(() => {
    const bankRows = plaid.map((p) => {
      const bankFlow: MoneyFlow = Number(p.amount) < 0 ? 'income' : 'expense';
      return {
        id: p.transaction_id,
        source: 'plaid' as const,
        flow: bankFlow,
        merchant: p.merchant_name || p.name,
        title: p.name,
        amount: Math.abs(Number(p.amount)),
        date: p.transaction_date,
        authorizedDate: p.authorized_date,
        category: category(p),
        account: [
          p.institution_name,
          p.account_name,
          p.account_mask ? `•••• ${p.account_mask}` : null,
        ]
          .filter(Boolean)
          .join(' · '),
        location: locationLine(p),
        pending: p.pending,
        website: p.website,
      };
    });
    const ledgerRows = lines.map((l) => ({
      id: l.id,
      source: 'ledger' as const,
      flow: l.flow,
      merchant: String(l.metadata?.merchantName || l.metadata?.company || l.label),
      title: l.label,
      amount: Math.abs(l.amount),
      date: l.date.slice(0, 10),
      authorizedDate: null,
      category: l.category,
      account: String(l.metadata?.accountName || l.sourceDoc || 'Manual / document'),
      location: String(l.metadata?.location || ''),
      pending: false,
      website: null,
    }));
    let all = [...bankRows, ...ledgerRows].sort((a, b) => b.date.localeCompare(a.date));
    if (flow !== 'all') all = all.filter((r) => r.flow === flow);
    const q = query.trim().toLowerCase();
    if (q)
      all = all.filter((r) =>
        [r.merchant, r.title, r.category, r.account, r.location].some((v) =>
          v.toLowerCase().includes(q),
        ),
      );
    return all;
  }, [plaid, lines, flow, query]);

  const patterns = useMemo(
    () =>
      findRecurringPatterns(
        rows.map((r): PatternTransaction => ({
          id: r.id,
          merchant: r.merchant,
          amount: r.amount,
          date: r.date,
          flow: r.flow === 'income' ? 'income' : 'expense',
          category: r.category,
        })),
      ),
    [rows],
  );
  const totals = useMemo(
    () =>
      rows.reduce(
        (a, r) => {
          a[r.flow === 'income' ? 'income' : 'spent'] += r.amount;
          return a;
        },
        { income: 0, spent: 0 },
      ),
    [rows],
  );

  return (
    <AppLayout>
      <div className="space-y-6">
        <header className="rounded-2xl border border-border bg-card p-6 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.16em] text-primary">
                Money activity
              </p>
              <h1 className="mt-1 text-3xl font-bold sm:text-4xl">Transactions</h1>
              <p className="mt-2 max-w-2xl text-muted-foreground">
                See what was spent, who received it, when it happened, where it happened, and which
                bank or card was used.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <PlaidLinkButton label="Connect bank or card" onLinked={() => void loadPlaid()} />
              <Link href="/transactions/insights" className="btn btn-ghost">
                Insights
              </Link>
              <Link href="/workspace/plaid" className="btn btn-ghost">
                Manage banks
              </Link>
              <Link href="/transactions/new" className="btn btn-ghost">
                Add manually
              </Link>
            </div>
          </div>
          {bankError ? (
            <div className="mt-4 rounded-lg border border-amber-400/40 bg-amber-500/10 p-3 text-sm">
              <strong>Plaid needs attention:</strong> {bankError}.{' '}
              <Link className="underline" href="/workspace/plaid">
                Open setup and diagnostics
              </Link>
              .
            </div>
          ) : null}
        </header>

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Metric
            title="Money in"
            value={formatUsd(totals.income)}
            note={`${rows.filter((r) => r.flow === 'income').length} deposits`}
            tone="income"
          />
          <Metric
            title="Money out"
            value={formatUsd(totals.spent)}
            note={`${rows.filter((r) => r.flow !== 'income').length} payments`}
            tone="expense"
          />
          <Metric
            title="Recurring patterns"
            value={String(patterns.length)}
            note="subscriptions, bills, and income"
          />
          <Metric
            title="Connected data"
            value={plaid.length ? `${plaid.length} bank rows` : 'No bank rows'}
            note={loadingBanks ? 'Refreshing Plaid…' : 'plus uploaded/manual records'}
          />
        </section>

        {patterns.length ? (
          <section className="rounded-2xl border border-border bg-card p-5">
            <div className="mb-4 flex items-end justify-between">
              <div>
                <h2 className="text-xl font-bold">Recurring money</h2>
                <p className="text-sm text-muted-foreground">
                  Pattern suggestions—confirm before treating them as scheduled.
                </p>
              </div>
            </div>
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {patterns.slice(0, 6).map((p) => (
                <div key={p.key} className="rounded-xl border border-border bg-background p-4">
                  <div className="flex justify-between gap-3">
                    <strong>{p.merchant}</strong>
                    <span
                      className={`rounded-full px-2 py-1 text-xs font-semibold ${p.flow === 'income' ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'}`}
                    >
                      {p.cadence}
                    </span>
                  </div>
                  <p className="mt-2 text-2xl font-bold">{formatUsd(p.averageAmount)}</p>
                  <p className="text-xs text-muted-foreground">
                    {p.count} matches · {Math.round(p.confidence * 100)}% confidence
                    {p.nextExpectedDate ? ` · next near ${p.nextExpectedDate}` : ''}
                  </p>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        <section className="rounded-2xl border border-border bg-card p-5">
          <div className="mb-5 flex flex-wrap gap-3">
            <input
              className="min-w-[240px] flex-1 rounded-lg border border-input bg-background px-4 py-2.5"
              placeholder="Search merchant, company, card, place, or label"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <select
              className="rounded-lg border border-input bg-background px-4 py-2.5"
              value={flow}
              onChange={(e) => setFlow(e.target.value as typeof flow)}
            >
              <option value="all">All activity</option>
              <option value="income">Income</option>
              <option value="expense">Expenses</option>
              <option value="debt">Debt</option>
            </select>
          </div>
          {!hydrated || loadingBanks ? (
            <p className="py-12 text-center text-muted-foreground">Loading transactions…</p>
          ) : rows.length === 0 ? (
            <div className="py-14 text-center">
              <h2 className="text-xl font-bold">No transactions to review yet</h2>
              <p className="mx-auto mt-2 max-w-xl text-muted-foreground">
                Connect Plaid, run “Sync transactions” in Banks, or upload a statement. LedgerLens
                will then organize merchant, account, date, location, labels, and recurring
                patterns.
              </p>
              <div className="mt-5 flex justify-center gap-2">
                <Link href="/workspace/plaid" className="btn btn-primary">
                  Open Plaid
                </Link>
                <Link href="/workspace/documents" className="btn btn-ghost">
                  Upload statement
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid gap-3">
              {rows.map((r) => (
                <article
                  key={`${r.source}:${r.id}`}
                  className="rounded-xl border border-border bg-background p-4 transition hover:border-primary/50"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-lg font-bold">{r.merchant}</h3>
                        {r.pending ? (
                          <span className="rounded-full bg-amber-500/15 px-2 py-1 text-xs text-amber-700">
                            Pending
                          </span>
                        ) : null}
                        {r.source === 'plaid' ? (
                          <select
                            aria-label={`Label ${r.merchant}`}
                            className="rounded-full border border-border bg-muted px-2 py-1 text-xs capitalize"
                            value={r.category}
                            onChange={(e) => void setPlaidCategory(r.id, e.target.value)}
                          >
                            <option value={r.category}>{r.category}</option>
                            <option value="groceries">Groceries</option>
                            <option value="dining">Dining</option>
                            <option value="housing">Housing</option>
                            <option value="utilities">Utilities</option>
                            <option value="transportation">Transportation</option>
                            <option value="healthcare">Healthcare</option>
                            <option value="subscription">Subscription</option>
                            <option value="business expense">Business expense</option>
                            <option value="income">Income</option>
                            <option value="transfer">Transfer</option>
                          </select>
                        ) : (
                          <span className="rounded-full bg-muted px-2 py-1 text-xs capitalize">
                            {r.category}
                          </span>
                        )}
                      </div>
                      {r.title !== r.merchant ? (
                        <p className="text-sm text-muted-foreground">{r.title}</p>
                      ) : null}
                      <div className="mt-3 grid gap-2 text-sm sm:grid-cols-3">
                        <Detail
                          title="When"
                          value={
                            r.date +
                            (r.authorizedDate && r.authorizedDate !== r.date
                              ? ` · authorized ${r.authorizedDate}`
                              : '')
                          }
                        />
                        <Detail title="Paid with" value={r.account} />
                        <Detail
                          title="Where"
                          value={
                            r.location ||
                            (r.website ? `Online · ${r.website}` : 'Location not supplied')
                          }
                        />
                      </div>
                    </div>
                    <div className="text-right">
                      <p
                        className={`text-xl font-bold ${r.flow === 'income' ? 'text-emerald-600' : 'text-rose-600'}`}
                      >
                        {r.flow === 'income' ? '+' : '−'}
                        {formatUsd(r.amount)}
                      </p>
                      <p className="text-xs uppercase tracking-wide text-muted-foreground">
                        {r.source}
                      </p>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </AppLayout>
  );
}

function Metric({
  title,
  value,
  note,
  tone,
}: {
  title: string;
  value: string;
  note: string;
  tone?: 'income' | 'expense';
}) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
      <p className="text-sm text-muted-foreground">{title}</p>
      <p
        className={`mt-1 text-2xl font-bold ${tone === 'income' ? 'text-emerald-600' : tone === 'expense' ? 'text-rose-600' : ''}`}
      >
        {value}
      </p>
      <p className="mt-1 text-xs text-muted-foreground">{note}</p>
    </div>
  );
}
function Detail({ title, value }: { title: string; value: string }) {
  return (
    <div>
      <span className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {title}
      </span>
      <span>{value}</span>
    </div>
  );
}
