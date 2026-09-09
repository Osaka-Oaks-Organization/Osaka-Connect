'use client';

import { useEffect, useMemo, useState } from 'react';
import { SEED_CATEGORIES } from '@/domain/pf/categories';
import { money } from '@/lib/money-format';
import { VendorMark } from '@/components/vendor-mark';

type Txn = {
  id: string;
  posted_date: string;
  merchant_clean: string | null;
  merchant_raw: string | null;
  amount: string;
  category_slug: string;
  category_source: string;
  is_transfer: boolean;
};

export function TransactionLedger() {
  const [txns, setTxns] = useState<Txn[]>([]);
  const [missing, setMissing] = useState(false);
  const [merchant, setMerchant] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);

  async function load() {
    const r = await fetch('/api/pf/transactions');
    const j = await r.json();
    setMissing(Boolean(j.missingSchema));
    setTxns(j.transactions ?? []);
  }

  useEffect(() => {
    load().catch(() => undefined);
  }, []);

  const grouped = useMemo(() => {
    const map = new Map<string, Txn[]>();
    for (const t of txns) {
      const day = String(t.posted_date).slice(0, 10);
      if (q && !`${t.merchant_clean} ${t.merchant_raw} ${t.category_slug}`.toLowerCase().includes(q.toLowerCase())) {
        continue;
      }
      map.set(day, [...(map.get(day) ?? []), t]);
    }
    return [...map.entries()];
  }, [txns, q]);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await fetch('/api/pf/transactions', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          merchant_raw: merchant,
          amount: Number(amount),
          posted_date: date,
        }),
      });
      setMerchant('');
      setAmount('');
      await load();
    } finally {
      setBusy(false);
    }
  }

  async function recat(id: string, category_slug: string) {
    await fetch('/api/pf/transactions', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ id, category_slug }),
    });
    await load();
  }

  async function negotiate(t: Txn) {
    await fetch('/api/pf/tickets', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        merchant: t.merchant_clean || t.merchant_raw,
        amount: Math.abs(Number(t.amount)),
      }),
    });
    alert('Work ticket opened. This app does not call providers — that is a human ops product.');
  }

  return (
    <div className="space-y-6">
      {missing ? (
        <p className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-3 py-2">
          Run schema/002_personal_finance.sql on DATABASE_URL first.
        </p>
      ) : null}

      <form onSubmit={add} className="flex flex-wrap gap-2 items-end">
        <label className="text-sm flex-1 min-w-[12rem]">
          Merchant
          <input
            className="mt-1 w-full px-3 py-2 border border-input rounded-md bg-background"
            value={merchant}
            onChange={(e) => setMerchant(e.target.value)}
            placeholder="SQ *BLUE BOTTLE 8829"
            required
          />
        </label>
        <label className="text-sm">
          Amount (negative = spend)
          <input
            className="mt-1 w-full px-3 py-2 border border-input rounded-md bg-background tabular-nums"
            type="number"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="-6.50"
            required
          />
        </label>
        <label className="text-sm">
          Date
          <input
            className="mt-1 w-full px-3 py-2 border border-input rounded-md bg-background"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </label>
        <button
          disabled={busy}
          className="px-4 py-2 rounded-md bg-primary text-primary-foreground disabled:opacity-50"
        >
          Add
        </button>
      </form>

      <input
        className="w-full px-3 py-2 border border-input rounded-md bg-background"
        placeholder="Search merchant or category"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />

      {grouped.length === 0 ? (
        <p className="text-sm text-muted-foreground py-8 text-center">
          No transactions. Upload a statement or add a row. Amounts use tabular figures so decimals
          line up.
        </p>
      ) : (
        grouped.map(([day, rows]) => (
          <section key={day}>
            <h2 className="text-xs uppercase tracking-wide text-muted-foreground mb-2">{day}</h2>
            <ul className="divide-y divide-border rounded-lg border border-border bg-card">
              {rows.map((t) => {
                const amt = Number(t.amount);
                return (
                  <li key={t.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                    <div className="min-w-0 flex-1 flex items-center gap-2">
                      <VendorMark vendor={t.merchant_clean || t.merchant_raw} />
                      <div className="min-w-0">
                      <p className="font-medium truncate">
                        {t.merchant_clean || t.merchant_raw || 'Unknown'}
                      </p>
                      {t.merchant_raw && t.merchant_clean !== t.merchant_raw ? (
                        <p className="text-xs text-muted-foreground truncate">{t.merchant_raw}</p>
                      ) : null}
                      </div>
                    </div>
                    <select
                      className="text-xs border border-input rounded-full px-2 py-1 bg-background"
                      value={t.category_slug}
                      onChange={(e) => recat(t.id, e.target.value)}
                      title={`source: ${t.category_source}`}
                    >
                      {SEED_CATEGORIES.map((c) => (
                        <option key={c.slug} value={c.slug}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                    <span
                      className={`tabular-nums font-medium w-28 text-right ${
                        amt > 0 ? 'text-emerald-700' : 'text-foreground'
                      }`}
                    >
                      {money(amt, { signed: true })}
                    </span>
                    {amt < 0 && t.category_slug === 'bills' ? (
                      <button
                        type="button"
                        className="text-xs underline text-muted-foreground"
                        onClick={() => negotiate(t)}
                      >
                        Negotiate
                      </button>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}
