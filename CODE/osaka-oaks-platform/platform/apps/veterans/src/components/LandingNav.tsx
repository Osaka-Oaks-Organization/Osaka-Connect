'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

/** Prefer `/#section` so links work from any route (not bare `#section`). */
const NAV_LINKS = [
  { href: '/#home', label: 'Home' },
  { href: '/#about', label: 'About' },
  { href: '/#services', label: 'Services' },
  { href: '/#capabilities', label: 'Capabilities' },
  { href: '/#industries', label: 'Industries' },
  { href: '/#insights', label: 'Insights' },
  { href: '/#contact', label: 'Contact' },
];

function hashFromHref(href: string) {
  const i = href.indexOf('#');
  return i >= 0 ? href.slice(i) : '';
}

export function LandingNav() {
  const pathname = usePathname();
  const [activeHash, setActiveHash] = useState('');

  useEffect(() => {
    const applyHash = () => {
      const hash = window.location.hash;
      setActiveHash(hash);
      if (!hash || pathname !== '/') return;
      const id = decodeURIComponent(hash.slice(1));
      const el = document.getElementById(id);
      if (el) {
        // CSS scroll-margin-top handles sticky offset
        el.scrollIntoView({ behavior: 'smooth' });
      }
    };

    const t = window.setTimeout(applyHash, 0);
    window.addEventListener('hashchange', applyHash);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('hashchange', applyHash);
    };
  }, [pathname]);

  const handleHashClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    const hash = hashFromHref(href);
    const id = hash.replace('#', '');
    if (!id) return;

    if (pathname !== '/') {
      // Full navigation so other routes land on home + fragment
      return;
    }

    e.preventDefault();
    const targetElement = document.getElementById(id);
    if (targetElement) {
      targetElement.scrollIntoView({ behavior: 'smooth' });
      window.history.pushState(null, '', href);
      setActiveHash(hash);
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    }
  };

  return (
    <header className="nav">
      <Link href="/" className="brand">
        <span style={{ color: 'var(--navy)' }}>OSAKA OAKS</span>
        <span style={{ fontSize: '0.75rem', marginLeft: '0.35rem', color: 'var(--gold)' }}>LLC</span>
      </Link>

      <nav className="nav-links" aria-label="Primary">
        {NAV_LINKS.map((link) => {
          const hash = hashFromHref(link.href);
          const isActive = pathname === '/' && activeHash === hash;
          return (
            <a
              key={link.href}
              href={link.href}
              onClick={(e) => handleHashClick(e, link.href)}
              className={isActive ? 'active' : undefined}
            >
              {link.label}
            </a>
          );
        })}
      </nav>

      <Link
        className="btn btn-primary"
        href="/api/auth/okta"
        style={{ background: 'var(--gold)', color: 'var(--ink)' }}
      >
        Request a Consultation
      </Link>
    </header>
  );
}
