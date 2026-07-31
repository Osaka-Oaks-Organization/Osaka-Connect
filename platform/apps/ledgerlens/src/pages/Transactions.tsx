import { useEffect, useState } from 'react';
import { TransactionTable } from './Dashboard';
import { api } from '../lib/api';
import type { Transaction } from '../types';

export function Transactions() {
  const [items, setItems] = useState<Transaction[]>([]);
  const [query, setQuery] = useState('');
  useEffect(() => { api.transactions().then(setItems).catch(() => undefined); }, []);
  const filtered = items.filter(item => `${item.merchant} ${item.category}`.toLowerCase().includes(query.toLowerCase()));
  return <><PageHeader title="Transactions" text="Review, search, and categorize your financial activity." /><section className="panel"><label className="mb-6 block"><span className="sr-only">Search transactions</span><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search transactions…" className="w-full max-w-md rounded-xl border border-stone-200 bg-transparent px-4 py-2.5 text-sm dark:border-white/10" /></label>{filtered.length ? <TransactionTable transactions={filtered} /> : <p className="muted py-12 text-center">No matching transactions found.</p>}</section></>;
}

export function PageHeader({ title, text }: { title: string; text: string }) { return <header className="mb-8"><h1 className="text-3xl font-bold tracking-tight">{title}</h1><p className="muted mt-2">{text}</p></header>; }
