import { Metadata } from 'next';
import { AppLayout } from '@/components/app-layout';
import { DashboardEnginePanel } from '@/components/dashboard-engine-panel';
import { DemoRouteMap } from '@/components/demo-route-map';

export const metadata: Metadata = {
  title: 'Dashboard | LedgerLens',
  description: 'Your financial dashboard overview',
};

export default function DashboardPage() {
  return (
    <AppLayout>
      <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-4xl font-bold mb-8">Dashboard</h1>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="p-6 bg-card border border-border rounded-lg">
            <h3 className="text-sm font-medium text-muted-foreground mb-2">Total Income</h3>
            <p className="text-3xl font-bold text-green-600">$0.00</p>
          </div>
          
          <div className="p-6 bg-card border border-border rounded-lg">
            <h3 className="text-sm font-medium text-muted-foreground mb-2">Total Expenses</h3>
            <p className="text-3xl font-bold text-red-600">$0.00</p>
          </div>
          
          <div className="p-6 bg-card border border-border rounded-lg">
            <h3 className="text-sm font-medium text-muted-foreground mb-2">Net Balance</h3>
            <p className="text-3xl font-bold text-blue-600">$0.00</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="p-6 bg-card border border-border rounded-lg">
            <h2 className="text-xl font-semibold mb-4">Recent Transactions</h2>
            <p className="text-muted-foreground">No transactions yet</p>
          </div>
          
          <div className="p-6 bg-card border border-border rounded-lg">
            <h2 className="text-xl font-semibold mb-4">Quick Actions</h2>
            <div className="space-y-3">
              <a href="/workspace/documents" className="block px-4 py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition text-center">
                Upload Statement
              </a>
              <a href="/transactions/new" className="block px-4 py-3 bg-secondary text-secondary-foreground rounded-lg hover:bg-secondary/80 transition text-center">
                Add Transaction
              </a>
              <a href="/workspace/budget" className="block px-4 py-3 border border-input rounded-lg hover:bg-accent transition text-center">
                View Budget
              </a>
            </div>
          </div>
        </div>

        <DashboardEnginePanel />
        <DemoRouteMap />
      </div>
    </div>
    </AppLayout>
  );
}
