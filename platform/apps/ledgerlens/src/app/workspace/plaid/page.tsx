'use client';

import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';

export default function PlaidPage() {
  const { data: session, status } = useSession({
    required: true,
    onUnauthenticated() {
      window.location.href = '/api/auth/signin?callbackUrl=/workspace/plaid';
    },
  });

  if (status === 'loading') {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-gray-600">Loading...</div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Bank Accounts</h1>
          <p className="text-sm text-gray-600 mt-1">
            Connect and manage your financial accounts
          </p>
        </div>

        <button className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors shadow-sm">
          + Connect Bank Account
        </button>
      </div>

      {/* Empty State */}
      <div className="bg-white rounded-lg border-2 border-dashed border-gray-300 p-12 text-center">
        <div className="text-6xl mb-4">🏦</div>
        <h3 className="text-lg font-semibold text-gray-900 mb-2">
          No accounts connected
        </h3>
        <p className="text-sm text-gray-600 mb-6 max-w-md mx-auto">
          Connect your bank accounts to automatically import transactions, track
          balances, and manage payment due dates.
        </p>
        <button className="px-6 py-3 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors shadow-sm">
          Connect Your First Account
        </button>
      </div>

      {/* Features */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6">
        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <div className="text-3xl mb-2">🔄</div>
          <h3 className="text-sm font-semibold text-gray-900 mb-1">
            Auto-Sync Transactions
          </h3>
          <p className="text-xs text-gray-600">
            Automatically import new transactions from your connected accounts.
          </p>
        </div>

        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <div className="text-3xl mb-2">📅</div>
          <h3 className="text-sm font-semibold text-gray-900 mb-1">
            Payment Reminders
          </h3>
          <p className="text-xs text-gray-600">
            Get notified about upcoming credit card and loan payments.
          </p>
        </div>

        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <div className="text-3xl mb-2">💰</div>
          <h3 className="text-sm font-semibold text-gray-900 mb-1">
            Real-Time Balances
          </h3>
          <p className="text-xs text-gray-600">
            View current balances across all your accounts in one place.
          </p>
        </div>
      </div>
    </div>
  );
}
