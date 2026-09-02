import { Metadata } from 'next';
import { AppLayout } from '@/components/app-layout';
import { DashboardFinance } from '@/components/dashboard-finance';
import { DashboardEnginePanel } from '@/components/dashboard-engine-panel';
import { InsightFeed } from '@/components/insight-feed';
import { SubscriptionsPanel } from '@/components/subscriptions-panel';

export const metadata: Metadata = {
  title: 'Dashboard | LedgerLens',
  description: 'Net worth, safe to spend, and top budgets',
};

export default function DashboardPage() {
  return (
    <AppLayout>
      <div className="min-h-screen bg-background">
        <div className="container mx-auto px-4 py-8 max-w-3xl">
          <h1 className="text-3xl font-bold mb-8">Dashboard</h1>
          <div className="mb-8">
            <InsightFeed />
          </div>
          <DashboardFinance />
          <section className="mt-10">
            <h2 className="text-lg font-semibold mb-3">Recurring charges</h2>
            <SubscriptionsPanel />
          </section>
          <div className="mt-10">
            <DashboardEnginePanel />
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
