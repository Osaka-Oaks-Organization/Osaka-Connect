'use client';

import { AppShell } from '@/components/AppShell';
import { Section } from '@/components/Section';
import { COMPANY } from '@/lib/company';

const PERSONNEL = [
  {
    customer: 'U.S. Army Software Factory',
    type: 'Federal',
    challenge: 'Secure, repeatable platform delivery',
    role: 'Platform / DevSecOps engineering',
    tech: 'Cloud-native pipelines, containers, automation',
    deliverables: 'Pipeline / platform engineering support',
    result: 'Hardened delivery practices in a federal software factory context',
    period: 'Personnel experience (pre- / outside Osaka Oaks)',
  },
  {
    customer: 'Texas Attorney General',
    type: 'State',
    challenge: 'Cloud infrastructure & security posture',
    role: 'Cloud infrastructure & security',
    tech: 'Cloud platforms, security controls',
    deliverables: 'Infrastructure and security engineering',
    result: 'Improved cloud security operations for a state agency environment',
    period: 'Personnel experience (pre- / outside Osaka Oaks)',
  },
  {
    customer: 'Austin Public Health',
    type: 'Local',
    challenge: 'Identity and systems management',
    role: 'Identity & systems management',
    tech: 'Identity, systems administration',
    deliverables: 'Identity and systems support',
    result: 'Stabilized identity operations for public-health systems',
    period: 'Personnel experience (pre- / outside Osaka Oaks)',
  },
];

export default function PastPerformancePage() {
  return (
    <AppShell title="Past Performance">
      <Section id="disclaimer" title="Personnel experience disclaimer" kind="warning">
        <p className="disclaimer">
          The experience below reflects work performed by {COMPANY.legalName} personnel before or
          outside their employment with {COMPANY.legalName} and is provided to demonstrate relevant
          individual qualifications. It is not claimed as corporate contract past performance unless
          separately identified.
        </p>
      </Section>

      <Section id="corporate" title="Corporate past performance" kind="concept">
        <p className="muted">
          No prime-contract corporate awards are listed yet. Awards will appear here with agency,
          contract number, period, value, and outcome when awarded and releasable.
        </p>
      </Section>

      <Section id="personnel" title="Founder / key-personnel experience" kind="howto">
        <div className="panel" style={{ overflowX: 'auto' }}>
          <table>
            <thead>
              <tr>
                <th>Customer type</th>
                <th>Customer</th>
                <th>Challenge</th>
                <th>Role</th>
                <th>Technologies</th>
                <th>Deliverables</th>
                <th>Result</th>
                <th>Period</th>
              </tr>
            </thead>
            <tbody>
              {PERSONNEL.map((row) => (
                <tr key={row.customer}>
                  <td>{row.type}</td>
                  <td>{row.customer}</td>
                  <td>{row.challenge}</td>
                  <td>{row.role}</td>
                  <td>{row.tech}</td>
                  <td>{row.deliverables}</td>
                  <td>{row.result}</td>
                  <td>{row.period}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="muted" style={{ marginTop: '0.75rem' }}>
          Additional commercial / enterprise experience (e.g., Samsung, Vendor-Safe Technology)
          available on request. No restricted system names, classified details, or protected data.
        </p>
      </Section>

      <Section id="product" title="Internal product / demonstration" kind="api">
        <p>
          <strong>{COMPANY.productName}</strong> — secure veteran benefits navigation platform
          (Login.gov / ID.me, Profile Service, VA API integration). Available for pilot and market
          research engagement (submission ref. {COMPANY.submissionId}).
        </p>
      </Section>
    </AppShell>
  );
}
