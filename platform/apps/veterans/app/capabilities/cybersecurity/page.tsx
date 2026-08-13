'use client';

import { AppShell } from '@/components/AppShell';
import { Section } from '@/components/Section';

export default function CyberCapabilityPage() {
  return (
    <AppShell title="Cybersecurity & Zero Trust">
      <Section id="problem" title="Problem" kind="warning">
        <p>
          Identity sprawl and weak supply-chain controls create risk for federal IT systems and CUI
          handling environments.
        </p>
      </Section>
      <Section id="service" title="Service" kind="security">
        <p>
          Zero Trust–aligned IAM (Okta / SSO / federation), least-privilege RBAC, CIS/STIG
          hardening, NIST SP 800-53 / 800-218 / 800-161 practices, and SCRM support.
        </p>
      </Section>
      <Section id="deliverable" title="Deliverables" kind="api">
        <ul>
          <li>Federated identity and MFA designs</li>
          <li>Access governance and role models</li>
          <li>Hardening baselines and continuous-monitoring hooks</li>
          <li>SBOM / attestation packages on request</li>
        </ul>
      </Section>
      <Section id="outcome" title="Outcome" kind="concept">
        <p>Identity-centric access with audit-ready evidence and NDAA 889–aware sourcing.</p>
      </Section>
    </AppShell>
  );
}
