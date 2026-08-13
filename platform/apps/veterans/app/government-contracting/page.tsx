'use client';

import Link from 'next/link';
import { AppShell } from '@/components/AppShell';
import { Section } from '@/components/Section';
import { COMPANY, displayId, heldCerts, samStatusLine } from '@/lib/company';
import { path } from '@/routes/registry';

/**
 * One-minute vendor verification sheet for contracting officers.
 */
export default function GovernmentContractingPage() {
  const held = heldCerts();
  const c = COMPANY.contact;

  return (
    <AppShell title="Government Contracting">
      <p className="muted">
        Quick vendor verification for contracting officers and capture managers — scan in under one
        minute.
      </p>

      <Section id="identifiers" title="Company identifiers" kind="security">
        <div className="panel">
          <table>
            <tbody>
              <tr>
                <th>Legal name</th>
                <td>{COMPANY.legalName}</td>
              </tr>
              <tr>
                <th>UEI</th>
                <td className="select-all">{displayId(COMPANY.uei, 'UEI')}</td>
              </tr>
              <tr>
                <th>CAGE</th>
                <td className="select-all">{displayId(COMPANY.cage, 'CAGE')}</td>
              </tr>
              <tr>
                <th>SAM.gov</th>
                <td>
                  <a href={COMPANY.samUrl} target="_blank" rel="noopener noreferrer">
                    {samStatusLine()}
                  </a>
                </td>
              </tr>
              <tr>
                <th>SAM expiration</th>
                <td>{COMPANY.samExpires}</td>
              </tr>
              <tr>
                <th>Physical address</th>
                <td>{COMPANY.physicalAddress}</td>
              </tr>
              <tr>
                <th>Mailing address</th>
                <td>{COMPANY.mailingAddress}</td>
              </tr>
              <tr>
                <th>Website</th>
                <td>
                  <a href={COMPANY.url} target="_blank" rel="noopener noreferrer">
                    {COMPANY.url.replace(/^https?:\/\//, '')}
                  </a>
                </td>
              </tr>
              <tr>
                <th>Entity structure</th>
                <td>
                  {COMPANY.organizationFactor} · {COMPANY.profitStructure} ·{' '}
                  {COMPANY.entityStructure}
                </td>
              </tr>
              <tr>
                <th>State of incorporation</th>
                <td>{COMPANY.stateOfIncorporation}</td>
              </tr>
              <tr>
                <th>Congressional district</th>
                <td>{COMPANY.congressionalDistrict}</td>
              </tr>
              <tr>
                <th>Entity start / FYE</th>
                <td>
                  {COMPANY.entityStartDate} · FYE {COMPANY.fiscalYearEnd}
                </td>
              </tr>
              <tr>
                <th>SAM registration dates</th>
                <td>
                  Activated {COMPANY.samActivationDate} · Submitted {COMPANY.samSubmissionDate} ·
                  Initial {COMPANY.samInitialDate}
                </td>
              </tr>
              <tr>
                <th>Business size</th>
                <td>{COMPANY.businessSize}</td>
              </tr>
              <tr>
                <th>Socioeconomic (SAM)</th>
                <td>{COMPANY.socioEconomic.join(' · ')}</td>
              </tr>
              <tr>
                <th>Socioeconomic (public badges)</th>
                <td>
                  {held.length
                    ? held.map((x) => x.label).join(' · ')
                    : 'Confirm VetCert before listing'}
                </td>
              </tr>
              <tr>
                <th>Location</th>
                <td>{COMPANY.location}</td>
              </tr>
              <tr>
                <th>Geographic coverage</th>
                <td>{COMPANY.geographicService}</td>
              </tr>
              <tr>
                <th>Clearance</th>
                <td>{COMPANY.clearance.personnel}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </Section>

      <Section id="codes" title="NAICS &amp; PSC" kind="api">
        <p>
          <strong>Primary:</strong> {COMPANY.primaryNaics.code} — {COMPANY.primaryNaics.title}
        </p>
        <p style={{ marginTop: '0.5rem' }}>
          <strong>Secondary:</strong>{' '}
          {COMPANY.secondaryNaics.map((n) => `${n.code} (${n.title})`).join('; ')}
        </p>
        <p style={{ marginTop: '0.5rem' }}>
          <strong>PSC:</strong> {COMPANY.psc.map((p) => `${p.code} — ${p.title}`).join('; ')}
        </p>
      </Section>

      <Section id="capabilities" title="Core capabilities" kind="concept">
        <ul>
          <li>Cloud &amp; platform engineering (Kubernetes, IaC, GovCloud / Azure Government)</li>
          <li>DevSecOps &amp; CI/CD (scan gates, SBOM, release evidence)</li>
          <li>Cybersecurity &amp; identity (Okta, federation, Zero Trust, SCRM)</li>
          <li>Data engineering &amp; AI-assisted workflows (Zod-validated, human-confirmed)</li>
          <li>Application modernization &amp; technical program support</li>
          <li>Flagship product: {COMPANY.productName}</li>
        </ul>
      </Section>

      <Section id="differentiators" title="Differentiators" kind="howto">
        <ul>
          {COMPANY.differentiators.map((d) => (
            <li key={d}>{d}</li>
          ))}
        </ul>
      </Section>

      <Section id="past" title="Past-performance summary" kind="warning">
        <p>
          Newer SDVOSB — personnel experience documented with disclaimer on{' '}
          <Link href={path('past_performance')} className="underline">
            Past Performance
          </Link>
          . Corporate prime awards will be listed when awarded.
        </p>
      </Section>

      <Section id="pathways" title="Contracting pathways" kind="concept">
        <ul>
          <li>{COMPANY.vehiclesNote}</li>
          <li>
            Subcontract / teaming under a prime — see{' '}
            <Link href={path('teaming')} className="underline">
              Teaming
            </Link>
          </li>
          <li>Open-market procurement where permitted</li>
        </ul>
      </Section>

      <Section id="capstmt" title="Capability statement" kind="api">
        <p>
          <Link className="btn btn-primary" href={path('capability_statement')}>
            Open HTML capability statement
          </Link>
        </p>
      </Section>

      <Section id="poc" title="Government point of contact" kind="security">
        <p>
          <strong>{c.contractsName}</strong> — {c.contractsTitle}
          <br />
          {c.contractsEmail ?? 'Email: set NEXT_PUBLIC_CONTRACTS_EMAIL'}
          <br />
          {c.contractsPhone ?? 'Phone: set NEXT_PUBLIC_CONTRACTS_PHONE'}
        </p>
        <p style={{ marginTop: '0.75rem' }}>
          <Link className="btn btn-ghost" href={path('contact')}>
            Contact form
          </Link>
        </p>
      </Section>
    </AppShell>
  );
}
