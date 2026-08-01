'use client';

import { DocumentsWorkspace } from '@/components/documents/documents-workspace';
import { WorkspaceShell } from '@/components/ledger-ui';

export default function DocumentsPage() {
  return (
    <WorkspaceShell title="">
      <DocumentsWorkspace />
    </WorkspaceShell>
  );
}
