import { NextResponse } from 'next/server';
import type { GameId, LessonStatus } from '@/domain/progress';
import {
  getProgress,
  recordGameScore,
  upsertLessonProgress,
} from '@/infra/progress-store';
import { getPersonIdFromCookies } from '@/lib/session';

export const dynamic = 'force-dynamic';

/**
 * GET /api/progress — learner progress for signed-in person_id.
 */
export async function GET() {
  const personId = getPersonIdFromCookies();
  if (!personId) {
    return NextResponse.json(
      { ok: false, error: 'Sign in required', signedIn: false },
      { status: 401 },
    );
  }
  const progress = await getProgress(personId);
  return NextResponse.json({ ok: true, signedIn: true, progress });
}

type ProgressBody =
  | {
      type: 'game';
      gameId: GameId;
      score: number;
    }
  | {
      type: 'lesson';
      unitSlug: string;
      lessonId: string;
      status: LessonStatus;
    };

/**
 * PATCH /api/progress — persist game score or curriculum lesson status.
 * Always keyed by cookie person_id (Profile Service identity).
 */
export async function PATCH(req: Request) {
  const personId = getPersonIdFromCookies();
  if (!personId) {
    return NextResponse.json(
      { ok: false, error: 'Sign in required', signedIn: false },
      { status: 401 },
    );
  }

  const body = (await req.json().catch(() => null)) as ProgressBody | null;
  if (!body?.type) {
    return NextResponse.json(
      { ok: false, error: 'Invalid body' },
      { status: 400 },
    );
  }

  try {
    if (body.type === 'game') {
      if (
        (body.gameId !== 'kana' && body.gameId !== 'match') ||
        typeof body.score !== 'number' ||
        !Number.isFinite(body.score)
      ) {
        return NextResponse.json(
          { ok: false, error: 'gameId and score required' },
          { status: 400 },
        );
      }
      const progress = await recordGameScore(
        personId,
        body.gameId,
        Math.max(0, Math.floor(body.score)),
      );
      return NextResponse.json({ ok: true, progress });
    }

    if (body.type === 'lesson') {
      if (
        !body.unitSlug ||
        !body.lessonId ||
        (body.status !== 'started' && body.status !== 'done')
      ) {
        return NextResponse.json(
          { ok: false, error: 'unitSlug, lessonId, status required' },
          { status: 400 },
        );
      }
      const progress = await upsertLessonProgress(
        personId,
        body.unitSlug,
        body.lessonId,
        body.status,
      );
      return NextResponse.json({ ok: true, progress });
    }

    return NextResponse.json({ ok: false, error: 'Unknown type' }, { status: 400 });
  } catch (e) {
    return NextResponse.json(
      {
        ok: false,
        error: e instanceof Error ? e.message : 'progress save failed',
      },
      { status: 500 },
    );
  }
}
