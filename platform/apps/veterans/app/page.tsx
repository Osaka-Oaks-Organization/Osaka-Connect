'use client';

import Link from 'next/link';
import { AppShell } from '@/components/AppShell';
import { Section } from '@/components/Section';
import { COMPANY, displayId } from '@/lib/company';
import { path } from '@/routes/registry';

export default function LandingPage() {
  return (
    <AppShell>
      <section className="hero">
        <p
          className="muted"
          style={{
            color: 'rgba(255,255,255,0.75)',
            marginBottom: '0.5rem',
            letterSpacing: '0.04em',
          }}
        >
          FOR FEDERAL, STATE, LOCAL, DEFENSE &amp; COMMERCIAL MISSIONS
        </p>
        <h1>Secure IT Solutions Built for Mission-Critical Operations</h1>
        <p>
          {COMPANY.legalName} delivers cloud, DevSecOps, identity, data, automation, and
          application-modernization services for government and commercial organizations — plus{' '}
          {COMPANY.productName} for veterans navigating earned benefits.
        </p>
        <div className="cta-row">
          <Link className="btn btn-primary" href={path('capabilities')}>
            View Capabilities
          </Link>
          <Link
            className="btn btn-ghost"
            href={path('capability_statement')}
            style={{ color: '#fff', borderColor: 'rgba(255,255,255,0.35)' }}
          >
            Request a Capability Brief
          </Link>
          <Link
            className="btn btn-ghost"
            href={path('teaming')}
            style={{ color: '#fff', borderColor: 'rgba(255,255,255,0.35)' }}
          >
            Discuss a Teaming Opportunity
          </Link>
        </div>
      </section>

      <section className="section">
        <Section id="capabilities" title="Core capabilities" kind="concept">
          <p className="muted" style={{ marginBottom: '1rem' }}>
            Who we serve: {COMPANY.serves.join(' · ')}.
          </p>
          <div className="grid">
            <Link className="card" href={path('cap.cloud')}>
              <h3>Cloud &amp; platform engineering</h3>
              <p>Kubernetes, IaC, cloud migration, platform automation, observability.</p>
            </Link>
            <Link className="card" href={path('capabilities')}>
              <h3>DevSecOps &amp; CI/CD</h3>
              <p>
                Pipelines, supply-chain security, automated testing, container security, releases.
              </p>
            </Link>
            <Link className="card" href={path('cap.cyber')}>
              <h3>Cybersecurity &amp; identity</h3>
              <p>Okta, CAC/PIV-ready federation, SSO, RBAC, access governance, Zero Trust.</p>
            </Link>
            <Link className="card" href={path('cap.data')}>
              <h3>Data engineering &amp; AI</h3>
              <p>
                Pipelines, analytics, document intelligence, structured extraction, secure
                workflows.
              </p>
            </Link>
            <Link className="card" href={path('cap.modern')}>
              <h3>Application modernization</h3>
              <p>Legacy-to-cloud, API façades, strangler patterns, transition documentation.</p>
            </Link>
            <Link className="card" href={path('govcon')}>
              <h3>Technical program support</h3>
              <p>Evidence packages, delivery governance, and capture-ready documentation.</p>
            </Link>
          </div>
        </Section>

        <Section id="contracting-data" title="Government contracting information" kind="security">
          <p className="muted" style={{ marginBottom: '0.75rem' }}>
            Compact vendor facts for contracting officers — selectable text, not images.
          </p>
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
                      {COMPANY.samStatus}
                    </a>
                    {' · '}
                    {COMPANY.samPurpose} · exp. {COMPANY.samExpires}
                  </td>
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
                  <th>Business size</th>
                  <td>{COMPANY.businessSize}</td>
                </tr>
                <tr>
                  <th>Socioeconomic (SAM)</th>
                  <td>{COMPANY.socioEconomic.join(' · ')}</td>
                </tr>
                <tr>
                  <th>Primary NAICS</th>
                  <td>
                    {COMPANY.primaryNaics.code} — {COMPANY.primaryNaics.title}
                  </td>
                </tr>
                <tr>
                  <th>Secondary NAICS</th>
                  <td>{COMPANY.secondaryNaics.map((n) => `${n.code} (${n.title})`).join('; ')}</td>
                </tr>
                <tr>
                  <th>PSC</th>
                  <td>{COMPANY.psc.map((p) => `${p.code}`).join(', ')}</td>
                </tr>
                <tr>
                  <th>Geographic area</th>
                  <td>{COMPANY.geographicService}</td>
                </tr>
                <tr>
                  <th>Contract vehicles</th>
                  <td>{COMPANY.vehiclesNote}</td>
                </tr>
                <tr>
                  <th>Clearance</th>
                  <td>{COMPANY.clearance.personnel}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p style={{ marginTop: '0.75rem' }}>
            <Link className="btn btn-primary" href={path('govcon')}>
              Full government contracting sheet
            </Link>{' '}
            <Link className="btn btn-ghost" href={path('capability_statement')}>
              Capability statement
            </Link>
          </p>
        </Section>

        <Section id="differentiators" title="Why contact Osaka Oaks" kind="howto">
          <ul>
            {COMPANY.differentiators.map((d) => (
              <li key={d}>{d}</li>
            ))}
          </ul>
        </Section>

        <Section id="experience" title="Selected experience" kind="api">
          <p>
            Personnel experience across federal software factories, state agencies, and enterprise
            infrastructure — with clear disclaimers on{' '}
            <Link href={path('past_performance')} className="underline">
              Past Performance
            </Link>
            .
          </p>
        </Section>

        <Section id="teaming" title="Teaming &amp; subcontracting" kind="concept">
          <p>
            A technical small-business partner for primes — DevSecOps, identity, cloud, and{' '}
            {COMPANY.productName}.
          </p>
          <p style={{ marginTop: '0.75rem' }}>
            <Link className="btn btn-primary" href={path('teaming')}>
              Discuss a Teaming Opportunity
            </Link>
          </p>
        </Section>

        <Section id="veteransconnect" title="Flagship product — VeteransConnect" kind="warning">
          <p>
            Secure benefits navigation for veterans (Login.gov / ID.me, Profile Service, VA APIs).
          </p>
          <div style={{ marginTop: '0.75rem', display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            <Link className="btn btn-ghost" href="/api/auth/login-gov">
              Veterans — Sign in with Login.gov
            </Link>
            <Link className="btn btn-primary" href="/api/auth/okta">
              Staff — Sign in with Okta
            </Link>
            <Link
              className="btn btn-ghost"
              href="/api/auth/logout"
              style={{ borderColor: '#dc2626', color: '#dc2626' }}
            >
              Sign Out
            </Link>
          </div>
        </Section>

        <Section id="cta-contact" title="Contact capture" kind="security">
          <p>
            Named POC: {COMPANY.contact.contractsName} — {COMPANY.contact.contractsTitle}.
            {COMPANY.contact.contractsEmail ? ` ${COMPANY.contact.contractsEmail}` : ''}
            {COMPANY.contact.contractsPhone ? ` · ${COMPANY.contact.contractsPhone}` : ''}
          </p>
          <p style={{ marginTop: '0.75rem' }}>
            <Link className="btn btn-primary" href={path('contact')}>
              Contact Contracts POC
            </Link>{' '}
            <Link className="btn btn-ghost" href={path('capability_statement')}>
              Download Capability Statement
            </Link>
          </p>
        </Section>
      </section>
    </AppShell>
  );
}
