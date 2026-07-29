/**
 * Unauthorized Access Page
 * Shown when user tries to access admin-only routes
 */

import Link from 'next/link';

export default function UnauthorizedPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-surface p-6">
      <div className="max-w-md w-full text-center">
        <div className="mb-6">
          <span className="material-symbols-outlined text-red-600 text-6xl">
            block
          </span>
        </div>
        <h1 className="text-4xl font-bold mb-4">Access Denied</h1>
        <p className="text-lg text-on-surface-variant mb-8">
          You don&apos;t have permission to access this page. This area is
          restricted to administrators only.
        </p>
        <div className="flex gap-3 justify-center">
          <Link
            href="/workspace"
            className="px-6 py-3 bg-primary text-on-primary rounded-lg font-medium hover:bg-primary-container transition-colors"
          >
            Go to Workspace
          </Link>
          <Link
            href="/"
            className="px-6 py-3 bg-surface-container border border-outline-variant rounded-lg font-medium hover:bg-surface-container-high transition-colors"
          >
            Go Home
          </Link>
        </div>
      </div>
    </div>
  );
}
