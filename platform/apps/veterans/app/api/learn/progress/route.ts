import { NextResponse } from 'next/server';
import { z } from 'zod';
import { listCompletedLessons, markLessonComplete } from '@/infra/learn-progress';
import { SESSION_COOKIE, decodeSession } from '@/infra/session';
import { getTrack } from '@/lib/learn/curriculum';

export const dynamic = 'force-dynamic';

const BodySchema = z.object({
  track_id: z.enum(['java', 'html', 'sql', 'design']),
  lesson_slug: z.string().min(1).max(128),
});

function parseCookie(header: string | null): Record<string, string> {
  if (!header) return {};
  return Object.fromEntries(
    header.split(';').map((p) => {
      const [k, ...rest] = p.trim().split('=');
      return [k, decodeURIComponent(rest.join('=') ?? '')];
    })
  );
}

async function sessionPerson(req: Request) {
  return decodeSession(parseCookie(req.headers.get('cookie'))[SESSION_COOKIE]);
}

export async function GET(req: Request) {
  const session = await sessionPerson(req);
  if (!session) {
    return NextResponse.json({ ok: false, error: 'Sign in to sync progress' }, { status: 401 });
  }

  const track = new URL(req.url).searchParams.get('track') ?? '';
  if (!getTrack(track)) {
    return NextResponse.json({ ok: false, error: 'Unknown track' }, { status: 400 });
  }

  const completed = await listCompletedLessons(session.person_id, track);
  return NextResponse.json({
    ok: true,
    completed,
    storage: process.env.DATABASE_URL ? 'postgres' : 'memory',
  });
}

export async function POST(req: Request) {
  const session = await sessionPerson(req);
  if (!session) {
    return NextResponse.json({ ok: false, error: 'Sign in to save progress' }, { status: 401 });
  }

  let json: unknown;
  try {
    json = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON' }, { status: 400 });
  }

  const parsed = BodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: parsed.error.message }, { status: 400 });
  }

  const track = getTrack(parsed.data.track_id);
  if (!track) {
    return NextResponse.json({ ok: false, error: 'Unknown track' }, { status: 400 });
  }
  const lessonOk = track.sections.some((s) =>
    s.lessons.some((l) => l.slug === parsed.data.lesson_slug)
  );
  if (!lessonOk) {
    return NextResponse.json({ ok: false, error: 'Unknown lesson' }, { status: 400 });
  }

  const result = await markLessonComplete({
    personId: session.person_id,
    trackId: parsed.data.track_id,
    lessonSlug: parsed.data.lesson_slug,
  });

  return NextResponse.json({
    ok: true,
    storage: result.storage === 'neon' ? 'postgres' : 'memory',
  });
}
