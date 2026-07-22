'use client';

import { AppShell } from '@/components/AppShell';

export default function StaffPage() {
  return (
    <AppShell title="Staff">
      <p className="muted">
        Roles come from Okta groups mapped to Profile <code>app_grant</code>.
      </p>
      <div className="panel">
        <ul>
          <li>
            <code>sys-admin-vc-staff</code> — full console
          </li>
          <li>
            <code>support-readonly-vc-staff</code> — read-only cases
          </li>
        </ul>
      </div>
    </AppShell>
  );
}
