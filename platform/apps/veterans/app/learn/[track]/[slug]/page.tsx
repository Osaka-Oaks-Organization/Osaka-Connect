import { notFound } from 'next/navigation';
import Link from 'next/link';
import { AppShell } from '@/components/AppShell';
import { LearnTrackChrome } from '@/components/learn/LearnTrackChrome';
import { HtmlTryIt } from '@/components/learn/HtmlTryIt';
import { SqlTryIt } from '@/components/learn/SqlTryIt';
import { ColorStudio } from '@/components/learn/ColorStudio';
import { MarkLessonComplete } from '@/components/learn/MarkLessonComplete';
import { LEARN_TRACKS, adjacentLessons, getLesson } from '@/lib/learn/curriculum';

type Props = { params: { track: string; slug: string } };

export function generateStaticParams() {
  return LEARN_TRACKS.flatMap((t) =>
    t.sections.flatMap((s) => s.lessons.map((l) => ({ track: t.id, slug: l.slug })))
  );
}

export function generateMetadata({ params }: Props) {
  const hit = getLesson(params.track, params.slug);
  if (!hit) return { title: 'Lesson' };
  return {
    title: `${hit.lesson.title} · ${hit.track.title}`,
    description: hit.lesson.summary,
  };
}

export default function LearnLessonPage({ params }: Props) {
  const hit = getLesson(params.track, params.slug);
  if (!hit) notFound();
  const { track, section, lesson } = hit;
  const { prev, next } = adjacentLessons(track, lesson.slug);
  const sqlStarter = sqlExample(lesson.slug);

  return (
    <AppShell title={lesson.title}>
      <LearnTrackChrome track={track} activeSlug={lesson.slug}>
        <article className="panel" style={{ padding: '1.25rem' }}>
          <p className="muted" style={{ marginTop: 0, fontSize: '0.85rem' }}>
            <Link href={`/learn/${track.id}`}>{track.title}</Link>
            {' / '}
            {section.title}
          </p>
          <h2 style={{ marginTop: 0 }}>{lesson.title}</h2>
          <p>{lesson.summary}</p>

          {track.id === 'html' && lesson.starter ? <HtmlTryIt initial={lesson.starter} /> : null}

          {track.id === 'sql' ? <SqlTryIt initial={sqlStarter} /> : null}

          {track.id === 'java' && (
            <pre
              style={{
                marginTop: '1rem',
                padding: '0.85rem',
                overflow: 'auto',
                fontSize: '0.8rem',
                background: 'var(--paper)',
                borderRadius: 8,
                border: '1px solid var(--fog)',
              }}
            >
              {javaExample(lesson.slug)}
            </pre>
          )}

          {track.id === 'design' ? <ColorStudio /> : null}

          <MarkLessonComplete trackId={track.id} lessonSlug={lesson.slug} />

          <nav
            aria-label="Lesson pagination"
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              gap: '1rem',
              marginTop: '1.5rem',
              paddingTop: '1rem',
              borderTop: '1px solid var(--fog)',
            }}
          >
            {prev ? <Link href={`/learn/${track.id}/${prev.slug}`}>← {prev.title}</Link> : <span />}
            {next ? (
              <Link href={`/learn/${track.id}/${next.slug}`}>{next.title} →</Link>
            ) : (
              <Link href={`/learn/${track.id}`}>Back to track</Link>
            )}
          </nav>
        </article>
      </LearnTrackChrome>
    </AppShell>
  );
}

function sqlExample(slug: string): string {
  const map: Record<string, string> = {
    select: 'SELECT id, name, kind FROM organizations ORDER BY name;',
    where: 'SELECT * FROM app_membership;',
    joins:
      'SELECT m.person_id, m.roles, o.name AS org_name\nFROM app_membership m\nLEFT JOIN organizations o ON o.id = m.org_id;',
    rls: 'SELECT * FROM app_membership;',
    neon: 'SELECT id, name FROM organizations;',
    insert: 'SELECT * FROM organizations;',
  };
  return map[slug] ?? 'SELECT * FROM organizations;';
}

function javaExample(slug: string): string {
  if (slug === 'intro' || slug === 'get-started' || slug === 'syntax') {
    return `public class Hello {
  public static void main(String[] args) {
    System.out.println("VeteransConnect learn track");
  }
}`;
  }
  if (slug === 'arraylist') {
    return `import java.util.ArrayList;
import java.util.List;

List<String> roles = new ArrayList<>();
roles.add("user");
roles.add("staff");`;
  }
  return `// Lesson: ${slug}\n// Local JDK practice — remote Java execute API is optional later.`;
}
