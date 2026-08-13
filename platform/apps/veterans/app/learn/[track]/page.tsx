import { notFound } from 'next/navigation';
import Link from 'next/link';
import { AppShell } from '@/components/AppShell';
import { LearnTrackChrome } from '@/components/learn/LearnTrackChrome';
import { getTrack, allLessons } from '@/lib/learn/curriculum';

type Props = { params: { track: string } };

export function generateStaticParams() {
  return [{ track: 'java' }, { track: 'html' }, { track: 'sql' }, { track: 'design' }];
}

export function generateMetadata({ params }: Props) {
  const track = getTrack(params.track);
  if (!track) return { title: 'Learn' };
  return {
    title: `${track.title} · Learning`,
    description: track.tagline,
  };
}

export default function LearnTrackPage({ params }: Props) {
  const track = getTrack(params.track);
  if (!track) notFound();
  const lessons = allLessons(track);
  const first = lessons[0];

  return (
    <AppShell title={track.title}>
      <LearnTrackChrome track={track}>
        <div className="panel" style={{ padding: '1.25rem' }}>
          <p className="muted" style={{ marginTop: 0 }}>
            {track.tagline}
          </p>
          <p>
            <span className="muted">Badge:</span> {track.badge} · {lessons.length} lessons
          </p>
          {first && (
            <p style={{ marginBottom: 0 }}>
              <Link className="btn btn-primary" href={`/learn/${track.id}/${first.slug}`}>
                Start: {first.title} →
              </Link>
            </p>
          )}
        </div>

        <div style={{ marginTop: '1.25rem', display: 'grid', gap: '1rem' }}>
          {track.sections.map((section) => (
            <section key={section.id} className="panel" style={{ padding: '1rem 1.25rem' }}>
              <h2 style={{ marginTop: 0, fontSize: '1.1rem' }}>{section.title}</h2>
              <ul style={{ margin: 0, paddingLeft: '1.1rem' }}>
                {section.lessons.map((lesson) => (
                  <li key={lesson.slug} style={{ marginBottom: '0.4rem' }}>
                    <Link href={`/learn/${track.id}/${lesson.slug}`}>{lesson.title}</Link>
                    <span className="muted"> — {lesson.summary}</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </LearnTrackChrome>
    </AppShell>
  );
}
