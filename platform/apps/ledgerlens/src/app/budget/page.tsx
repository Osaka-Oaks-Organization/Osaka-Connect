import { Metadata } from 'next';
import { AppLayout } from '@/components/app-layout';
import { BudgetBoard } from '@/components/budget-board';

export const metadata: Metadata = {
  title: 'Budget | LedgerLens',
  description: 'Forecast or envelope budgets',
};

export default function BudgetPage() {
  return (
    <AppLayout>
      <div className="min-h-screen bg-background">
        <div className="container mx-auto px-4 py-8 max-w-3xl">
          <h1 className="text-3xl font-bold mb-6">Budget</h1>
          <BudgetBoard />
        </div>
      </div>
    </AppLayout>
  );
}
