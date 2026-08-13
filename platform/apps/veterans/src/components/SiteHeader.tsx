'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { usePathname } from 'next/navigation';
import { primaryNav } from '@/routes/registry';
import { ThemeToggle } from '@/components/ThemeToggle';
import { COMPANY, displayId, heldCerts, samStatusLine } from '@/lib/company';

type Me = {
  ok: boolean;
  person_id?: string;
  display_name?: string | null;
  assurance_level?: string;
  roles?: string[];
  rbac?: { can_staff?: boolean; can_admin?: boolean };
};

const SHORT_LABEL: Record<string, string> = {
  home: 'Home',
  capabilities: 'Capabilities',
  govcon: 'Contracting',
  past_performance: 'Past performance',
  teaming: 'Teaming',
  about: 'About',
  insights: 'Insights',
  contact: 'Contact',
};

function linkActive(path: string, href: string) {
  return path === href || (href !== '/' && path.startsWith(`${href}/`));
}

/** Eyebrow — wrapping cluster, dark text on light sky (508 contrast). */
function CredentialsBar() {
  const held = heldCerts();
  const pending = (v: string | null, kind: string) =>
    !v || displayId(v, kind).startsWith('Pending');

  return (
    <div
      className="w-full border-b border-sky-300 bg-sky-100 text-slate-900"
      role="region"
      aria-label="Contracting identifiers"
    >
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-5 gap-y-2 px-4 py-2.5 text-xs font-mono md:px-6">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-4 gap-y-1">
          <span>
            <span className="font-medium text-slate-700">UEI:</span>{' '}
            <span
              className={`select-all font-semibold ${pending(COMPANY.uei, 'UEI') ? 'text-amber-800' : 'text-slate-900'}`}
            >
              {displayId(COMPANY.uei, 'UEI')}
            </span>
          </span>
          <span>
            <span className="font-medium text-slate-700">CAGE:</span>{' '}
            <span
              className={`select-all font-semibold ${pending(COMPANY.cage, 'CAGE') ? 'text-amber-800' : 'text-slate-900'}`}
            >
              {displayId(COMPANY.cage, 'CAGE')}
            </span>
          </span>
          <span>
            <span className="font-medium text-slate-700">SAM.gov:</span>{' '}
            <a
              href={COMPANY.samUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-slate-900 underline decoration-slate-400 underline-offset-2 hover:decoration-slate-700"
            >
              {samStatusLine()}
            </a>
          </span>
          <span>
            <span className="font-medium text-slate-700">NAICS:</span>{' '}
            <span className="select-all font-semibold text-slate-900">
              {COMPANY.primaryNaics.code}
            </span>
          </span>
          <span className="hidden sm:inline">
            <span className="font-medium text-slate-700">Vehicles:</span>{' '}
            <span className="font-semibold text-slate-800">Open market / teaming</span>
          </span>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {held.length > 0 ? (
            held
              .filter((c) => c.id === 'sdvosb' || c.id === 'vob')
              .map((c) => (
                <span
                  key={c.id}
                  className="rounded border border-amber-700/40 bg-amber-100 px-2 py-0.5 font-sans text-[0.7rem] font-semibold text-amber-950"
                >
                  {c.label}
                </span>
              ))
          ) : (
            <span className="rounded border border-slate-400 bg-white/70 px-2 py-0.5 font-sans text-[0.7rem] font-semibold text-slate-800">
              Confirm VetCert before listing
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Drop-in site chrome: nothing positioned absolute.
 * Three-zone flex — lockup | reel | actions. Desktop nav at xl (1280px).
 */
export function SiteHeader() {
  const path = usePathname() ?? '';
  const [me, setMe] = useState<Me | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const roles = me?.roles?.length ? me.roles : [];

  useEffect(() => {
    fetch('/api/auth/me')
      .then((r) => r.json())
      .then((j: Me) => setMe(j))
      .catch(() => setMe({ ok: false }));
  }, [path]);

  useEffect(() => {
    setMenuOpen(false);
  }, [path]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  const publicLinks = useMemo(() => primaryNav(roles.length ? roles : ['user']), [roles]);

  return (
    <>
      <CredentialsBar />

      <header className="sticky top-0 z-50 border-b border-neutral-800 bg-neutral-950 text-neutral-100">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 md:gap-6 md:px-6">
          {/* Zone 1 — lockup: in normal flow, never shrinks */}
          <Link
            href="/"
            className="flex shrink-0 flex-col leading-tight"
            onClick={() => setMenuOpen(false)}
          >
            <span
              className="text-lg font-bold text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Osaka Oaks
            </span>
            <span className="text-[0.7rem] font-bold uppercase tracking-wide text-amber-400">
              VeteransConnect
            </span>
          </Link>

          {/* Zone 2 — nav: only at xl+; min-w-0 so flex can shrink */}
          <nav className="hidden min-w-0 flex-1 xl:flex" aria-label="Primary">
            <ul className="flex min-w-0 items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {publicLinks.map((l) => {
                const active = linkActive(path, l.path);
                return (
                  <li key={l.id} className="shrink-0">
                    <Link
                      href={l.path}
                      aria-current={active ? 'page' : undefined}
                      className={[
                        'whitespace-nowrap rounded-md px-3 py-2 text-sm font-semibold',
                        active
                          ? 'bg-amber-400/20 text-white shadow-[inset_0_-2px_0_#d4b56a]'
                          : 'text-neutral-300 hover:bg-white/5 hover:text-white',
                      ].join(' ')}
                    >
                      {SHORT_LABEL[l.id] ?? l.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          {/* Zone 3 — actions: never shrinks */}
          <div className="ml-auto flex shrink-0 items-center gap-2">
            <ThemeToggle />
            {me?.ok ? (
              <>
                <span className="hidden max-w-[8rem] truncate text-xs text-neutral-400 sm:inline">
                  {me.display_name ?? me.person_id?.slice(0, 8)}
                </span>
                {me.rbac?.can_admin ? (
                  <Link
                    href="/admin"
                    className="hidden rounded-md border border-neutral-600 px-3 py-1.5 text-sm font-semibold text-neutral-100 hover:border-amber-400 sm:inline-flex"
                  >
                    Admin
                  </Link>
                ) : null}
                <Link
                  href="/api/auth/logout"
                  className="rounded-md border border-neutral-600 px-3 py-1.5 text-sm font-semibold text-neutral-100 hover:border-amber-400"
                >
                  Sign out
                </Link>
              </>
            ) : (
              <>
                {/* One Capability Statement CTA — not in eyebrow */}
                <Link
                  href="/capability-statement"
                  className="hidden rounded-md bg-amber-400 px-3 py-1.5 text-sm font-bold text-neutral-950 hover:bg-amber-300 sm:inline-flex"
                >
                  Capability Statement
                </Link>
                <Link
                  href="/api/auth/login-gov"
                  className="rounded-md border border-neutral-500 px-3 py-1.5 text-sm font-semibold text-neutral-100 hover:border-amber-400"
                >
                  Veteran login
                </Link>
                <Link
                  href="/api/auth/okta"
                  className="rounded-md border border-neutral-500 px-3 py-1.5 text-sm font-semibold text-neutral-100 hover:border-amber-400"
                >
                  Okta login
                </Link>
              </>
            )}
            {/* Hamburger only below xl — never alongside desktop nav */}
            <button
              type="button"
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-neutral-600 bg-neutral-900 text-neutral-100 hover:border-amber-400 xl:hidden"
              aria-expanded={menuOpen}
              aria-controls="mobile-nav"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              onClick={() => setMenuOpen((v) => !v)}
            >
              <span aria-hidden className="text-lg leading-none">
                {menuOpen ? '✕' : '☰'}
              </span>
            </button>
          </div>
        </div>

        {/* Mobile / tablet drawer — below xl only */}
        <nav
          id="mobile-nav"
          className="border-t border-neutral-800 bg-neutral-950 xl:hidden"
          aria-label="Mobile primary"
          hidden={!menuOpen}
        >
          <div className="mx-auto flex max-w-7xl flex-col gap-0.5 px-4 py-3">
            {publicLinks.map((l) => {
              const active = linkActive(path, l.path);
              return (
                <Link
                  key={l.id}
                  href={l.path}
                  aria-current={active ? 'page' : undefined}
                  className={[
                    'rounded-md px-3 py-2.5 text-sm font-semibold',
                    active ? 'bg-amber-400/20 text-white' : 'text-neutral-200 hover:bg-white/5',
                  ].join(' ')}
                >
                  {l.label}
                </Link>
              );
            })}
            <div className="my-2 border-t border-neutral-800" />
            <Link
              href="/capability-statement"
              className="rounded-md px-3 py-2.5 text-sm font-bold text-amber-300"
            >
              Capability Statement
            </Link>
            {me?.ok ? null : (
              <>
                <Link
                  href="/api/auth/login-gov"
                  className="rounded-md px-3 py-2.5 text-sm font-semibold text-neutral-200"
                >
                  Veteran login
                </Link>
                <Link
                  href="/api/auth/okta"
                  className="rounded-md px-3 py-2.5 text-sm font-semibold text-neutral-200"
                >
                  Okta login
                </Link>
              </>
            )}
          </div>
        </nav>
      </header>
    </>
  );
}
