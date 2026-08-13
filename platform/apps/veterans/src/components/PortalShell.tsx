'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState, useDeferredValue, startTransition } from 'react';
import { CommandPalette } from '@/components/CommandPalette';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

type Me = {
  ok: boolean;
  display_name?: string | null;
  verified_email?: string | null;
  assurance_level?: string;
  roles?: string[];
  plane?: string;
};

const NAV = [
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/claims', label: 'Claims' },
  { href: '/benefits', label: 'Benefits' },
  { href: '/forms', label: 'VA Forms' },
  { href: '/facilities', label: 'Facilities' },
  { href: '/service-history', label: 'Service history' },
  { href: '/track', label: 'Track shipment' },
  { href: '/profile', label: 'Profile' },
] as const;

function linkActive(path: string, href: string) {
  if (href === '/dashboard') return path === '/dashboard';
  return path === href || path.startsWith(`${href}/`);
}

/**
 * HTML5 CSS Grid user portal: aside (nav) · header · main · footer.
 * Marketing SiteHeader omitted so veteran tasks stay primary.
 */
export function PortalShell({
  children,
  title,
  actions,
  hero,
}: {
  children: React.ReactNode;
  title?: string;
  actions?: React.ReactNode;
  /** Optional hero slot rendered above page content inside <main>. */
  hero?: React.ReactNode;
}) {
  const path = usePathname() ?? '';
  const deferredPath = useDeferredValue(path);
  const [me, setMe] = useState<Me | null>(null);
  const [navOpen, setNavOpen] = useState(false);
  const [query, setQuery] = useState('');

  useEffect(() => {
    let cancelled = false;
    fetch('/api/auth/me')
      .then((r) => r.json())
      .then((j: Me) => {
        if (!cancelled) setMe(j);
      })
      .catch(() => {
        if (!cancelled) setMe({ ok: false });
      });
    return () => {
      cancelled = true;
    };
  }, [deferredPath]);

  useEffect(() => {
    startTransition(() => setNavOpen(false));
  }, [path]);

  useEffect(() => {
    if (!navOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setNavOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [navOpen]);

  const roles = me?.roles?.length ? me.roles : ['user'];
  const name = me?.display_name ?? me?.verified_email ?? 'Veteran';

  return (
    <div className="portal-layout min-h-screen bg-slate-100 text-slate-900">
      <a
        href="#portal-main"
        className="skip-link sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-amber-400 focus:px-3 focus:py-2 focus:text-slate-950"
      >
        Skip to portal content
      </a>

      {/* Side container — navigation */}
      <aside
        id="portal-sidebar-nav"
        className={cn(
          'portal-sidebar z-20 flex flex-col gap-4 bg-slate-950 px-4 py-5 text-slate-200',
          navOpen && 'is-open'
        )}
        aria-label="Portal navigation"
      >
        <div className="portal-brand grid gap-0.5 border-b border-slate-700 px-2 pb-3">
          <Link
            href="/dashboard"
            className="text-base font-bold text-slate-50 no-underline"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            VeteransConnect
          </Link>
          <span className="text-xs font-semibold uppercase tracking-wide text-amber-400/90">
            User portal
          </span>
        </div>

        <nav className="portal-nav grid flex-1 gap-1" aria-label="Portal sections">
          {NAV.map((item) => {
            const active = linkActive(path, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'rounded-md px-3 py-2.5 text-sm font-semibold no-underline transition-colors',
                  active
                    ? 'bg-sky-700 text-white'
                    : 'text-slate-200 hover:bg-slate-800 hover:text-white'
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="portal-sidebar-foot grid gap-1 border-t border-slate-700 pt-3">
          <Link
            href="/"
            className="rounded-md px-3 py-1.5 text-sm text-slate-400 no-underline hover:text-slate-100"
          >
            Public site
          </Link>
          {(roles.includes('staff') || roles.includes('admin')) && (
            <Link
              href="/staff"
              className="rounded-md px-3 py-1.5 text-sm text-slate-400 no-underline hover:text-slate-100"
            >
              Staff tools
            </Link>
          )}
        </div>
      </aside>

      {/* Top navigation bar */}
      <header className="portal-topbar flex items-center gap-3 border-b border-slate-200 bg-white px-4 py-2 md:px-5">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="portal-menu-btn md:hidden"
          aria-expanded={navOpen}
          aria-controls="portal-sidebar-nav"
          onClick={() => setNavOpen((v) => !v)}
        >
          Menu
        </Button>

        <div className="portal-topbar-search min-w-0 flex-1" role="search">
          <label className="sr-only" htmlFor="portal-search">
            Search portal
          </label>
          <input
            id="portal-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search claims, forms, facilities…"
            className="w-full max-w-md rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none ring-sky-600 focus:ring-2"
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                const q = query.trim();
                if (q) window.location.href = `/forms?q=${encodeURIComponent(q)}`;
              }
            }}
          />
        </div>

        <div className="portal-user flex shrink-0 items-center gap-2">
          <div className="hidden text-right sm:block">
            <p className="portal-user-name text-sm font-semibold text-slate-900">{name}</p>
            <p className="portal-user-meta text-xs text-slate-500">{me?.assurance_level ?? '—'}</p>
          </div>
          {me?.plane ? (
            <Badge variant="secondary" className="hidden capitalize lg:inline-flex">
              {me.plane}
            </Badge>
          ) : null}
          <Button asChild variant="outline" size="sm">
            <Link href="/api/auth/logout">Sign out</Link>
          </Button>
        </div>
      </header>

      {/* Main content container */}
      <main id="portal-main" className="portal-main min-w-0 overflow-auto p-4 md:p-6">
        {(title || actions) && (
          <div className="portal-page-head mb-5 flex flex-wrap items-end justify-between gap-3">
            {title ? (
              <h1
                className="text-2xl font-bold tracking-tight text-slate-900 md:text-3xl"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {title}
              </h1>
            ) : (
              <span />
            )}
            {actions ? (
              <div className="portal-page-actions flex flex-wrap gap-2">{actions}</div>
            ) : null}
          </div>
        )}
        {hero}
        <div className="portal-content-grid mx-auto grid max-w-6xl gap-6">{children}</div>
      </main>

      {/* Footer */}
      <footer className="portal-footer border-t border-slate-200 bg-white px-4 py-4 text-sm text-slate-600 md:px-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <p>
            <span className="font-semibold text-slate-800">VeteransConnect</span>
            <span className="mx-2 text-slate-300">·</span>
            Secure veteran services portal
          </p>
          <nav className="flex flex-wrap gap-4" aria-label="Portal footer">
            <Link href="/profile" className="hover:text-slate-900">
              Profile
            </Link>
            <Link href="/contact" className="hover:text-slate-900">
              Support
            </Link>
            <Link href="/" className="hover:text-slate-900">
              Osaka Oaks
            </Link>
          </nav>
        </div>
      </footer>

      {navOpen ? (
        <button
          type="button"
          className="fixed inset-0 z-10 bg-slate-950/40 md:hidden"
          aria-label="Close menu"
          onClick={() => setNavOpen(false)}
        />
      ) : null}

      <CommandPalette userRoles={roles} />
    </div>
  );
}
