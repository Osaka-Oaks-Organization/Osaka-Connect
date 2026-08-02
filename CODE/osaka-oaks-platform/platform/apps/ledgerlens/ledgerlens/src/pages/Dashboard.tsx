import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import type { DashboardData } from '../types';

const fallback: DashboardData = {
  balance: 24840.5, income: 8420, spending: 5176.24, savingsRate: 38.5,
  monthlyCashflow: [3200, 4300, 3700, 5100, 4600, 6200],
  transactions: [
    { id: 'tx-1', merchant: 'Northstar Studio', category: 'Design', date: 'Jul 30, 2026', amount: -1240, status: 'Completed' },
    { id: 'tx-2', merchant: 'Acme Consulting', category: 'Income', date: 'Jul 29, 2026', amount: 4800, status: 'Completed' },
    { id: 'tx-3', merchant: 'Cloud Systems', category: 'Software', date: 'Jul 28, 2026', amount: -184.5, status: 'Pending' },
  ],
};

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

export function Dashboard() {
  const [data, setData] = useState(fallback);
  useEffect(() => { api.dashboard().then(setData).catch(() => undefined); }, []);
  const max = Math.max(...data.monthlyCashflow);
  return <>
    <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div><p className="mb-1 text-sm font-medium text-brand-600 dark:text-brand-400">Friday, July 31</p><h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Good morning, Jarrel.</h1><p className="muted mt-2">Here’s the story your money is telling today.</p></div>
      <button className="w-fit rounded-xl bg-ink px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90 dark:bg-brand-400 dark:text-ink">+ Add transaction</button>
    </header>

    <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Financial overview">
      <Stat label="Total balance" value={money.format(data.balance)} change="+4.8% this month" />
      <Stat label="Monthly income" value={money.format(data.income)} change="+12.2% vs June" />
      <Stat label="Monthly spending" value={money.format(data.spending)} change="62% of income" neutral />
      <Stat label="Savings rate" value={`${data.savingsRate}%`} change="Goal: 40%" neutral />
    </section>

    <section className="mt-4 grid gap-4 xl:grid-cols-[1.55fr_1fr]">
      <article className="panel min-h-80">
        <div className="flex items-start justify-between"><div><h2 className="font-semibold">Cash flow</h2><p className="muted mt-1 text-sm">Income after expenses</p></div><select className="rounded-lg border border-stone-200 bg-transparent px-2 py-1.5 text-sm dark:border-white/10" aria-label="Cash flow period"><option>6 months</option></select></div>
        <div className="mt-8 flex h-48 items-end justify-between gap-3 border-b border-stone-200 dark:border-white/10">
          {data.monthlyCashflow.map((value, index) => <div key={index} className="group flex h-full flex-1 items-end"><div title={money.format(value)} style={{ height: `${(value / max) * 88}%` }} className="w-full rounded-t-lg bg-stone-200 transition hover:bg-brand-400 dark:bg-white/10 dark:hover:bg-brand-400" /></div>)}
        </div>
        <div className="muted mt-3 flex justify-between text-xs">{['Feb','Mar','Apr','May','Jun','Jul'].map(m => <span key={m}>{m}</span>)}</div>
      </article>
      <article className="panel overflow-hidden">
        <div className="flex items-start justify-between"><div><h2 className="font-semibold">Spending plan</h2><p className="muted mt-1 text-sm">July budget progress</p></div><span className="rounded-full bg-brand-400/20 px-2 py-1 text-xs font-semibold text-brand-600 dark:text-brand-400">On track</span></div>
        <div className="relative mx-auto my-8 grid h-40 w-40 place-items-center rounded-full" style={{ background: 'conic-gradient(#7bd748 0 62%, rgba(120,120,120,.15) 62%)' }}><div className="grid h-28 w-28 place-items-center rounded-full bg-white text-center dark:bg-[#18201c]"><div><strong className="text-2xl">62%</strong><p className="muted text-xs">used</p></div></div></div>
        <div className="flex justify-between border-t border-stone-100 pt-4 text-sm dark:border-white/10"><span className="muted">Spent <strong className="block text-ink dark:text-white">{money.format(data.spending)}</strong></span><span className="muted text-right">Remaining <strong className="block text-ink dark:text-white">{money.format(data.income - data.spending)}</strong></span></div>
      </article>
    </section>

    <section className="panel mt-4 overflow-x-auto">
      <div className="mb-4 flex items-center justify-between"><div><h2 className="font-semibold">Recent transactions</h2><p className="muted mt-1 text-sm">Latest activity across your accounts</p></div><Link to="/transactions" className="text-sm font-semibold text-brand-600 dark:text-brand-400">View all →</Link></div>
      <TransactionTable transactions={data.transactions} />
    </section>
  </>;
}

function Stat({ label, value, change, neutral = false }: { label: string; value: string; change: string; neutral?: boolean }) { return <article className="panel"><p className="muted text-sm">{label}</p><strong className="mt-3 block text-2xl tracking-tight">{value}</strong><p className={`mt-3 text-xs font-medium ${neutral ? 'muted' : 'text-brand-600 dark:text-brand-400'}`}>{change}</p></article>; }

export function TransactionTable({ transactions }: { transactions: DashboardData['transactions'] }) { return <table className="w-full min-w-[620px] text-left text-sm"><thead className="muted border-b border-stone-100 text-xs uppercase tracking-wider dark:border-white/10"><tr><th className="pb-3 font-medium">Merchant</th><th className="pb-3 font-medium">Category</th><th className="pb-3 font-medium">Date</th><th className="pb-3 font-medium">Status</th><th className="pb-3 text-right font-medium">Amount</th></tr></thead><tbody>{transactions.map(tx => <tr key={tx.id} className="border-b border-stone-100 last:border-0 dark:border-white/10"><td className="py-4 font-medium">{tx.merchant}</td><td className="muted py-4">{tx.category}</td><td className="muted py-4">{tx.date}</td><td className="py-4"><span className={`rounded-full px-2 py-1 text-xs ${tx.status === 'Completed' ? 'bg-brand-400/15 text-brand-600 dark:text-brand-400' : 'bg-amber-100 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300'}`}>{tx.status}</span></td><td className={`py-4 text-right font-semibold ${tx.amount > 0 ? 'text-brand-600 dark:text-brand-400' : ''}`}>{tx.amount > 0 ? '+' : ''}{money.format(tx.amount)}</td></tr>)}</tbody></table>; }
