import { Metadata } from 'next';
import { AppLayout } from '@/components/app-layout';
import { ForecastEnginePanel } from '@/components/forecast-engine-panel';

export const metadata: Metadata = {
  title: 'Forecast | LedgerLens',
  description: '30-90 day financial forecast',
};

export default function ForecastPage() {
  return (
    <AppLayout>
      <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-4xl font-bold mb-8">Financial Forecast</h1>

        <div className="bg-card border border-border rounded-lg p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4">Forecast Settings</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">Period</label>
              <select className="w-full px-4 py-2 border border-input bg-background rounded-lg">
                <option>30 days</option>
                <option>60 days</option>
                <option>90 days</option>
                <option>6 months</option>
                <option>1 year</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Based on</label>
              <select className="w-full px-4 py-2 border border-input bg-background rounded-lg">
                <option>Last 30 days average</option>
                <option>Last 60 days average</option>
                <option>Last 90 days average</option>
                <option>Custom</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Confidence</label>
              <select className="w-full px-4 py-2 border border-input bg-background rounded-lg">
                <option>Conservative</option>
                <option>Moderate</option>
                <option>Optimistic</option>
              </select>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          <div className="bg-card border border-border rounded-lg p-6">
            <h2 className="text-xl font-semibold mb-4">Projected Cash Flow</h2>
            <div className="h-64 flex items-center justify-center text-muted-foreground">
              Chart placeholder - Add chart library
            </div>
          </div>

          <div className="bg-card border border-border rounded-lg p-6">
            <h2 className="text-xl font-semibold mb-4">30-Day Projection</h2>
            <div className="space-y-4">
              <div className="flex justify-between items-center pb-3 border-b border-border">
                <span className="text-sm font-medium">Starting Balance</span>
                <span className="font-semibold">$0.00</span>
              </div>
              <div className="flex justify-between items-center pb-3 border-b border-border">
                <span className="text-sm font-medium text-green-600">+ Expected Income</span>
                <span className="font-semibold text-green-600">$0.00</span>
              </div>
              <div className="flex justify-between items-center pb-3 border-b border-border">
                <span className="text-sm font-medium text-red-600">- Expected Expenses</span>
                <span className="font-semibold text-red-600">$0.00</span>
              </div>
              <div className="flex justify-between items-center pt-2">
                <span className="font-semibold">Ending Balance</span>
                <span className="text-2xl font-bold text-blue-600">$0.00</span>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-card border border-border rounded-lg p-6">
          <h2 className="text-xl font-semibold mb-4">Monthly Breakdown</h2>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-b border-border">
                <tr>
                  <th className="text-left py-3 px-4 font-semibold">Month</th>
                  <th className="text-right py-3 px-4 font-semibold">Income</th>
                  <th className="text-right py-3 px-4 font-semibold">Expenses</th>
                  <th className="text-right py-3 px-4 font-semibold">Net</th>
                  <th className="text-right py-3 px-4 font-semibold">Balance</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td colSpan={5} className="text-center py-8 text-muted-foreground">
                    Add transactions to generate forecast
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
        <ForecastEnginePanel />
      </div>
    </div>
    </AppLayout>
  );
}
