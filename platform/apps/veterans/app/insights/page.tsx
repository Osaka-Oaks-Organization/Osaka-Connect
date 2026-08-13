import Link from 'next/link';
import { AppShell } from '@/components/AppShell';
import { path } from '@/routes/registry';

const ARTICLES = [
  {
    slug: 'secure-cicd-government',
    title: 'Designing secure CI/CD pipelines for government delivery',
    blurb: 'Scan gates, SBOMs, attestation, and evidence packages COs actually ask for.',
  },
  {
    slug: 'cac-piv-federation',
    title: 'Implementing CAC/PIV-ready federation patterns',
    blurb: 'Okta / SSO, least privilege, and avoiding brittle custom auth.',
  },
  {
    slug: 'zero-trust-app-access',
    title: 'Applying zero-trust principles to application access',
    blurb: 'Identity-first access for mission apps without theater architecture diagrams.',
  },
] as const;

export default function InsightsPage() {
  return (
    <AppShell title="Insights">
      <p className="prose-block muted">
        Practical engineering notes — not “five reasons cloud is the future.” Articles demonstrate
        delivery competence for federal IT audiences.
      </p>
      <div className="grid" style={{ marginTop: '1.25rem' }}>
        {ARTICLES.map((a) => (
          <article key={a.slug} className="card">
            <h3>{a.title}</h3>
            <p>{a.blurb}</p>
            <p className="muted" style={{ marginTop: '0.5rem', fontSize: '0.85rem' }}>
              Full post coming — outline reserved for SEO.
            </p>
          </article>
        ))}
      </div>
      <p style={{ marginTop: '1.5rem' }} className="cta-row">
        <Link className="btn btn-primary" href={path('learn')}>
          Learning tracks
        </Link>
        <Link className="btn btn-ghost" href={path('contact')}>
          Suggest a topic
        </Link>
      </p>
    </AppShell>
  );
}
