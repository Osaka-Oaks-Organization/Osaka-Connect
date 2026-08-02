'use client';

import Link from 'next/link';
import { WorkspaceShell } from '@/components/ledger-ui';
import { useEntity } from '@/components/entity/entity-provider';

export default function TaxWorkspacePage() {
  const { entity } = useEntity();

  return (
    <WorkspaceShell title="Tax records">
      <p className="muted">
        Scoped to <strong>{entity.entityKey}</strong> · {entity.displayName}. Tax
        stays layered: Taxpayer → Tax year → Return → Forms → Income/expense →
        Payments → Evidence — never mix personal and business years.
      </p>
      <div className="docs-grid">
        <div className="panel">
          <h2>MVP modules</h2>
          <ul>
            <li>Tax year workspace &amp; completeness</li>
            <li>W-2 / 1099 box-value extraction</li>
            <li>Business expense transactions + receipts</li>
            <li>Payment &amp; notice tracker</li>
            <li>Validation issues (mismatches ≠ automatic errors)</li>
          </ul>
          <p className="muted" style={{ fontSize: '0.85rem' }}>
            Parsers extract facts; they do not declare credit eligibility or full
            deductibility without review.
          </p>
        </div>
        <div className="panel">
          <h2>Workflow</h2>
          <ol>
            <li>Pick entity on the Hub (IND / JNT / BIZ)</li>
            <li>Upload returns and income forms</li>
            <li>Confirm box values against source preview</li>
            <li>Link evidence to expenses and payments</li>
            <li>Reconcile against the filed return</li>
          </ol>
          <div className="cta-row" style={{ marginTop: '1rem' }}>
            <Link href="/workspace/hub" className="btn btn-primary">
              Back to entity hub
            </Link>
            <Link href="/workspace/documents" className="btn">
              Upload documents
            </Link>
          </div>
        </div>
      </div>
    </WorkspaceShell>
  );
}
