'use client';

import Link from 'next/link';
import { AppShell } from '@/components/AppShell';
import { Section } from '@/components/Section';
import { COMPANY } from '@/lib/company';
import { path } from '@/routes/registry';

export default function CareersPage() {
  return (
    <AppShell title="Careers">
      <Section id="openings" title="Openings" kind="concept">
        <p>
          We hire for mission-aligned engineering roles supporting federal IT delivery and{' '}
          {COMPANY.productName}. Clearance eligibility, remote/hybrid options, and benefits will be
          listed per opening.
        </p>
        <p className="muted" style={{ marginTop: '0.75rem' }}>
          No public openings are posted yet. Send interest via Contact with subject
          &quot;Careers&quot;.
        </p>
      </Section>

      <Section id="culture" title="What we look for" kind="howto">
        <ul>
          <li>Platform / DevSecOps, identity, cloud security, or data engineering depth</li>
          <li>Comfort with documentation, evidence, and accessibility</li>
          <li>Respect for veteran and federal mission context</li>
        </ul>
      </Section>

      <p style={{ marginTop: '1rem' }}>
        <Link className="btn btn-primary" href={path('contact')}>
          Contact
        </Link>
      </p>
    </AppShell>
  );
}
