'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLocale } from '@/components/LocaleProvider';

const LINKS = [
  { href: '/learn', key: 'navLearn' as const },
  { href: '/dictionary', key: 'navDictionary' as const },
  { href: '/sensei', key: 'navSensei' as const },
  { href: '/games', key: 'navGames' as const },
  { href: '/curriculum', key: 'navCurriculum' as const },
];

export function SiteNav() {
  const path = usePathname() ?? '';
  const { tr, locale, toggle } = useLocale();

  return (
    <header className="nav">
      <Link href="/" className="brand" aria-label={tr('brand')}>
        Nihongo Connect <span>Quest</span>
      </Link>
      <nav className="nav-links" aria-label="Primary">
        {LINKS.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className={path === l.href || path.startsWith(`${l.href}/`) ? 'active' : undefined}
          >
            {tr(l.key)}
          </Link>
        ))}
      </nav>
      <div className="nav-actions">
        <button
          type="button"
          className="lang-toggle"
          onClick={toggle}
          aria-label="Toggle English / Japanese"
        >
          {locale === 'en' ? '日本語' : 'EN'}
        </button>
        <Link className="btn btn-ghost" href="/sensei">
          {tr('ctaSensei')}
        </Link>
      </div>
    </header>
  );
}
