'use client';

import { AppShell } from '@/components/AppShell';
import { Section } from '@/components/Section';

export default function DataCapabilityPage() {
  return (
    <AppShell title="Data Engineering & AI">
      <Section id="problem" title="Problem" kind="warning">
        <p>
          Mission data is fragmented across systems; teams need reliable pipelines and careful AI
          assistance without leaking controlled information.
        </p>
      </Section>
      <Section id="service" title="Service" kind="howto">
        <p>
          Data pipelines, analytics platforms, document intelligence, structured extraction, and
          AI-assisted workflows with server-side keys and human confirmation gates.
        </p>
      </Section>
      <Section id="deliverable" title="Deliverables" kind="api">
        <ul>
          <li>ETL / ELT pipelines and schemas</li>
          <li>Validated extraction schemas (Zod / JSON Schema)</li>
          <li>Retrieval patterns with permission-aware access</li>
          <li>Operational runbooks and privacy notices</li>
        </ul>
      </Section>
      <Section id="outcome" title="Outcome" kind="concept">
        <p>
          Faster insight with enforceable structure — and no public chatbot as the primary
          government contact path.
        </p>
      </Section>
    </AppShell>
  );
}
