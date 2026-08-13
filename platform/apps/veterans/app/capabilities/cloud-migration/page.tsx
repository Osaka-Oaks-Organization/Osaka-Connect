'use client';

import { AppShell } from '@/components/AppShell';
import { Section } from '@/components/Section';

export default function CloudCapabilityPage() {
  return (
    <AppShell title="Cloud & Platform Engineering">
      <Section id="problem" title="Problem" kind="warning">
        <p>
          Agencies need secure, repeatable platforms on AWS GovCloud, Azure Government, and
          multi-cloud estates — without fragile snowflake infrastructure.
        </p>
      </Section>
      <Section id="service" title="Service" kind="howto">
        <p>
          Platform engineering: Kubernetes, infrastructure as code, container hardening,
          observability, and cloud security architecture.
        </p>
      </Section>
      <Section id="deliverable" title="Deliverables" kind="api">
        <ul>
          <li>IaC modules and environment baselines</li>
          <li>Hardened cluster / workload configurations with validation evidence</li>
          <li>Monitoring dashboards and runbooks</li>
          <li>Transition documentation for operations teams</li>
        </ul>
      </Section>
      <Section id="outcome" title="Outcome" kind="concept">
        <p>Faster, safer deployments with consistent controls and evidence ready for assessment.</p>
      </Section>
    </AppShell>
  );
}
