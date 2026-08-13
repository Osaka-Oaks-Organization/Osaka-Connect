'use client';

import Link from 'next/link';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { CommandPalette } from '@/components/CommandPalette';
import { FloatingAgent } from '@/components/FloatingAgent';
import { SiteHeader } from '@/components/SiteHeader';
import { COMPANY } from '@/lib/company';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';

type Me = {
  ok: boolean;
  roles?: string[];
};

/** @deprecated Prefer SiteHeader — kept as alias for any leftover imports. */
export function SiteNav() {
  return <SiteHeader />;
}

export function AppShell({ children, title }: { children: React.ReactNode; title?: string }) {
  const path = usePathname() ?? '';
  const [roles, setRoles] = useState<string[]>(['user']);

  useEffect(() => {
    fetch('/api/auth/me')
      .then((r) => r.json())
      .then((j: Me) => setRoles(j.roles?.length ? j.roles : ['user']))
      .catch(() => setRoles(['user']));
  }, [path]);

  return (
    <>
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      <SiteHeader />
      <CommandPalette userRoles={roles} />
      <p className="sr-only">Press Control or Command K to open the command palette.</p>
      <main id="main-content">
        <div className="page-chrome">
          <Breadcrumbs />
          {title ? <h1>{title}</h1> : null}
          {children}
        </div>
      </main>
      <footer className="site-footer">
        <div className="footer-grid">
          <div>
            <strong>{COMPANY.legalName}</strong>
            <p className="muted">
              {COMPANY.brandName} · {COMPANY.productName} — secure IT and veteran benefits
              navigation.
            </p>
          </div>
          <div>
            <strong>Contracting</strong>
            <ul>
              <li>
                <Link href="/capability-statement">Capability statement</Link>
              </li>
              <li>
                <Link href="/small-business">Teaming</Link>
              </li>
              <li>
                <Link href="/government-contracting">Government contracting</Link>
              </li>
              <li>
                <Link href="/accessibility">Section 508</Link>
              </li>
            </ul>
          </div>
          <div>
            <strong>Product</strong>
            <ul>
              <li>
                <Link href="/dashboard">VeteransConnect app</Link>
              </li>
              <li>
                <Link href="/about">Leadership</Link>
              </li>
              <li>
                <Link href="/contact">Contact</Link>
              </li>
              <li>
                <Link href="/privacy">Privacy</Link>
              </li>
              <li>
                <Link href="/insights">Insights</Link>
              </li>
              <li>
                <Link href="/learn">Learning tracks</Link>
              </li>
              <li>
                <Link href="/track">Track shipment</Link>
              </li>
              <li>
                <Link href="/sitemap">Sitemap</Link>
              </li>
            </ul>
          </div>
        </div>
        <p className="muted footer-note">
          Do not submit classified, CUI, export-controlled, or procurement-sensitive information
          through public forms. Agency seals are not used and do not imply endorsement. The site
          assistant is for public navigation help only — named capture POCs remain the primary
          contact.
        </p>
      </footer>
      <FloatingAgent />
    </>
  );
}
