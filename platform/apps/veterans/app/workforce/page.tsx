'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { PortalShell } from '@/components/PortalShell';

type Session = {
  ok: boolean;
  person_id?: string;
  display_name?: string | null;
  verified_email?: string | null;
  roles?: string[];
  plane?: string;
  idp?: string;
};

type WorkforceShortcut = {
  href: string;
  title: string;
  body: string;
  roles: string[];
  external?: boolean;
};

const WORKFORCE_SHORTCUTS: WorkforceShortcut[] = [
  {
    href: '/staff',
    title: 'Staff Console',
    body: 'Manage veteran cases, benefit applications, and user support tickets.',
    roles: ['staff', 'admin'],
  },
  {
    href: '/admin',
    title: 'Admin Console',
    body: 'User management, system configuration, and access control.',
    roles: ['admin'],
  },
  {
    href: 'https://login.osakaoaks.org/app/UserHome',
    title: 'Okta Dashboard',
    body: 'Access your Okta applications and single sign-on portal.',
    roles: ['staff', 'admin'],
    external: true,
  },
  {
    href: 'https://login.osakaoaks.org/admin',
    title: 'Okta Admin',
    body: 'Manage Okta users, groups, applications, and policies.',
    roles: ['admin'],
    external: true,
  },
  {
    href: '/profile',
    title: 'My Profile',
    body: 'Update your contact information and notification preferences.',
    roles: ['user', 'staff', 'admin'],
  },
];

export default function WorkforcePage() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/auth/me')
      .then((r) => r.json())
      .then((data) => {
        setSession(data);
        setLoading(false);
      })
      .catch(() => {
        setSession({ ok: false });
        setLoading(false);
      });
  }, []);

  if (loading) {
    return (
      <PortalShell title="Workforce Portal">
        <div className="portal-banner">
          <p>Loading...</p>
        </div>
      </PortalShell>
    );
  }

  if (!session?.ok) {
    return (
      <PortalShell title="Workforce Portal">
        <div className="portal-banner">
          <h2>Access Denied</h2>
          <p>Please sign in with your Okta workforce account.</p>
          <Link href="/api/auth/okta" className="btn btn-primary" style={{ marginTop: '1rem' }}>
            Sign in with Okta
          </Link>
        </div>
      </PortalShell>
    );
  }

  const name = session.display_name ?? session.verified_email ?? 'User';
  const roles = session.roles ?? ['user'];
  const isAdmin = roles.includes('admin');
  const isStaff = roles.includes('staff');

  const availableShortcuts = WORKFORCE_SHORTCUTS.filter((shortcut) => {
    return shortcut.roles.some((role) => roles.includes(role));
  });

  return (
    <PortalShell
      title="Workforce Portal"
      actions={
        <Link
          className="btn btn-ghost"
          href="/api/auth/logout"
          style={{ borderColor: '#dc2626', color: '#dc2626' }}
        >
          Sign Out
        </Link>
      }
    >
      <section className="portal-banner" aria-label="Welcome">
        <p className="portal-banner-kicker">VeteransConnect Workforce</p>
        <h2 className="portal-banner-title">Welcome, {name}</h2>
        <p className="portal-banner-copy">
          Signed in as {isAdmin ? 'Administrator' : isStaff ? 'Staff Member' : 'User'} ·{' '}
          <code>{session.person_id ?? '…'}</code>
        </p>
      </section>

      <section className="portal-stat-grid" aria-label="Status">
        <article className="portal-stat">
          <h3>Identity Provider</h3>
          <p className="portal-stat-value">{session.idp?.toUpperCase() ?? 'Okta'}</p>
          <p className="muted">Workforce authentication</p>
        </article>
        <article className="portal-stat">
          <h3>Access Level</h3>
          <p className="portal-stat-value">{isAdmin ? 'Admin' : isStaff ? 'Staff' : 'User'}</p>
          <p className="muted">{roles.join(', ')}</p>
        </article>
        <article className="portal-stat">
          <h3>Plane</h3>
          <p className="portal-stat-value">{session.plane ?? 'workforce'}</p>
          <p className="muted">Authorization context</p>
        </article>
      </section>

      <section className="portal-card-grid" aria-label="Quick Actions">
        {availableShortcuts.map((shortcut) => {
          if (shortcut.external) {
            return (
              <a
                key={shortcut.href}
                href={shortcut.href}
                className="portal-card"
                target="_blank"
                rel="noopener noreferrer"
              >
                <h3>
                  {shortcut.title} <span style={{ fontSize: '0.8em' }}>↗</span>
                </h3>
                <p>{shortcut.body}</p>
              </a>
            );
          }
          return (
            <Link key={shortcut.href} href={shortcut.href} className="portal-card">
              <h3>{shortcut.title}</h3>
              <p>{shortcut.body}</p>
            </Link>
          );
        })}
      </section>

      <section className="portal-panel" aria-label="Information">
        <h2>About Workforce Portal</h2>
        <p className="muted">
          This portal provides VeteransConnect staff and administrators with access to internal
          tools, veteran case management, and system configuration.
        </p>
        <ul style={{ marginTop: '1rem', paddingLeft: '1.5rem' }}>
          <li>
            <strong>Staff Console:</strong> Review and manage veteran benefit cases and support
            tickets
          </li>
          {isAdmin && (
            <li>
              <strong>Admin Console:</strong> Configure users, permissions, and system settings
            </li>
          )}
          <li>
            <strong>Okta Integration:</strong> Single sign-on access to all workforce applications
          </li>
        </ul>
      </section>
    </PortalShell>
  );
}
