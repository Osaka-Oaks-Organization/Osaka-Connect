'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const LINKS = [
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/claims', label: 'Claims' },
  { href: '/benefits', label: 'Benefits' },
  { href: '/service-history', label: 'Service history' },
  { href: '/about', label: 'About' },
  { href: '/profile', label: 'Profile' },
];

export function SiteNav() {
  const path = usePathname() ?? '';
  return (
    <header className="nav">
      <Link href="/" className="brand">
        Veterans<span>Connect</span>
      </Link>
      <nav className="nav-links" aria-label="Primary">
        {LINKS.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className={path === l.href || path.startsWith(`${l.href}/`) ? 'active' : undefined}
          >
            {l.label}
          </Link>
        ))}
      </nav>
      <Link className="btn btn-primary" href="/api/auth/okta">
        Sign in
      </Link>
    </header>
  );
}

export function AppShell({
  children,
  title,
}: {
  children: React.ReactNode;
  title?: string;
}) {
  return (
    <>
      <SiteNav />
      <main>
        {title ? (
          <div className="page">
            <h1>{title}</h1>
            {children}
          </div>
        ) : (
          children
        )}
      </main>
    </>
  );
}
