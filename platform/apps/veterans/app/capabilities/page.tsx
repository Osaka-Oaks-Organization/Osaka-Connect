'use client';

import Link from 'next/link';
import { AppShell } from '@/components/AppShell';
import { Section } from '@/components/Section';
import { path } from '@/routes/registry';

export default function CapabilitiesPage() {
  return (
    <AppShell title="Capabilities">
      <p className="muted">
        Organized around customer problems — Problem → Service → Deliverable → Outcome — in
        solicitation vocabulary.
      </p>

      <Section id="pattern" title="How we deliver" kind="concept">
        <p>
          Example: We modernize fragmented deployment processes by implementing secure CI/CD
          pipelines, infrastructure as code, and automated compliance checks. Deliverables may
          include pipeline templates, deployment runbooks, observability dashboards, and transition
          documentation.
        </p>
      </Section>

      <Section id="cloud" title="Cloud and platform engineering" kind="howto">
        <ul>
          <li>Kubernetes &amp; container platforms</li>
          <li>Infrastructure as code</li>
          <li>Cloud migration (AWS GovCloud, Azure Government, multi-cloud)</li>
          <li>Platform automation</li>
          <li>Monitoring and observability</li>
        </ul>
        <p style={{ marginTop: '0.5rem' }}>
          <Link href={path('cap.cloud')} className="underline">
            Cloud &amp; Platform detail →
          </Link>
        </p>
      </Section>

      <Section id="devsecops" title="DevSecOps" kind="api">
        <ul>
          <li>CI/CD pipelines</li>
          <li>Software supply-chain security</li>
          <li>Automated testing</li>
          <li>Container security</li>
          <li>Release management &amp; evidence packages</li>
        </ul>
      </Section>

      <Section id="iam" title="Identity and access management" kind="security">
        <ul>
          <li>Okta / SSO implementation</li>
          <li>CAC/PIV-ready authentication patterns</li>
          <li>Federation</li>
          <li>RBAC &amp; access governance</li>
          <li>Least-privilege design</li>
        </ul>
        <p style={{ marginTop: '0.5rem' }}>
          <Link href={path('cap.cyber')} className="underline">
            Cybersecurity &amp; Zero Trust detail →
          </Link>
        </p>
      </Section>

      <Section id="data" title="Data and AI" kind="concept">
        <ul>
          <li>Data pipelines &amp; analytics platforms</li>
          <li>Document intelligence / OCR / structured extraction</li>
          <li>AI-assisted workflows with server-side keys</li>
          <li>Retrieval / knowledge systems with permission filters</li>
          <li>Human confirmation before AI output becomes final state</li>
        </ul>
        <p style={{ marginTop: '0.5rem' }}>
          <Link href={path('cap.data')} className="underline">
            Data &amp; AI detail →
          </Link>
        </p>
      </Section>

      <Section id="modern" title="Application modernization" kind="howto">
        <ul>
          <li>Legacy-to-cloud paths</li>
          <li>API façades and service extraction</li>
          <li>Strangler patterns / incremental cutovers</li>
          <li>Transition documentation for agency teams</li>
        </ul>
        <p style={{ marginTop: '0.5rem' }}>
          <Link href={path('cap.modern')} className="underline">
            App Modernization detail →
          </Link>
        </p>
      </Section>

      <div className="grid" style={{ marginTop: '1.5rem' }}>
        <Link className="card" href={path('cap.cloud')}>
          <h3>Cloud &amp; Platform</h3>
          <p>Deep dive</p>
        </Link>
        <Link className="card" href={path('cap.cyber')}>
          <h3>Cyber &amp; Identity</h3>
          <p>Deep dive</p>
        </Link>
        <Link className="card" href={path('cap.data')}>
          <h3>Data &amp; AI</h3>
          <p>Deep dive</p>
        </Link>
        <Link className="card" href={path('cap.modern')}>
          <h3>Modernization</h3>
          <p>Deep dive</p>
        </Link>
      </div>
    </AppShell>
  );
}
