'use client';

import Link from 'next/link';
import { AppShell } from '@/components/AppShell';
import { OnThisPage } from '@/components/OnThisPage';
import { Section } from '@/components/Section';
import { COMPANY } from '@/lib/company';
import { useHashScroll } from '@/lib/useHashScroll';
import { path } from '@/routes/registry';

const TOC = [
  { id: 'mission', title: 'Mission', kind: 'concept' as const },
  { id: 'company-info', title: 'Company Information', kind: 'api' as const },
  { id: 'founder', title: 'Founder', kind: 'howto' as const },
  { id: 'partner', title: 'Partnership', kind: 'api' as const },
  { id: 'ethics', title: 'Ethics & compliance', kind: 'security' as const },
];

export default function AboutPage() {
  const { founder, partner } = COMPANY.leadership;
  useHashScroll([founder.name, partner.name]);

  return (
    <AppShell title="About Osaka Oaks">
      <div className="lg:grid lg:grid-cols-[1fr_220px] lg:gap-8">
        <div>
          <Section id="mission" title="Mission" kind="concept">
            <p>
              {COMPANY.legalName} is a veteran-owned engineering firm delivering secure cloud,
              DevSecOps, and identity solutions to government — and {COMPANY.productName}, a
              platform that helps veterans navigate the benefits they earned.
            </p>
            <p style={{ marginTop: '0.75rem' }}>
              Based in {COMPANY.location}. Submission reference for VA market research:{' '}
              {COMPANY.submissionId}.
            </p>
          </Section>

          <Section id="company-info" title="Company Information (SAM.gov)" kind="api">
            <div style={{ display: 'grid', gap: '1rem' }}>
              <div>
                <p className="muted" style={{ fontSize: '0.875rem', marginBottom: '0.25rem' }}>
                  Entity Registration
                </p>
                <p>
                  <strong>Status:</strong> {COMPANY.samStatus}
                  <br />
                  <strong>UEI:</strong> <code>{COMPANY.uei}</code>
                  <br />
                  <strong>CAGE:</strong> <code>{COMPANY.cage}</code>
                  <br />
                  <strong>Expiration:</strong> {COMPANY.samExpires}
                  <br />
                  <strong>Purpose:</strong> {COMPANY.samPurpose}
                </p>
              </div>

              <div>
                <p className="muted" style={{ fontSize: '0.875rem', marginBottom: '0.25rem' }}>
                  Physical Address
                </p>
                <p>{COMPANY.physicalAddress}</p>
              </div>

              <div>
                <p className="muted" style={{ fontSize: '0.875rem', marginBottom: '0.25rem' }}>
                  Mailing Address
                </p>
                <p>{COMPANY.mailingAddress}</p>
              </div>

              <div>
                <p className="muted" style={{ fontSize: '0.875rem', marginBottom: '0.25rem' }}>
                  Business Information
                </p>
                <p>
                  <strong>URL:</strong>{' '}
                  <a href={COMPANY.url} target="_blank" rel="noopener noreferrer">
                    {COMPANY.url}
                  </a>
                  <br />
                  <strong>Congressional District:</strong> {COMPANY.congressionalDistrict}
                  <br />
                  <strong>State of Incorporation:</strong> {COMPANY.stateOfIncorporation}
                  <br />
                  <strong>Entity Structure:</strong> {COMPANY.entityStructure}
                  <br />
                  <strong>Organization Factor:</strong> {COMPANY.organizationFactor}
                </p>
              </div>

              <div>
                <p className="muted" style={{ fontSize: '0.875rem', marginBottom: '0.25rem' }}>
                  Registration Dates
                </p>
                <p>
                  <strong>Entity Start:</strong> {COMPANY.entityStartDate}
                  <br />
                  <strong>Initial Registration:</strong> {COMPANY.samInitialDate}
                  <br />
                  <strong>Last Submission:</strong> {COMPANY.samSubmissionDate}
                  <br />
                  <strong>Activation:</strong> {COMPANY.samActivationDate}
                  <br />
                  <strong>Fiscal Year End:</strong> {COMPANY.fiscalYearEnd}
                </p>
              </div>

              <div>
                <p className="muted" style={{ fontSize: '0.875rem', marginBottom: '0.25rem' }}>
                  Socio-Economic Designations
                </p>
                <ul style={{ margin: 0, paddingLeft: '1.5rem' }}>
                  {COMPANY.socioEconomic.map((type) => (
                    <li key={type}>{type}</li>
                  ))}
                </ul>
              </div>

              <div>
                <p className="muted" style={{ fontSize: '0.875rem', marginBottom: '0.25rem' }}>
                  Primary NAICS
                </p>
                <p>
                  <code>{COMPANY.primaryNaics.code}</code> — {COMPANY.primaryNaics.title}
                </p>
              </div>
            </div>
          </Section>

          <Section id="founder" title={founder.name} kind="howto">
            <p className="muted">{founder.title}</p>
            <p>{founder.summary}</p>
            <p style={{ marginTop: '0.75rem' }}>
              <strong>Certifications:</strong> {founder.certifications.join(' · ')}
            </p>
          </Section>

          <Section id="partner" title={`Partnership — ${partner.name}`} kind="api">
            <p>{partner.summary}</p>
            <p style={{ marginTop: '0.75rem' }}>
              Preferred public wording (JV / teaming / Mentor-Protégé) and organization legal name
              can be set via <code>NEXT_PUBLIC_PARTNER_ORG_NAME</code>
              {partner.organization ? ` (currently: ${partner.organization})` : ''}.
            </p>
          </Section>

          <Section id="ethics" title="Ethics, delivery & compliance" kind="security">
            <p>
              Delivery philosophy: secure-by-design, evidence-ready documentation, and incremental
              modernization — not big-bang rewrites. We commit to accurate SAM / VetCert
              representations, NDAA 889–aware sourcing, and not publishing certifications we do not
              hold. Capability claims on this site are subject to counsel review before formal
              proposals.
            </p>
            <p style={{ marginTop: '0.75rem' }}>
              Small-business status: {COMPANY.businessSize}. Geographic base: {COMPANY.location}.
            </p>
          </Section>

          <p style={{ marginTop: '1rem' }}>
            <Link className="btn btn-primary" href={path('contact')}>
              Contact
            </Link>{' '}
            <Link className="btn btn-ghost" href={path('capability_statement')}>
              Capability Statement
            </Link>
          </p>
        </div>
        <OnThisPage items={TOC} />
      </div>
    </AppShell>
  );
}
