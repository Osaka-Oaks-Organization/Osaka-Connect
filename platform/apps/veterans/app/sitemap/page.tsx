import Link from 'next/link';
import { AppShell } from '@/components/AppShell';
import { FLAT } from '@/routes/registry';

export default function SitemapPage() {
  const pages = FLAT.filter((r) => !r.path.includes(':') && !r.roles);

  return (
    <AppShell title="Sitemap">
      <p className="muted">
        Every public page in two clicks or less from home (enforced by{' '}
        <code>npm run check:depth</code>
        ).
      </p>
      <ul style={{ marginTop: '1rem', columns: 2, gap: '2rem' }}>
        {pages.map((r) => (
          <li key={r.id} style={{ marginBottom: '0.35rem', breakInside: 'avoid' }}>
            <Link href={r.path}>{r.label}</Link>
            <span className="muted" style={{ fontFamily: 'monospace', fontSize: '0.8rem' }}>
              {' '}
              {r.path}
            </span>
          </li>
        ))}
      </ul>
    </AppShell>
  );
}
