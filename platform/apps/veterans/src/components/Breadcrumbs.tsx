'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { breadcrumbTrail } from '@/routes/registry';

export function Breadcrumbs() {
  const pathname = usePathname() ?? '/';
  if (pathname === '/') return null;
  const crumbs = breadcrumbTrail(pathname);

  return (
    <nav aria-label="Breadcrumb" className="breadcrumbs">
      <ol>
        {crumbs.map((c, i) => {
          const last = i === crumbs.length - 1;
          return (
            <li key={c.to}>
              {i > 0 ? <span aria-hidden="true"> / </span> : null}
              {last ? (
                <span aria-current="page">{c.label}</span>
              ) : (
                <Link href={c.to}>{c.label}</Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
