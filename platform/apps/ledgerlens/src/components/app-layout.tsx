'use client';

import { Navigation } from './navigation';
import { LedgerSyncBar } from './ledger-sync-bar';

export function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Navigation />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <LedgerSyncBar />
      </div>
      {children}
    </>
  );
}
