'use client';

import Link from 'next/link';
import { AppShell } from '@/components/AppShell';
import { Section } from '@/components/Section';
import { COMPANY } from '@/lib/company';
import { path } from '@/routes/registry';

export default function SmallBusinessPage() {
  return (
    <AppShell title="A Technical Small-Business Partner for Federal IT Delivery">
      <p className="muted">
        Built for primes meeting subcontracting plan goals — and for agencies seeking an agile
        SDVOSB-aligned technical partner.
      </p>

      <Section id="why" title="Why subcontract with Osaka Oaks" kind="concept">
        <ul>
          <li>Cloud, DevSecOps, Okta/IAM, CI/CD, multi-cloud security, app modernization</li>
          <li>Veteran-owned leadership with active DoD Secret clearance (founder)</li>
          <li>Flagship product experience: {COMPANY.productName}</li>
          <li>Nimble execution with NIST-aligned evidence packages</li>
          <li>Remote and on-site: {COMPANY.geographicService}</li>
        </ul>
      </Section>

      <Section id="arrangements" title="Preferred teaming arrangements" kind="howto">
        <ul>
          <li>Subcontract under prime vehicles</li>
          <li>Joint proposals / teaming agreements</li>
          <li>Mentor-Protégé interest — discuss readiness with capture POC</li>
          <li>Surge / rapid staffing for defined technical labor categories</li>
        </ul>
      </Section>

      <Section id="clearance" title="Clearance-support status" kind="security">
        <p>{COMPANY.clearance.personnel}</p>
        {COMPANY.clearance.facility ? <p>Facility: {COMPANY.clearance.facility}</p> : null}
      </Section>

      <Section id="partnership" title="Disabled-veteran partnership" kind="api">
        <p>{COMPANY.leadership.partner.summary}</p>
        <p style={{ marginTop: '0.75rem' }}>
          <strong>{COMPANY.leadership.partner.name}</strong> — {COMPANY.leadership.partner.title}
          {COMPANY.leadership.partner.organization
            ? ` · ${COMPANY.leadership.partner.organization}`
            : ' · organization legal name pending confirmation'}
        </p>
      </Section>

      <Section id="labor" title="Example labor categories" kind="concept">
        <ul>
          <li>Senior Cloud / Platform Architect</li>
          <li>DevSecOps Engineer</li>
          <li>Identity / Okta Specialist</li>
          <li>Cybersecurity Engineer</li>
          <li>Data / Analytics Engineer</li>
        </ul>
        <p className="muted" style={{ marginTop: '0.5rem' }}>
          Rates provided on request for specific solicitations — not published as public GSA rates.
        </p>
      </Section>

      <Section id="cta" title="Teaming contact" kind="warning">
        <p>
          <Link
            className="btn btn-primary"
            href={`${path('contact')}?inquiry=Prime-contractor%20teaming`}
          >
            Teaming inquiry
          </Link>{' '}
          <Link className="btn btn-ghost" href={path('capability_statement')}>
            Capability Statement
          </Link>
        </p>
      </Section>
    </AppShell>
  );
}
