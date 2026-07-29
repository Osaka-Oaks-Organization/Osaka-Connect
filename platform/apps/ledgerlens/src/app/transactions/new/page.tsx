import { Metadata } from 'next';
import { AppLayout } from '@/components/app-layout';

export const metadata: Metadata = {
  title: 'Add Transaction | LedgerLens',
  description: 'Add a new transaction',
};

export default function NewTransactionPage() {
  return (
    <AppLayout>
      <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8 max-w-2xl">
        <h1 className="text-4xl font-bold mb-8">Add Transaction</h1>

        <form className="bg-card border border-border rounded-lg p-6 space-y-6">
          <div>
            <label htmlFor="date" className="block text-sm font-medium mb-2">
              Date
            </label>
            <input
              type="date"
              id="date"
              className="w-full px-4 py-2 border border-input bg-background rounded-lg focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>

          <div>
            <label htmlFor="description" className="block text-sm font-medium mb-2">
              Description
            </label>
            <input
              type="text"
              id="description"
              placeholder="e.g. Grocery shopping"
              className="w-full px-4 py-2 border border-input bg-background rounded-lg focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>

          <div>
            <label htmlFor="amount" className="block text-sm font-medium mb-2">
              Amount
            </label>
            <div className="relative">
              <span className="absolute left-3 top-2.5 text-muted-foreground">$</span>
              <input
                type="number"
                id="amount"
                step="0.01"
                placeholder="0.00"
                className="w-full pl-8 pr-4 py-2 border border-input bg-background rounded-lg focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
          </div>

          <div>
            <label htmlFor="category" className="block text-sm font-medium mb-2">
              Category
            </label>
            <select
              id="category"
              className="w-full px-4 py-2 border border-input bg-background rounded-lg focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <option>Select category...</option>
              <option>Income</option>
              <option>Food & Dining</option>
              <option>Transportation</option>
              <option>Shopping</option>
              <option>Bills & Utilities</option>
              <option>Healthcare</option>
              <option>Entertainment</option>
              <option>Other</option>
            </select>
          </div>

          <div>
            <label htmlFor="type" className="block text-sm font-medium mb-2">
              Type
            </label>
            <select
              id="type"
              className="w-full px-4 py-2 border border-input bg-background rounded-lg focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <option>Expense</option>
              <option>Income</option>
            </select>
          </div>

          <div>
            <label htmlFor="notes" className="block text-sm font-medium mb-2">
              Notes (optional)
            </label>
            <textarea
              id="notes"
              rows={3}
              placeholder="Add any additional details..."
              className="w-full px-4 py-2 border border-input bg-background rounded-lg focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>

          <div className="flex gap-4">
            <button
              type="submit"
              className="flex-1 px-6 py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition font-semibold"
            >
              Save Transaction
            </button>
            <a
              href="/transactions"
              className="px-6 py-3 border border-input rounded-lg hover:bg-accent transition"
            >
              Cancel
            </a>
          </div>
        </form>
      </div>
    </div>
    </AppLayout>
  );
}
