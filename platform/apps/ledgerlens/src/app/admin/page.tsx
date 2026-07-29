/**
 * Admin Dashboard
 * Administrative panel - only accessible to users with admin role
 */

import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { isAdmin } from '@/lib/rbac';
import Link from 'next/link';

export default async function AdminDashboard() {
  const session = await auth();

  if (!session || !isAdmin(session as any)) {
    redirect('/unauthorized');
  }

  return (
    <div className="container mx-auto p-6">
      <div className="mb-6">
        <h1 className="text-4xl font-bold mb-2 flex items-center gap-3">
          <span className="material-symbols-outlined text-red-600 text-4xl">
            admin_panel_settings
          </span>
          Admin Dashboard
        </h1>
        <p className="text-lg text-on-surface-variant">
          Administrative controls and system management
        </p>
      </div>

      <div className="grid md:grid-cols-3 gap-6 mb-8">
        <div className="bg-surface-container border border-outline-variant rounded-lg p-6">
          <div className="flex items-center gap-3 mb-3">
            <span className="material-symbols-outlined text-3xl text-blue-600">
              people
            </span>
            <h2 className="text-xl font-bold">Users</h2>
          </div>
          <p className="text-on-surface-variant mb-4">
            Manage user accounts, roles, and permissions
          </p>
          <Link
            href="/admin/users"
            className="text-primary hover:underline font-medium"
          >
            View Users →
          </Link>
        </div>

        <div className="bg-surface-container border border-outline-variant rounded-lg p-6">
          <div className="flex items-center gap-3 mb-3">
            <span className="material-symbols-outlined text-3xl text-green-600">
              bar_chart
            </span>
            <h2 className="text-xl font-bold">Analytics</h2>
          </div>
          <p className="text-on-surface-variant mb-4">
            System usage statistics and reports
          </p>
          <Link
            href="/admin/analytics"
            className="text-primary hover:underline font-medium"
          >
            View Analytics →
          </Link>
        </div>

        <div className="bg-surface-container border border-outline-variant rounded-lg p-6">
          <div className="flex items-center gap-3 mb-3">
            <span className="material-symbols-outlined text-3xl text-orange-600">
              settings
            </span>
            <h2 className="text-xl font-bold">Settings</h2>
          </div>
          <p className="text-on-surface-variant mb-4">
            Configure system settings and preferences
          </p>
          <Link
            href="/admin/settings"
            className="text-primary hover:underline font-medium"
          >
            View Settings →
          </Link>
        </div>
      </div>

      <div className="bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-lg p-6 mb-8">
        <h2 className="text-xl font-bold mb-3 text-red-800 dark:text-red-200 flex items-center gap-2">
          <span className="material-symbols-outlined">warning</span>
          Admin Privileges
        </h2>
        <p className="text-sm text-red-700 dark:text-red-300">
          You have full administrative access to LedgerLens. Use these
          permissions responsibly. All administrative actions are logged and
          auditable.
        </p>
      </div>

      <div className="bg-surface-container border border-outline-variant rounded-lg p-6">
        <h2 className="text-2xl font-bold mb-4">Quick Actions</h2>
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
          <button className="px-4 py-3 bg-primary text-on-primary rounded-lg font-medium hover:bg-primary-container transition-colors flex items-center justify-center gap-2">
            <span className="material-symbols-outlined text-sm">person_add</span>
            Add User
          </button>
          <button className="px-4 py-3 bg-primary text-on-primary rounded-lg font-medium hover:bg-primary-container transition-colors flex items-center justify-center gap-2">
            <span className="material-symbols-outlined text-sm">refresh</span>
            Sync Data
          </button>
          <button className="px-4 py-3 bg-primary text-on-primary rounded-lg font-medium hover:bg-primary-container transition-colors flex items-center justify-center gap-2">
            <span className="material-symbols-outlined text-sm">backup</span>
            Backup System
          </button>
          <button className="px-4 py-3 bg-primary text-on-primary rounded-lg font-medium hover:bg-primary-container transition-colors flex items-center justify-center gap-2">
            <span className="material-symbols-outlined text-sm">bug_report</span>
            View Logs
          </button>
        </div>
      </div>

      <div className="mt-8">
        <Link
          href="/workspace"
          className="text-primary hover:underline flex items-center gap-2"
        >
          <span className="material-symbols-outlined text-sm">arrow_back</span>
          Back to Workspace
        </Link>
      </div>
    </div>
  );
}
