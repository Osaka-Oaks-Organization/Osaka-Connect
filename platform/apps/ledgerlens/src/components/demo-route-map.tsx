'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSession } from 'next-auth/react';

const ROUTES: { href: string; label: string }[] = [
  { href: '/', label: 'Home' },
  { href: '/features', label: 'Features' },
  { href: '/about', label: 'About' },
  { href: '/contact', label: 'Contact' },
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/forecast', label: 'Forecast' },
  { href: '/transactions', label: 'Transactions' },
  { href: '/transactions/new', label: 'New txn' },
  { href: '/workspace', label: 'Workspace' },
  { href: '/workspace/budget', label: 'Budget' },
  { href: '/workspace/documents', label: 'Documents' },
  { href: '/workspace/math', label: 'Math lab' },
  { href: '/workspace/credit', label: 'Credit' },
  { href: '/workspace/disputes', label: 'Disputes' },
  { href: '/profile', label: 'Profile' },
  { href: '/settings', label: 'Settings' },
  { href: '/admin', label: 'Admin' },
];

export function DemoRouteMap() {
  const pathname = usePathname();
  const { data: session } = useSession();
  if (!session?.user?.isDemo) return null;
  if (pathname === '/login') return null;
  if (pathname?.startsWith('/workspace')) return null;

  return (
    <div className="mb-6 rounded-lg border border-teal-700/40 bg-teal-50 p-4 dark:bg-teal-950/40">
      <p className="mb-2 text-sm font-semibold text-teal-900 dark:text-teal-100">
        Demo session — click through every route
      </p>
      <div className="flex flex-wrap gap-2">
        {ROUTES.map((route) => {
          const active = pathname === route.href;
          return (
            <Link
              key={route.href}
              href={route.href}
              className={`rounded-full px-3 py-1 text-xs font-medium ${
                active
                  ? 'bg-teal-700 text-white'
                  : 'bg-white text-teal-900 hover:bg-teal-100 dark:bg-teal-900 dark:text-teal-50'
              }`}
            >
              {route.label}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
