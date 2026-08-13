import Link from 'next/link';
import type { LearnTrack } from '@/lib/learn/curriculum';
import { allLessons } from '@/lib/learn/curriculum';

export function LearnTrackSidebar({
  track,
  activeSlug,
}: {
  track: LearnTrack;
  activeSlug?: string;
}) {
  return (
    <nav aria-label={`${track.title} lessons`} className="learn-toc">
      <p className="muted" style={{ marginTop: 0, fontSize: '0.8rem' }}>
        {allLessons(track).length} lessons
      </p>
      {track.sections.map((section) => (
        <div key={section.id} style={{ marginBottom: '1rem' }}>
          <h3
            style={{
              fontSize: '0.75rem',
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
              margin: '0 0 0.4rem',
              color: 'var(--muted-text)',
            }}
          >
            {section.title}
          </h3>
          <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
            {section.lessons.map((lesson) => {
              const href = `/learn/${track.id}/${lesson.slug}`;
              const active = activeSlug === lesson.slug;
              return (
                <li key={lesson.slug}>
                  <Link
                    href={href}
                    className={active ? 'learn-toc-link is-active' : 'learn-toc-link'}
                    style={{
                      display: 'block',
                      padding: '0.3rem 0.45rem',
                      borderRadius: 6,
                      fontSize: '0.875rem',
                      textDecoration: 'none',
                      color: active ? 'var(--ink)' : 'var(--muted-text)',
                      background: active ? 'var(--paper)' : 'transparent',
                      fontWeight: active ? 600 : 400,
                    }}
                  >
                    {lesson.title}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

export function LearnTrackChrome({
  track,
  activeSlug,
  children,
}: {
  track: LearnTrack;
  activeSlug?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className="learn-layout"
      style={{
        display: 'grid',
        gap: '1.5rem',
        gridTemplateColumns: 'minmax(0, 1fr)',
      }}
    >
      <style>{`
        @media (min-width: 900px) {
          .learn-layout {
            grid-template-columns: 240px minmax(0, 1fr) !important;
            align-items: start;
          }
          .learn-toc-wrap {
            position: sticky;
            top: 5.5rem;
            max-height: calc(100vh - 6.5rem);
            overflow: auto;
          }
        }
      `}</style>
      <aside className="panel learn-toc-wrap" style={{ padding: '1rem' }}>
        <p style={{ margin: '0 0 0.5rem', fontWeight: 600 }}>
          <Link href="/learn" style={{ textDecoration: 'none', color: 'inherit' }}>
            ← Learning
          </Link>
        </p>
        <p style={{ margin: '0 0 0.75rem', fontSize: '1.05rem', fontWeight: 700 }}>{track.title}</p>
        <LearnTrackSidebar track={track} activeSlug={activeSlug} />
      </aside>
      <div>{children}</div>
    </div>
  );
}
