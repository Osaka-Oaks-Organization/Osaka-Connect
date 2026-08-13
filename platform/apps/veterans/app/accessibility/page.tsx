'use client';

import Link from 'next/link';
import { AppShell } from '@/components/AppShell';
import { Section } from '@/components/Section';
import { COMPANY } from '@/lib/company';
import { path } from '@/routes/registry';

export default function AccessibilityPage() {
  return (
    <AppShell title="Accessibility">
      <Section id="commitment" title="Section 508 / WCAG commitment" kind="concept">
        <p>
          {COMPANY.legalName} designs ICT to meet Section 508 and WCAG 2.1 Level AA targets —
          keyboard access, heading structure, form labels, contrast, focus indicators, and
          meaningful alternatives for non-text content.
        </p>
      </Section>

      <Section id="vpat" title="VPAT / ACR" kind="howto">
        <p>
          A Voluntary Product Accessibility Template (VPAT 2.5) / Accessibility Conformance Report
          for {COMPANY.productName} is available on request for solicitations that require one.
        </p>
      </Section>

      <Section id="pdf" title="Capability statement PDF" kind="warning">
        <p>
          When published, the capability statement PDF will be tagged for assistive technology (real
          headings, reading order, alt text). Until then, use the HTML{' '}
          <Link href={path('capability_statement')} className="underline">
            Capability Statement
          </Link>{' '}
          page.
        </p>
      </Section>

      <Section id="feedback" title="Feedback" kind="api">
        <p>
          Report accessibility barriers via the{' '}
          <Link href={path('contact')} className="underline">
            Contact
          </Link>{' '}
          page. We treat accessibility as part of delivery quality, not a bolt-on.
        </p>
      </Section>
    </AppShell>
  );
}
