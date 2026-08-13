'use client';

import { ReactNode, useState } from 'react';
import { Sidebar } from './Sidebar';
import { Footer } from './Footer';
import { cn } from '@/lib/utils';

interface AppShellProps {
  children: ReactNode;
  sidebar?: {
    items: Array<{
      label: string;
      href: string;
      icon?: ReactNode;
      badge?: string;
      roles?: string[];
    }>;
    userRoles?: string[];
  };
  showFooter?: boolean;
  showSidebar?: boolean;
  containerClassName?: string;
}

export function AppShell({
  children,
  sidebar,
  showFooter = true,
  showSidebar = true,
  containerClassName,
}: AppShellProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <div className="flex flex-1">
        {/* Sidebar */}
        {showSidebar && sidebar && (
          <Sidebar
            items={sidebar.items}
            userRoles={sidebar.userRoles}
            collapsed={sidebarCollapsed}
            onCollapse={setSidebarCollapsed}
          />
        )}

        {/* Main content */}
        <div className="flex-1 flex flex-col">
          <main className={cn('flex-1', containerClassName)}>{children}</main>

          {/* Footer */}
          {showFooter && <Footer />}
        </div>
      </div>
    </div>
  );
}
