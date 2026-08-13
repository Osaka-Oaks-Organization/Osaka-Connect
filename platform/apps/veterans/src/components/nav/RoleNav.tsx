'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import * as Icons from 'lucide-react';
import { navFor, type NavGroup } from '@/routes/registry';
import { useRoles } from '@/components/auth/session-context';

function Icon({ name }: { name?: string }) {
  if (!name) return null;
  const Cmp = (Icons as unknown as Record<string, React.ComponentType<{ className?: string }>>)[
    name
  ];
  return Cmp ? <Cmp className="h-4 w-4 shrink-0" /> : null;
}

/**
 * Renders only the links the current user is entitled to. Add a route to
 * routes/registry.ts and it appears here for the right roles automatically.
 */
export function RoleNav({ group, className }: { group: NavGroup | string; className?: string }) {
  const pathname = usePathname();
  const roles = useRoles();
  const items = navFor(roles, group);

  if (items.length === 0) return null;

  return (
    <nav className={className} aria-label={group === 'internal' ? 'Internal' : 'Main'}>
      <ul className="flex flex-col gap-1">
        {items.map((item) => {
          const active = pathname === item.path || pathname.startsWith(`${item.path}/`);
          return (
            <li key={item.id}>
              <Link
                href={item.path}
                aria-current={active ? 'page' : undefined}
                className={[
                  'flex items-center gap-2 rounded-md px-3 py-2 text-sm transition-colors',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  active
                    ? 'bg-accent font-medium text-accent-foreground'
                    : 'text-muted-foreground hover:bg-accent/50 hover:text-foreground',
                ].join(' ')}
              >
                <Icon name={item.icon} />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
