'use client';

import { AppShell } from '@/components/AppShell';
import { Section } from '@/components/Section';
import { OnThisPage, type OnThisPageItem } from '@/components/OnThisPage';
import { useHashScroll } from '@/lib/useHashScroll';
import { COMPANY } from '@/lib/company';

const TOC: OnThisPageItem[] = [
  { id: 'socioeconomic', title: 'Socioeconomic status', kind: 'warning' },
  { id: 'nist', title: 'Security & compliance', kind: 'security' },
  { id: 'a11y', title: 'Accessibility', kind: 'concept' },
  { id: 'clearance', title: 'Clearance', kind: 'howto' },
];

export default function CertificationsPage() {
  useHashScroll([TOC.length]);

  return (
    <AppShell title="Certifications & Compliance">
      <div className="grid gap-8 lg:grid-cols-[1fr_220px]">
        <div>
          <Section id="socioeconomic" title="Socioeconomic status" kind="warning">
            <p>
              Public badges follow SAM.gov socio-economic types for{' '}
              <strong>{COMPANY.legalName}</strong> (UEI {COMPANY.uei}). For set-aside eligibility,
              confirm current SBA VetCert / DSBS status before proposals.
            </p>
            <ul style={{ marginTop: '0.75rem' }}>
              {COMPANY.socioEconomic.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
            <ul style={{ marginTop: '0.75rem' }}>
              {COMPANY.certifications.map((c) => (
                <li key={c.id}>
                  <strong>{c.label}</strong> —{' '}
                  {c.held ? 'Listed as held' : 'Not listed (not held / unconfirmed)'}
                  {c.note ? ` · ${c.note}` : ''}
                </li>
              ))}
            </ul>
            <p className="muted" style={{ marginTop: '0.75rem' }}>
              Override with <code>NEXT_PUBLIC_SDVOSB_HELD=false</code> to hide SDVOSB badges if
              needed.
            </p>
          </Section>

          <Section id="nist" title="Security & compliance posture" kind="security">
            <ul>
              <li>NIST SP 800-53 Rev 5 — security &amp; privacy controls baseline</li>
              <li>NIST SP 800-218 (SSDF) — secure software development framework</li>
              <li>NIST SP 800-161 — C-SCRM practices</li>
              <li>NDAA Section 889 — no banned sources or components</li>
              <li>SBOM capability — CycloneDX / SPDX on request</li>
              <li>Zero Trust &amp; least privilege — identity-centric access</li>
            </ul>
            <p className="muted" style={{ marginTop: '0.75rem' }}>
              CMMC: advertise verified Level 2 self-assessment / SPRS only when accurate. Do not
              publish certification dates tied to suspended acquisition phases. Verify current DoD
              rule status before proposals (see docs/GOVCON_BUILD_REFERENCE.md).
            </p>
          </Section>

          <Section id="a11y" title="Accessibility" kind="concept">
            <p>
              Section 508 / WCAG 2.x AA targets for ICT we deliver. VPAT / ACR available on request
              — see the Accessibility page.
            </p>
          </Section>

          <Section id="clearance" title="Clearance" kind="howto">
            <p>{COMPANY.clearance.personnel}</p>
            {COMPANY.clearance.facility ? (
              <p>Facility clearance: {COMPANY.clearance.facility}</p>
            ) : null}
          </Section>
        </div>
        <OnThisPage items={TOC} />
      </div>
    </AppShell>
  );
}
