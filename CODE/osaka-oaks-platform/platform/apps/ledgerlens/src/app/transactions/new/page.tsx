'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { AppLayout } from '@/components/app-layout';
import { useLedgerStore } from '@/components/ledger-ui';
import type { MoneyFlow } from '@/domain/finance';

export default function NewTransactionPage() {
  const router = useRouter();
  const { addLine } = useLedgerStore();
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [label, setLabel] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('general');
  const [flow, setFlow] = useState<MoneyFlow>('expense');
  const [tags, setTags] = useState('manual,transactions');
  const [error, setError] = useState<string | null>(null);

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const n = Number(amount);
    if (!label.trim() || !Number.isFinite(n) || n === 0) {
      setError('Enter a label and a non-zero amount.');
      return;
    }
    const extraTags = tags
      .split(/[,\s#]+/)
      .map((t) => t.trim())
      .filter(Boolean);
    addLine({
      flow,
      label: label.trim(),
      amount: Math.abs(n),
      category: category.trim() || 'general',
      date,
      source: 'manual',
      frequency: 'monthly',
      tags: ['manual', 'transactions', ...extraTags],
    });
    router.push('/transactions');
  }

  return (
    <AppLayout>
      <div className="min-h-screen bg-background">
        <div className="container mx-auto max-w-2xl px-4 py-8">
          <h1 className="mb-2 text-4xl font-bold">Add transaction</h1>
          <p className="mb-8 text-sm text-muted-foreground">
            Saves into the shared ledger and routes to Dashboard, Workspace, and Forecast via colored hashtags.
          </p>

          <form
            onSubmit={onSubmit}
            className="space-y-6 rounded-lg border border-border bg-card p-6"
          >
            {error ? (
              <p className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {error}
              </p>
            ) : null}

            <div>
              <label htmlFor="date" className="mb-2 block text-sm font-medium">
                Date
              </label>
              <input
                type="date"
                id="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-lg border border-input bg-background px-4 py-2"
              />
            </div>

            <div>
              <label htmlFor="description" className="mb-2 block text-sm font-medium">
                Description
              </label>
              <input
                type="text"
                id="description"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="e.g. Grocery shopping"
                className="w-full rounded-lg border border-input bg-background px-4 py-2"
              />
            </div>

            <div>
              <label htmlFor="amount" className="mb-2 block text-sm font-medium">
                Amount
              </label>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-muted-foreground">$</span>
                <input
                  type="number"
                  id="amount"
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                  className="w-full rounded-lg border border-input bg-background py-2 pl-8 pr-4"
                />
              </div>
            </div>

            <div>
              <label htmlFor="category" className="mb-2 block text-sm font-medium">
                Category
              </label>
              <input
                id="category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-lg border border-input bg-background px-4 py-2"
              />
            </div>

            <div>
              <label htmlFor="type" className="mb-2 block text-sm font-medium">
                Type
              </label>
              <select
                id="type"
                value={flow}
                onChange={(e) => setFlow(e.target.value as MoneyFlow)}
                className="w-full rounded-lg border border-input bg-background px-4 py-2"
              >
                <option value="expense">Expense</option>
                <option value="income">Income</option>
                <option value="debt">Debt</option>
              </select>
            </div>

            <div>
              <label htmlFor="tags" className="mb-2 block text-sm font-medium">
                Extra hashtags (comma-separated)
              </label>
              <input
                id="tags"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                placeholder="manual, groceries"
                className="w-full rounded-lg border border-input bg-background px-4 py-2"
              />
            </div>

            <div className="flex gap-4">
              <button
                type="submit"
                className="flex-1 rounded-lg bg-primary px-6 py-3 font-semibold text-primary-foreground hover:bg-primary/90"
              >
                Save transaction
              </button>
              <Link
                href="/transactions"
                className="rounded-lg border border-input px-6 py-3 hover:bg-accent"
              >
                Cancel
              </Link>
            </div>
          </form>
        </div>
      </div>
    </AppLayout>
  );
}
