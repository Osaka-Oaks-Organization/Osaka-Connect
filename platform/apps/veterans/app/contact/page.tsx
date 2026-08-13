'use client';

import { useState } from 'react';
import { AppShell } from '@/components/AppShell';
import { Section } from '@/components/Section';
import { COMPANY } from '@/lib/company';

const INQUIRY_TYPES = [
  'Government opportunity',
  'Prime-contractor teaming',
  'Subcontracting',
  'Request capability statement',
  'Commercial services',
  'VeteransConnect pilot',
  'General inquiry',
] as const;

export default function ContactPage() {
  const c = COMPANY.contact;
  const [status, setStatus] = useState<'idle' | 'copied' | 'error'>('idle');

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const lines = [
      `Inquiry type: ${fd.get('inquiry_type')}`,
      `Name: ${fd.get('name')}`,
      `Organization: ${fd.get('organization')}`,
      `Agency / company: ${fd.get('agency')}`,
      `Work email: ${fd.get('email')}`,
      `Opportunity / project: ${fd.get('opportunity')}`,
      `NAICS / solicitation: ${fd.get('solicitation')}`,
      `Response deadline: ${fd.get('deadline')}`,
      `Required capability: ${fd.get('capability')}`,
      `Preferred contact: ${fd.get('preferred_contact')}`,
      `Message: ${fd.get('message')}`,
    ];
    const body = lines.join('\n');
    const to = c.contractsEmail ?? '';
    if (to) {
      window.location.href = `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(
        `[Osaka Oaks] ${fd.get('inquiry_type')}`
      )}&body=${encodeURIComponent(body)}`;
      setStatus('copied');
      return;
    }
    void navigator.clipboard?.writeText(body).then(
      () => setStatus('copied'),
      () => setStatus('error')
    );
  }

  return (
    <AppShell title="Contact">
      <Section id="notice" title="Do not submit controlled information" kind="warning">
        <p>
          Do not submit classified, controlled, export-controlled, procurement-sensitive,
          proprietary, medical, or unnecessary personally identifiable information through this
          public form. Use approved government channels for controlled exchanges.
        </p>
      </Section>

      <Section id="poc" title="Named points of contact" kind="concept">
        <div className="panel">
          <table>
            <tbody>
              <tr>
                <th>Contracts / Capture</th>
                <td>
                  {c.contractsName} — {c.contractsTitle}
                  <br />
                  {c.contractsEmail ?? 'Email: add NEXT_PUBLIC_CONTRACTS_EMAIL'}
                  <br />
                  {c.contractsPhone ?? 'Phone: add NEXT_PUBLIC_CONTRACTS_PHONE'}
                </td>
              </tr>
              <tr>
                <th>Technical</th>
                <td>
                  {c.technicalName} — {c.technicalTitle}
                  <br />
                  {c.technicalEmail ?? 'Email: add NEXT_PUBLIC_TECH_EMAIL'}
                </td>
              </tr>
              <tr>
                <th>Location</th>
                <td>{COMPANY.location}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </Section>

      <Section id="form" title="Inquiry form" kind="howto">
        <form className="panel" onSubmit={onSubmit} style={{ display: 'grid', gap: '0.85rem' }}>
          <label>
            Inquiry type
            <select name="inquiry_type" required className="block w-full mt-1 border p-2 rounded">
              {INQUIRY_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </label>
          <label>
            Name
            <input
              name="name"
              required
              autoComplete="name"
              className="block w-full mt-1 border p-2 rounded"
            />
          </label>
          <label>
            Organization
            <input
              name="organization"
              required
              autoComplete="organization"
              className="block w-full mt-1 border p-2 rounded"
            />
          </label>
          <label>
            Government agency or company
            <input name="agency" className="block w-full mt-1 border p-2 rounded" />
          </label>
          <label>
            Work email
            <input
              name="email"
              type="email"
              required
              inputMode="email"
              autoComplete="email"
              className="block w-full mt-1 border p-2 rounded"
            />
          </label>
          <label>
            Opportunity or project name
            <input name="opportunity" className="block w-full mt-1 border p-2 rounded" />
          </label>
          <label>
            NAICS or solicitation number
            <input name="solicitation" className="block w-full mt-1 border p-2 rounded" />
          </label>
          <label>
            Response deadline
            <input name="deadline" type="date" className="block w-full mt-1 border p-2 rounded" />
          </label>
          <label>
            Required capability
            <input name="capability" className="block w-full mt-1 border p-2 rounded" />
          </label>
          <label>
            Preferred contact method
            <select name="preferred_contact" className="block w-full mt-1 border p-2 rounded">
              <option>Email</option>
              <option>Phone</option>
              <option>Either</option>
            </select>
          </label>
          <label>
            Message (unclassified only)
            <textarea name="message" rows={4} className="block w-full mt-1 border p-2 rounded" />
          </label>
          <button type="submit" className="btn btn-primary">
            {c.contractsEmail ? 'Open email to Contracts POC' : 'Copy inquiry to clipboard'}
          </button>
          {status === 'copied' ? (
            <p className="muted">Ready — email client opened or inquiry copied.</p>
          ) : null}
          {status === 'error' ? (
            <p className="muted">Could not copy. Set NEXT_PUBLIC_CONTRACTS_EMAIL for mailto.</p>
          ) : null}
        </form>
      </Section>
    </AppShell>
  );
}
