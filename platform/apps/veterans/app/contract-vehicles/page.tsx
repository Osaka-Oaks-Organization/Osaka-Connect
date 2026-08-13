'use client';

import Link from 'next/link';
import { AppShell } from '@/components/AppShell';
import { Section } from '@/components/Section';
import { COMPANY } from '@/lib/company';
import { path } from '@/routes/registry';

export default function ContractVehiclesPage() {
  return (
    <AppShell title="Contract Vehicles">
      <p className="muted">How to buy — honest status for contracting officers and primes.</p>

      <Section id="status" title="Current status" kind="warning">
        <p>{COMPANY.vehiclesNote}</p>
        <p style={{ marginTop: '0.75rem' }}>
          When awards are in place, this page will list vehicle name, contract number, SINs, period,
          and ordering instructions as selectable text.
        </p>
      </Section>

      <Section id="pathways" title="Ordering pathways today" kind="howto">
        <ul>
          <li>Open-market procurement where permitted</li>
          <li>Subcontract / teaming under a prime&apos;s vehicle</li>
          <li>
            Direct engagement via{' '}
            <Link href={path('contact')} className="underline">
              capture POC
            </Link>
          </li>
        </ul>
      </Section>

      <Section id="teaming-cta" title="Primes" kind="concept">
        <p>
          Looking for an SDVOSB technical partner? See{' '}
          <Link href={path('teaming')} className="underline">
            Teaming &amp; Subcontracting
          </Link>
          .
        </p>
      </Section>
    </AppShell>
  );
}
