import { Metadata } from 'next';
import { AppLayout } from '@/components/app-layout';

export const metadata: Metadata = {
  title: 'Settings | LedgerLens',
  description: 'Application settings and preferences',
};

export default function SettingsPage() {
  return (
    <AppLayout>
      <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <h1 className="text-4xl font-bold mb-8">Settings</h1>

        <div className="space-y-6">
          <div className="bg-card border border-border rounded-lg p-6">
            <h2 className="text-xl font-semibold mb-4">Profile</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Display Name</label>
                <input
                  type="text"
                  placeholder="Your name"
                  className="w-full px-4 py-2 border border-input bg-background rounded-lg focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Email</label>
                <input
                  type="email"
                  placeholder="your@email.com"
                  className="w-full px-4 py-2 border border-input bg-background rounded-lg focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
            </div>
          </div>

          <div className="bg-card border border-border rounded-lg p-6">
            <h2 className="text-xl font-semibold mb-4">Preferences</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Currency</label>
                <select className="w-full px-4 py-2 border border-input bg-background rounded-lg">
                  <option>USD ($)</option>
                  <option>EUR (€)</option>
                  <option>GBP (£)</option>
                  <option>JPY (¥)</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Date Format</label>
                <select className="w-full px-4 py-2 border border-input bg-background rounded-lg">
                  <option>MM/DD/YYYY</option>
                  <option>DD/MM/YYYY</option>
                  <option>YYYY-MM-DD</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">First Day of Week</label>
                <select className="w-full px-4 py-2 border border-input bg-background rounded-lg">
                  <option>Sunday</option>
                  <option>Monday</option>
                </select>
              </div>
            </div>
          </div>

          <div className="bg-card border border-border rounded-lg p-6">
            <h2 className="text-xl font-semibold mb-4">Notifications</h2>
            <div className="space-y-3">
              <label className="flex items-center gap-3">
                <input type="checkbox" className="w-4 h-4" />
                <span className="text-sm">Email notifications for transactions</span>
              </label>
              <label className="flex items-center gap-3">
                <input type="checkbox" className="w-4 h-4" />
                <span className="text-sm">Budget alerts</span>
              </label>
              <label className="flex items-center gap-3">
                <input type="checkbox" className="w-4 h-4" />
                <span className="text-sm">Monthly summary reports</span>
              </label>
            </div>
          </div>

          <div className="bg-card border border-border rounded-lg p-6">
            <h2 className="text-xl font-semibold mb-4">Data & Privacy</h2>
            <div className="space-y-3">
              <button className="w-full px-4 py-2 border border-input rounded-lg hover:bg-accent transition text-left">
                Export Data
              </button>
              <button className="w-full px-4 py-2 border border-input rounded-lg hover:bg-accent transition text-left">
                Download Activity Log
              </button>
              <button className="w-full px-4 py-2 border border-destructive text-destructive rounded-lg hover:bg-destructive hover:text-destructive-foreground transition text-left">
                Delete Account
              </button>
            </div>
          </div>

          <div className="flex justify-end gap-4">
            <button className="px-6 py-2 border border-input rounded-lg hover:bg-accent transition">
              Cancel
            </button>
            <button className="px-6 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition">
              Save Changes
            </button>
          </div>
        </div>
      </div>
    </div>
    </AppLayout>
  );
}
