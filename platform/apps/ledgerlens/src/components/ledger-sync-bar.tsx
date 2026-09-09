'use client';

import Link from 'next/link';
import { useLedgerStore } from '@/components/ledger-provider';
import { formatUsd, periodTotals } from '@/domain/finance';

const LINKS = [
  { href: '/workspace', label: 'Track', flow: null },
  { href: '/workspace/budget', label: 'Budget', flow: null },
  { href: '/workspace/documents', label: 'Documents', flow: null },
  { href: '/transactions', label: 'Purchases', flow: null },
] as const;

export function LedgerSyncBar() {
  const { lines, hydrated, syncState } = useLedgerStore();
  const monthly = periodTotals(lines, 'monthly');
  if (!hydrated) return null;

  return (
    <div className="ledger-sync-bar" role="status">
      <p className="ledger-sync-totals">
        <strong>{lines.length}</strong> line{lines.length === 1 ? '' : 's'}
        <span className="pill income">Income {formatUsd(monthly.income)}</span>
        <span className="pill expense">Expense {formatUsd(monthly.expense)}</span>
        <span className="pill debt">Debt {formatUsd(monthly.debt)}</span>
        <span className={monthly.net >= 0 ? 'pos' : 'neg'}>Net {formatUsd(monthly.net)}</span>
      </p>
      <nav className="ledger-sync-links" aria-label="Synced pages">
        {LINKS.map((link) => (
          <Link key={link.href} href={link.href}>
            {link.label}
          </Link>
        ))}
      </nav>
      <p className="muted ledger-sync-note">
        {syncState === 'server' ? 'Saved to your account' : 'Saved on this device'} · monthly
        equivalent across Track, Budget, Documents, and Purchases
      </p>
    </div>
  );
}
