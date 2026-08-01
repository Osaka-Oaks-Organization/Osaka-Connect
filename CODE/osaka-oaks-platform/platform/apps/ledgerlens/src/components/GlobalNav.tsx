'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import type { Session } from 'next-auth';
import { signOut, useSession } from 'next-auth/react';
import { clearClientPersistedData } from '@/lib/client-persist';
import { ThemeToggle } from './theme-toggle';

function handleSignOut() {
  clearClientPersistedData();
  void signOut({ callbackUrl: '/' });
}

const marketingLinks = [
  { href: '/', label: 'Home' },
  { href: '/features', label: 'Features' },
  { href: '/about', label: 'About' },
  { href: '/contact', label: 'Contact' },
];

const appLinks = [
  { href: '/workspace', label: 'Workspace' },
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/calendar', label: 'Calendar' },
  { href: '/transactions', label: 'Transactions' },
  { href: '/calendar', label: 'Calendar' },
  { href: '/forecast', label: 'Forecast' },
  { href: '/settings', label: 'Settings' },
];

export function GlobalNav({ initialSession }: { initialSession?: Session | null }) {
  const pathname = usePathname();
  const { data: clientSession, status } = useSession();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  // Prefer a session that actually has a user. Avoid treating client `null`
  // (unauthenticated) as authoritative over a valid SSR seed during hydration.
  const seeded = initialSession ?? null;
  const session =
    clientSession?.user != null
      ? (clientSession as Session)
      : seeded?.user != null
        ? seeded
        : ((clientSession as Session | null | undefined) ?? seeded);
  const user = session?.user;
  const showLoading = status === 'loading' && !user;
  const accountName = user?.displayName || user?.name || user?.email || 'Account';
  const initials = accountName
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part: string) => part[0]?.toUpperCase())
    .join('');

  const isActive = (href: string) => {
    if (href === '/') return pathname === '/';
    return Boolean(pathname?.startsWith(href));
  };

  const linkClass = (href: string) =>
    `px-3 py-2 rounded-md text-sm font-medium transition-colors ${
      isActive(href)
        ? 'bg-primary text-primary-foreground'
        : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
    }`;

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8" aria-label="Primary">
        <Link href="/" className="shrink-0 text-xl font-bold tracking-tight text-foreground">
          Ledger<span className="text-primary dark:text-primary">Lens</span>
        </Link>

        <div className="hidden items-center gap-1 lg:flex">
          {marketingLinks.map((item) => (
            <Link key={item.href} href={item.href} className={linkClass(item.href)}>
              {item.label}
            </Link>
          ))}
          <span className="mx-2 h-5 w-px bg-border" aria-hidden />
          {appLinks.map((item) => (
            <Link key={item.href} href={item.href} className={linkClass(item.href)}>
              {item.label}
            </Link>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          {showLoading ? (
            <span className="hidden h-9 w-20 animate-pulse rounded-md bg-muted sm:inline-flex" />
          ) : user ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setAccountMenuOpen((open) => !open)}
                className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-primary text-sm font-semibold text-primary-foreground"
                aria-label={`Account menu for ${accountName}`}
                aria-haspopup="menu"
                aria-expanded={accountMenuOpen}
              >
                {user.avatarUri ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={user.avatarUri} alt="" className="h-full w-full object-cover" />
                ) : (
                  initials || 'U'
                )}
              </button>
              {accountMenuOpen ? (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-64 rounded-md border border-border bg-background py-1 shadow-lg"
                >
                  <div className="border-b border-border px-4 py-3">
                    <p className="truncate text-sm font-medium">{accountName}</p>
                    <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                    {session.profileError ? (
                      <p className="mt-1 text-xs text-destructive">Profile sync is temporarily unavailable.</p>
                    ) : null}
                  </div>
                  <Link href="/settings" role="menuitem" className="block px-4 py-2 text-sm hover:bg-accent">
                    Profile settings
                  </Link>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleSignOut}
                    className="block w-full px-4 py-2 text-left text-sm hover:bg-accent"
                  >
                    Sign out
                  </button>
                </div>
              ) : null}
            </div>
          ) : (
            <Link
              href="/login"
              className="hidden rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 sm:inline-flex"
            >
              Sign In
            </Link>
          )}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((open) => !open)}
            className="rounded-md border border-border p-2 text-foreground hover:bg-accent lg:hidden"
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav"
            aria-label="Toggle menu"
          >
            <span className="material-symbols-outlined text-base leading-none">
              {mobileMenuOpen ? 'close' : 'menu'}
            </span>
          </button>
        </div>
      </nav>

      {mobileMenuOpen ? (
        <div id="mobile-nav" className="space-y-1 border-t border-border px-4 py-3 lg:hidden">
          {[...marketingLinks, ...appLinks].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileMenuOpen(false)}
              className={`block ${linkClass(item.href)}`}
            >
              {item.label}
            </Link>
          ))}
          {user ? (
            <button
              type="button"
              onClick={handleSignOut}
              className="mt-2 block w-full rounded-md bg-primary px-3 py-2 text-center text-sm font-semibold text-primary-foreground"
            >
              Sign out
            </button>
          ) : showLoading ? null : (
            <Link
              href="/login"
              onClick={() => setMobileMenuOpen(false)}
              className="mt-2 block rounded-md bg-primary px-3 py-2 text-center text-sm font-semibold text-primary-foreground"
            >
              Sign In
            </Link>
          )}
        </div>
      ) : null}
    </header>
  );
}
