'use client';

import { ReactNode, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

interface PortalLayoutProps {
  children: ReactNode;
  user?: {
    displayName?: string;
    email?: string;
    personId?: string;
    assuranceLevel?: string;
  };
}

interface NavItem {
  label: string;
  href: string;
  icon: string;
  badge?: string | number;
}

const mainNav: NavItem[] = [
  { label: 'Dashboard', href: '/dashboard', icon: '🏠' },
  { label: 'VA Services', href: '/portal/va-services', icon: '🏛️' },
  { label: 'Claims', href: '/claims', icon: '📋' },
  { label: 'Documents', href: '/portal/documents', icon: '📄' },
  { label: 'Service History', href: '/service-history', icon: '🎖️' },
  { label: 'Facilities', href: '/portal/facilities', icon: '🏥' },
  { label: 'Benefits', href: '/benefits', icon: '💰' },
  { label: 'Profile', href: '/profile', icon: '👤' },
];

const apiNav: NavItem[] = [
  { label: 'Address Validation', href: '/portal/api/address-validation', icon: '📍' },
  { label: 'Appeals Status', href: '/portal/api/appeals-status', icon: '⚖️' },
  { label: 'Benefits Claims', href: '/portal/api/benefits-claims', icon: '💼' },
  { label: 'Clinical Health', href: '/portal/api/clinical-health', icon: '🏥' },
  { label: 'Veteran Confirmation', href: '/portal/api/veteran-confirmation', icon: '✅' },
];

const adminNav: NavItem[] = [
  { label: 'API Keys', href: '/portal/admin/api-keys', icon: '🔑' },
  { label: 'Usage Analytics', href: '/portal/admin/analytics', icon: '📊' },
  { label: 'Settings', href: '/portal/admin/settings', icon: '⚙️' },
];

export function PortalLayout({ children, user }: PortalLayoutProps) {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isActive = (href: string) => {
    if (href === '/dashboard') return pathname === href;
    return pathname?.startsWith(href);
  };

  return (
    <div className="portal-layout">
      {/* Mobile Header */}
      <div className="portal-mobile-header">
        <button
          type="button"
          className="mobile-menu-toggle"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          aria-label="Toggle menu"
        >
          <span className="hamburger-icon">{mobileMenuOpen ? '✕' : '☰'}</span>
        </button>
        <h1 className="portal-logo-mobile">VeteransConnect</h1>
        <div className="mobile-user-menu">
          <button type="button" className="mobile-user-button">
            👤
          </button>
        </div>
      </div>

      {/* Sidebar */}
      <aside
        className={`portal-sidebar ${sidebarOpen ? 'open' : 'collapsed'} ${mobileMenuOpen ? 'mobile-open' : ''}`}
      >
        <div className="sidebar-header">
          <Link href="/dashboard" className="portal-logo">
            <span className="logo-icon">🏛️</span>
            {sidebarOpen && <span className="logo-text">VeteransConnect</span>}
          </Link>
          <button
            type="button"
            className="sidebar-toggle"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            aria-label="Toggle sidebar"
          >
            {sidebarOpen ? '«' : '»'}
          </button>
        </div>

        <nav className="sidebar-nav">
          <div className="nav-section">
            <h3 className="nav-section-title">{sidebarOpen && 'Main'}</h3>
            {mainNav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`nav-item ${isActive(item.href) ? 'active' : ''}`}
                title={item.label}
              >
                <span className="nav-icon">{item.icon}</span>
                {sidebarOpen && <span className="nav-label">{item.label}</span>}
                {item.badge && sidebarOpen && <span className="nav-badge">{item.badge}</span>}
              </Link>
            ))}
          </div>

          <div className="nav-section">
            <h3 className="nav-section-title">{sidebarOpen && 'VA APIs'}</h3>
            {apiNav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`nav-item ${isActive(item.href) ? 'active' : ''}`}
                title={item.label}
              >
                <span className="nav-icon">{item.icon}</span>
                {sidebarOpen && <span className="nav-label">{item.label}</span>}
              </Link>
            ))}
            {sidebarOpen && (
              <Link href="/portal/va-services" className="nav-item-more">
                View all 14 services →
              </Link>
            )}
          </div>

          <div className="nav-section">
            <h3 className="nav-section-title">{sidebarOpen && 'Admin'}</h3>
            {adminNav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`nav-item ${isActive(item.href) ? 'active' : ''}`}
                title={item.label}
              >
                <span className="nav-icon">{item.icon}</span>
                {sidebarOpen && <span className="nav-label">{item.label}</span>}
              </Link>
            ))}
          </div>
        </nav>

        <div className="sidebar-footer">
          {user && sidebarOpen && (
            <div className="user-info">
              <div className="user-avatar">{user.displayName?.charAt(0).toUpperCase() || '?'}</div>
              <div className="user-details">
                <div className="user-name">{user.displayName || 'User'}</div>
                <div className="user-level">{user.assuranceLevel || 'IAL1'}</div>
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* Header */}
      <header className="portal-header">
        <div className="header-search">
          <input
            type="search"
            placeholder="Search services, documents, claims..."
            className="search-input"
          />
        </div>
        <div className="header-actions">
          <button type="button" className="header-action" title="Notifications">
            <span className="action-icon">🔔</span>
            <span className="action-badge">3</span>
          </button>
          <button type="button" className="header-action" title="Help">
            <span className="action-icon">❓</span>
          </button>
          {user && (
            <div className="header-user">
              <div className="user-avatar-small">
                {user.displayName?.charAt(0).toUpperCase() || '?'}
              </div>
              <div className="user-menu-dropdown">
                <Link href="/profile">Profile</Link>
                <Link href="/portal/admin/settings">Settings</Link>
                <Link href="/api/auth/logout">Sign out</Link>
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="portal-main">{children}</main>

      {/* Mobile overlay */}
      {mobileMenuOpen && (
        <div
          className="mobile-overlay"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      <style jsx>{`
        .portal-layout {
          min-height: 100vh;
          display: grid;
          grid-template-columns: 240px minmax(0, 1fr);
          grid-template-rows: 64px minmax(0, 1fr);
          grid-template-areas:
            'sidebar header'
            'sidebar main';
          background: #f8fafc;
        }

        .portal-sidebar {
          grid-area: sidebar;
          display: flex;
          flex-direction: column;
          background: #0f172a;
          color: #f8fafc;
          border-right: 1px solid #1e293b;
          transition: width 0.2s ease;
        }

        .portal-sidebar.collapsed {
          width: 72px;
        }

        .sidebar-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 16px;
          border-bottom: 1px solid #1e293b;
        }

        .portal-logo {
          display: flex;
          align-items: center;
          gap: 12px;
          color: #f8fafc;
          text-decoration: none;
          font-weight: 600;
          font-size: 18px;
        }

        .logo-icon {
          font-size: 24px;
        }

        .sidebar-toggle {
          background: transparent;
          border: none;
          color: #94a3b8;
          cursor: pointer;
          padding: 4px 8px;
          font-size: 18px;
        }

        .sidebar-toggle:hover {
          color: #f8fafc;
        }

        .sidebar-nav {
          flex: 1;
          overflow-y: auto;
          padding: 16px 0;
        }

        .nav-section {
          margin-bottom: 24px;
        }

        .nav-section-title {
          padding: 8px 16px;
          font-size: 11px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          color: #64748b;
          margin: 0 0 4px 0;
        }

        .nav-item {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 10px 16px;
          color: #cbd5e1;
          text-decoration: none;
          transition: all 0.15s ease;
          position: relative;
        }

        .nav-item:hover {
          background: #1e293b;
          color: #f8fafc;
        }

        .nav-item.active {
          background: #0284c7;
          color: #ffffff;
        }

        .nav-item.active::before {
          content: '';
          position: absolute;
          left: 0;
          top: 0;
          bottom: 0;
          width: 4px;
          background: #38bdf8;
        }

        .nav-icon {
          font-size: 18px;
          flex-shrink: 0;
        }

        .nav-label {
          flex: 1;
          font-size: 14px;
        }

        .nav-badge {
          background: #dc2626;
          color: white;
          font-size: 11px;
          padding: 2px 6px;
          border-radius: 10px;
          font-weight: 600;
        }

        .nav-item-more {
          display: block;
          padding: 8px 16px;
          margin: 4px 16px 0 16px;
          font-size: 13px;
          color: #0284c7;
          text-decoration: none;
          text-align: center;
          border: 1px solid #1e293b;
          border-radius: 6px;
        }

        .nav-item-more:hover {
          background: #1e293b;
          border-color: #334155;
        }

        .sidebar-footer {
          padding: 16px;
          border-top: 1px solid #1e293b;
        }

        .user-info {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .user-avatar {
          width: 36px;
          height: 36px;
          border-radius: 50%;
          background: #0284c7;
          color: white;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 600;
          font-size: 14px;
        }

        .user-details {
          flex: 1;
          min-width: 0;
        }

        .user-name {
          font-size: 13px;
          font-weight: 500;
          color: #f8fafc;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .user-level {
          font-size: 11px;
          color: #64748b;
        }

        .portal-header {
          grid-area: header;
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 12px 24px;
          background: white;
          border-bottom: 1px solid #e2e8f0;
        }

        .header-search {
          flex: 1;
          max-width: 480px;
        }

        .search-input {
          width: 100%;
          padding: 8px 16px;
          border: 1px solid #e2e8f0;
          border-radius: 8px;
          font-size: 14px;
          background: #f8fafc;
        }

        .search-input:focus {
          outline: none;
          border-color: #0284c7;
          background: white;
        }

        .header-actions {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .header-action {
          position: relative;
          background: transparent;
          border: none;
          cursor: pointer;
          padding: 8px;
          border-radius: 6px;
        }

        .header-action:hover {
          background: #f1f5f9;
        }

        .action-icon {
          font-size: 20px;
        }

        .action-badge {
          position: absolute;
          top: 4px;
          right: 4px;
          background: #dc2626;
          color: white;
          font-size: 10px;
          font-weight: 600;
          padding: 2px 5px;
          border-radius: 10px;
          line-height: 1;
        }

        .header-user {
          position: relative;
        }

        .user-avatar-small {
          width: 32px;
          height: 32px;
          border-radius: 50%;
          background: #0284c7;
          color: white;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 600;
          font-size: 13px;
          cursor: pointer;
        }

        .portal-main {
          grid-area: main;
          padding: 24px;
          overflow: auto;
        }

        .portal-mobile-header {
          display: none;
        }

        .mobile-overlay {
          display: none;
        }

        @media (max-width: 1024px) {
          .portal-layout {
            grid-template-columns: 72px minmax(0, 1fr);
          }

          .portal-sidebar {
            width: 72px;
          }

          .logo-text,
          .nav-label,
          .nav-section-title,
          .nav-item-more,
          .user-details {
            display: none;
          }
        }

        @media (max-width: 768px) {
          .portal-layout {
            grid-template-columns: 1fr;
            grid-template-rows: 56px minmax(0, 1fr);
            grid-template-areas:
              'mobileheader'
              'main';
          }

          .portal-mobile-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 12px 16px;
            background: #0f172a;
            color: white;
            border-bottom: 1px solid #1e293b;
          }

          .mobile-menu-toggle {
            background: transparent;
            border: none;
            color: white;
            font-size: 24px;
            cursor: pointer;
            padding: 4px;
          }

          .portal-logo-mobile {
            font-size: 18px;
            font-weight: 600;
            margin: 0;
          }

          .portal-sidebar {
            position: fixed;
            left: -280px;
            top: 56px;
            bottom: 0;
            width: 280px;
            z-index: 1000;
            transition: left 0.3s ease;
          }

          .portal-sidebar.mobile-open {
            left: 0;
          }

          .portal-header {
            display: none;
          }

          .mobile-overlay {
            display: block;
            position: fixed;
            inset: 0;
            background: rgba(0, 0, 0, 0.5);
            z-index: 999;
          }

          .portal-main {
            padding: 16px;
          }
        }
      `}</style>
    </div>
  );
}
