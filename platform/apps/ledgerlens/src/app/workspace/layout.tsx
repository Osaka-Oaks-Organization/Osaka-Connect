import { redirect } from 'next/navigation';
import { auth } from '@/auth';

export default async function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  if (!session?.user) {
    redirect('/api/auth/signin?callbackUrl=/workspace');
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Workspace Navigation */}
      <nav className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-6">
              <h1 className="text-xl font-bold text-gray-900">Workspace</h1>
              <div className="flex gap-4">
                <a
                  href="/workspace/documents"
                  className="text-sm font-medium text-gray-600 hover:text-gray-900"
                >
                  Documents
                </a>
                <a
                  href="/workspace/credit"
                  className="text-sm font-medium text-gray-600 hover:text-gray-900"
                >
                  Credit Reports
                </a>
                <a
                  href="/workspace/plaid"
                  className="text-sm font-medium text-gray-600 hover:text-gray-900"
                >
                  Bank Accounts
                </a>
                <a
                  href="/calendar"
                  className="text-sm font-medium text-gray-600 hover:text-gray-900"
                >
                  Calendar
                </a>
              </div>
            </div>
            <div className="text-sm text-gray-600">
              {session.user.email || session.user.name}
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main>{children}</main>
    </div>
  );
}
