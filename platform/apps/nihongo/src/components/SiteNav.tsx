'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronDown } from 'lucide-react';
import { useLocale } from '@/components/LocaleProvider';
import { LocaleToggle } from '@/components/LocaleToggle';
import { ProfileBadge } from '@/components/ProfileBadge';
import { ThemeToggle } from '@/components/ThemeToggle';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { NAV_DROPDOWNS, NAV_TOP, ROUTES } from '@/lib/routes';
import { cn } from '@/lib/utils';

export function SiteNav() {
  const path = usePathname() ?? '';
  const { tr } = useLocale();

  const isActive = (href: string) =>
    path === href || path.startsWith(`${href}/`);

  return (
    <header className="nav sticky top-0 z-40">
      <Link href={ROUTES.home} className="brand" aria-label={tr('brand')}>
        Nihongo Connect <span>Quest</span>
      </Link>

      <nav className="nav-links" aria-label="Primary">
        {NAV_TOP.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className={cn(isActive(l.href) && 'active')}
          >
            {tr(l.labelKey)}
          </Link>
        ))}

        {NAV_DROPDOWNS.map((group) => {
          const open =
            group.items.some((item) => isActive(item.href)) || false;
          return (
            <DropdownMenu key={group.id}>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className={cn('nav-drop-trigger', open && 'active')}
                >
                  {tr(group.labelKey)}
                  <ChevronDown className="h-3.5 w-3.5 opacity-70" aria-hidden />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                <DropdownMenuLabel>{tr(group.labelKey)}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {group.items.map((item) => (
                  <DropdownMenuItem key={item.href} asChild>
                    <Link href={item.href} className={cn(isActive(item.href) && 'active')}>
                      <span className="nav-drop-emoji" aria-hidden>
                        {item.icon}
                      </span>
                      {tr(item.labelKey)}
                    </Link>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          );
        })}
      </nav>

      <div className="nav-actions flex flex-wrap items-center gap-2">
        <ThemeToggle />
        <LocaleToggle />
        <ProfileBadge />
        <Button asChild variant="ghost" size="sm" className="hidden lg:inline-flex">
          <Link href={ROUTES.sensei}>{tr('ctaSensei')}</Link>
        </Button>
      </div>
    </header>
  );
}
