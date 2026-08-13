import Link from 'next/link';
import { AppShell } from '@/components/AppShell';
import { LEARN_TRACKS, allLessons } from '@/lib/learn/curriculum';
import { path } from '@/routes/registry';

export const metadata = {
  title: 'Learning & Reference',
  description:
    'Java, HTML5, SQL/Postgres, and design-token tracks with try-it sandboxes — curated for Osaka Oaks / VeteransConnect.',
};

export default function LearnPage() {
  return (
    <AppShell title="Learning & Reference">
      <div className="prose-block">
        <p className="muted">
          Four tracks under <code>/learn</code>. Lessons are original outlines; deep dives link to
          official docs. HTML includes a live try-it panel. Progress saves to Neon when you are
          signed in. See <Link href={path('insights')}>Insights</Link> for delivery write-ups.
        </p>
      </div>

      <div className="grid" style={{ marginTop: '1.25rem' }}>
        {LEARN_TRACKS.map((track) => {
          const n = allLessons(track).length;
          return (
            <article key={track.id} className="card">
              <p className="muted" style={{ fontSize: '0.8rem', marginBottom: '0.35rem' }}>
                {track.badge} · {n} lessons
              </p>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.25rem', margin: 0 }}>
                {track.title}
              </h2>
              <p style={{ marginTop: '0.5rem' }}>{track.tagline}</p>
              <p style={{ marginTop: '1rem' }}>
                <Link className="btn btn-primary btn-sm" href={`/learn/${track.id}`}>
                  Open {track.title} track
                </Link>
              </p>
            </article>
          );
        })}
      </div>

      <section className="panel" style={{ marginTop: '1.5rem' }}>
        <h2 style={{ fontFamily: 'var(--font-display)', marginTop: 0 }}>Sandbox roadmap</h2>
        <ul style={{ margin: 0, paddingLeft: '1.2rem' }}>
          <li>
            <strong>HTML</strong> — client iframe try-it (shipped)
          </li>
          <li>
            <strong>Design</strong> — WCAG contrast + token preview (shipped on design lessons)
          </li>
          <li>
            <strong>SQL</strong> — example queries now; WASM SQLite / Neon proxy later
          </li>
          <li>
            <strong>Java</strong> — examples now; no CheerpJ/container runner yet (keeps the image
            lean)
          </li>
        </ul>
      </section>
    </AppShell>
  );
}
