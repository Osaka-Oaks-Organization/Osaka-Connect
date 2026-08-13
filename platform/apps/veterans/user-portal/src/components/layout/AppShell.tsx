import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { TopNav } from './TopNav';
import { HeroBanner } from './HeroBanner';
import { SiteFooter } from './SiteFooter';

const TITLES: Record<string, string> = {
  '/': 'Dashboard',
  '/claims': 'Claims',
  '/benefits': 'Benefits',
  '/forms': 'VA Forms',
  '/facilities': 'Facilities',
  '/service-history': 'Service history',
  '/track': 'Track shipment',
  '/profile': 'Profile',
};

export function AppShell() {
  const { pathname } = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [displayName, setDisplayName] = useState('Veteran');

  useEffect(() => {
    setSidebarOpen(false);
  }, [pathname]);

  useEffect(() => {
    fetch('/api/auth/me', { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.ok) {
          setDisplayName(data.display_name || data.verified_email || 'Veteran');
        }
      })
      .catch(() => undefined);
  }, [pathname]);

  const title = TITLES[pathname] ?? 'Portal';

  return (
    <div className={`portal-grid${sidebarOpen ? ' sidebar-open' : ''}`}>
      <a href="#portal-main" className="skip-link">
        Skip to content
      </a>

      <Sidebar />

      {sidebarOpen ? (
        <button
          type="button"
          className="fixed inset-0 z-30 bg-black/40 md:hidden"
          aria-label="Close navigation overlay"
          onClick={() => setSidebarOpen(false)}
        />
      ) : null}

      <TopNav title={title} onToggleSidebar={() => setSidebarOpen((v) => !v)} />
      <HeroBanner name={displayName} />

      <main id="portal-main" className="portal-main container py-8" tabIndex={-1}>
        <Outlet />
      </main>

      <SiteFooter />
    </div>
  );
}
