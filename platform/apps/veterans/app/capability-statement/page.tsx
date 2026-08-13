'use client';

import Link from 'next/link';
import { AppShell } from '@/components/AppShell';
import { Section } from '@/components/Section';
import { COMPANY, displayId, heldCerts } from '@/lib/company';
import { path } from '@/routes/registry';

export default function CapabilityStatementPage() {
  const held = heldCerts();

  return (
    <AppShell title="Capability Statement">
      <p className="muted">
        One-page vendor summary for contracting officers — ungated HTML version. Publish a Section
        508–tagged PDF later and point <code>COMPANY.capabilityStatementPdf</code> at it.
      </p>

      <p style={{ marginTop: '0.75rem' }}>
        <Link className="btn btn-primary" href={COMPANY.capabilityStatementPdf}>
          View HTML capability statement
        </Link>{' '}
        <Link className="btn btn-ghost" href={path('contact')}>
          Contact POC
        </Link>
      </p>
      <p className="muted" style={{ marginTop: '0.5rem', fontSize: '0.9rem' }}>
        Replace with a Section 508–tagged PDF when published.
      </p>

      <div className="grid" style={{ marginTop: '1.5rem' }}>
        <div className="panel">
          <h2 style={{ fontSize: '1.1rem' }}>Company data</h2>
          <ul>
            <li>
              <strong>{COMPANY.legalName}</strong>
            </li>
            <li>
              UEI: <span className="select-all">{displayId(COMPANY.uei, 'UEI')}</span>
            </li>
            <li>
              CAGE: <span className="select-all">{displayId(COMPANY.cage, 'CAGE')}</span>
            </li>
            <li>
              SAM: {COMPANY.samStatus} · {COMPANY.samPurpose} · exp. {COMPANY.samExpires}
            </li>
            <li>Physical: {COMPANY.physicalAddress}</li>
            <li>Mailing: {COMPANY.mailingAddress}</li>
            <li>
              Web: <a href={COMPANY.url}>{COMPANY.url.replace(/^https?:\/\//, '')}</a>
            </li>
            <li>
              NAICS: {COMPANY.primaryNaics.code} ({COMPANY.primaryNaics.title})
            </li>
            <li>Secondary: {COMPANY.secondaryNaics.map((n) => n.code).join(', ')}</li>
            <li>PSC: {COMPANY.psc.map((p) => p.code).join(', ')}</li>
            <li>District: {COMPANY.congressionalDistrict}</li>
            <li>
              Structure: {COMPANY.entityStructure} · {COMPANY.organizationFactor} ·{' '}
              {COMPANY.profitStructure}
            </li>
            <li>
              Entity start {COMPANY.entityStartDate} · FYE {COMPANY.fiscalYearEnd} · SAM activated{' '}
              {COMPANY.samActivationDate}
            </li>
            <li>Socio-economic (SAM): {COMPANY.socioEconomic.join(' · ')}</li>
            <li>
              Cert badges:{' '}
              {held.length
                ? held.map((c) => c.label).join(' · ')
                : 'Confirm VetCert before listing'}
            </li>
            <li>
              POC: {COMPANY.contact.contractsName}
              {COMPANY.contact.contractsEmail ? ` · ${COMPANY.contact.contractsEmail}` : ''}
            </li>
          </ul>
        </div>
        <div className="panel">
          <h2 style={{ fontSize: '1.1rem' }}>Core competencies</h2>
          <ul>
            <li>DevSecOps &amp; platform engineering</li>
            <li>Kubernetes &amp; container hardening (CIS / STIG)</li>
            <li>Identity &amp; access (Okta / SSO / federation)</li>
            <li>CI/CD automation with security gates</li>
            <li>Multi-cloud security architecture</li>
            <li>NIST-aligned secure SDLC &amp; SCRM</li>
            <li>{COMPANY.productName} — veteran benefits platform</li>
          </ul>
        </div>
        <div className="panel">
          <h2 style={{ fontSize: '1.1rem' }}>Past performance</h2>
          <p className="muted" style={{ marginBottom: '0.5rem' }}>
            Personnel experience (see Past Performance page for disclaimer).
          </p>
          <ul>
            <li>U.S. Army Software Factory — Platform / DevSecOps</li>
            <li>Texas Attorney General — Cloud &amp; security</li>
            <li>Austin Public Health — Identity &amp; systems</li>
          </ul>
        </div>
        <div className="panel">
          <h2 style={{ fontSize: '1.1rem' }}>Differentiators</h2>
          <ul>
            <li>Veteran-founded, mission-aligned engineering</li>
            <li>Cleared principal engineer (DoD Secret)</li>
            <li>Partnership with Shaun Coombs (disabled veteran)</li>
            <li>Product + services: {COMPANY.productName} and productized DevSecOps</li>
            <li>Accessibility and supply-chain attestation readiness</li>
          </ul>
        </div>
      </div>

      <Section id="vehicles" title="Contract vehicles" kind="warning">
        <p>{COMPANY.vehiclesNote}</p>
      </Section>
    </AppShell>
  );
}
