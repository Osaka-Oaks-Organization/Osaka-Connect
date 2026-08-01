'use client';

import { DocumentsWorkspace } from '@/components/documents/documents-workspace';
import { WorkspaceShell } from '@/components/ledger-ui';

export const dynamic = 'force-dynamic';

export default function DocumentsPage() {
  return (
    <WorkspaceShell title="">
      <DocumentsWorkspace />
    </WorkspaceShell>
  );
}
