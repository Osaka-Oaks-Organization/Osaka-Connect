import { Metadata } from 'next';
import { AppLayout } from '@/components/app-layout';
import { InsightFeed } from '@/components/insight-feed';
import { GoalsBoard } from '@/components/goals-board';

export const metadata: Metadata = {
  title: 'Goals | LedgerLens',
  description: 'Savings goals and net-worth targets',
};

export default function GoalsPage() {
  return (
    <AppLayout>
      <div className="min-h-screen bg-background">
        <div className="container mx-auto px-4 py-8 max-w-3xl">
          <h1 className="text-3xl font-bold mb-6">Goals</h1>
          <div className="mb-8">
            <InsightFeed />
          </div>
          <GoalsBoard />
        </div>
      </div>
    </AppLayout>
  );
}
