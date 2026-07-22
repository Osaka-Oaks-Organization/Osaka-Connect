'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLocale } from '@/components/LocaleProvider';
import { Button } from '@/components/ui/button';
import { NAV_PRIMARY, ROUTES } from '@/lib/routes';

export function SiteNav() {
  const path = usePathname() ?? '';
  const { tr, locale, toggle } = useLocale();

  return (
    <header className="nav sticky top-0 z-40">
      <Link href={ROUTES.home} className="brand" aria-label={tr('brand')}>
        Nihongo Connect <span>Quest</span>
      </Link>
      <nav className="nav-links" aria-label="Primary">
        {NAV_PRIMARY.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className={
              path === l.href || path.startsWith(`${l.href}/`)
                ? 'active'
                : undefined
            }
          >
            {tr(l.labelKey)}
          </Link>
        ))}
      </nav>
      <div className="nav-actions flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={toggle}
          aria-label="Toggle English / Japanese"
        >
          {locale === 'en' ? '日本語' : 'EN'}
        </Button>
        <Button asChild variant="ghost" size="sm">
          <Link href={ROUTES.sensei}>{tr('ctaSensei')}</Link>
        </Button>
      </div>
    </header>
  );
}
