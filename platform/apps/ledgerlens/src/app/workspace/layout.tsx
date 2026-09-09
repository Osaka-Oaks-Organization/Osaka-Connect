'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LedgerSyncBar } from '@/components/ledger-sync-bar';

export default function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  const tabs = [
    { href: '/workspace', label: 'Overview', icon: 'home' },
    { href: '/workspace/budget', label: 'Budget', icon: 'account_balance_wallet' },
    { href: '/workspace/insights', label: 'Insights', icon: 'lightbulb' },
    { href: '/workspace/documents', label: 'Documents', icon: 'upload_file' },
    { href: '/workspace/math', label: 'Math Lab', icon: 'calculate' },
    { href: '/workspace/credit', label: 'Credit', icon: 'credit_score' },
    { href: '/workspace/disputes', label: 'Disputes', icon: 'gavel' },
  ];

  const isActive = (href: string) => {
    if (href === '/workspace') {
      return pathname === '/workspace';
    }
    return pathname?.startsWith(href);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Workspace Navigation Tabs */}
      <div className="border-b border-border bg-surface-container">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="flex gap-2 overflow-x-auto py-2" aria-label="Workspace sections">
            {tabs.map((tab) => (
              <Link
                key={tab.href}
                href={tab.href}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg whitespace-nowrap transition-colors ${
                  isActive(tab.href)
                    ? 'bg-primary text-on-primary font-semibold'
                    : 'text-on-surface-variant hover:bg-surface-container-high'
                }`}
              >
                <span className="material-symbols-outlined text-sm">
                  {tab.icon}
                </span>
                {tab.label}
              </Link>
            ))}
          </nav>
        </div>
      </div>

      {/* Page Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <LedgerSyncBar />
        {children}
      </main>
    </div>
  );
}
