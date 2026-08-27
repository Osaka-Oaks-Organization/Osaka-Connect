'use client';

import { useSession } from 'next-auth/react';
import { DocumentManager } from '../document-manager';
import { WorkspaceShell } from '@/components/ledger-ui';

export default function DocumentManagePage() {
  const { data: session, status } = useSession();

  if (status === 'loading') {
    return (
      <WorkspaceShell title="Documents">
        <div style={{ textAlign: 'center', padding: '4rem' }}>
          <p>Loading...</p>
        </div>
      </WorkspaceShell>
    );
  }

  if (!session?.user) {
    return (
      <WorkspaceShell title="Documents">
        <div style={{ textAlign: 'center', padding: '4rem' }}>
          <p>Please log in to access documents.</p>
        </div>
      </WorkspaceShell>
    );
  }

  // Use the user's ID from the session
  const personId = session.user.id;

  return (
    <WorkspaceShell title="Document Management">
      <DocumentManager personId={personId} />
    </WorkspaceShell>
  );
}
