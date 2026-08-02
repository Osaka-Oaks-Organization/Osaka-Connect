'use client';

import { EntityDrilldown } from '@/components/entity/entity-drilldown';
import { WorkspaceShell } from '@/components/ledger-ui';

export default function WorkspaceHubPage() {
  return (
    <WorkspaceShell title="">
      <EntityDrilldown />
    </WorkspaceShell>
  );
}
