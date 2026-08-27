import { Metadata } from 'next';
import { AppLayout } from '@/components/app-layout';
import { TransactionLedger } from '@/components/transaction-ledger';

export const metadata: Metadata = {
  title: 'Transactions | LedgerLens',
  description: 'Categorize transactions in one tap',
};

export default function TransactionsPage() {
  return (
    <AppLayout>
      <div className="min-h-screen bg-background">
        <div className="container mx-auto px-4 py-8 max-w-3xl">
          <h1 className="text-3xl font-bold mb-6">Transactions</h1>
          <TransactionLedger />
        </div>
      </div>
    </AppLayout>
  );
}
