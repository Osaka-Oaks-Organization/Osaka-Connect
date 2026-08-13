import { getPrisma } from './db';

/** In-memory progress when DATABASE_URL is unset (dev / Docker without Neon). */
const mem = new Map<string, Set<string>>();

function memKey(personId: string, trackId: string) {
  return `${personId}::${trackId}`;
}

export async function listCompletedLessons(personId: string, trackId: string): Promise<string[]> {
  const db = getPrisma();
  if (!db) {
    return [...(mem.get(memKey(personId, trackId)) ?? [])];
  }
  const rows = await db.learnUserProgress.findMany({
    where: { personId, trackId },
    select: { lessonSlug: true },
  });
  return rows.map((r) => r.lessonSlug);
}

export async function markLessonComplete(input: {
  personId: string;
  trackId: string;
  lessonSlug: string;
}): Promise<{ storage: 'neon' | 'memory' }> {
  const db = getPrisma();
  if (!db) {
    const k = memKey(input.personId, input.trackId);
    const set = mem.get(k) ?? new Set<string>();
    set.add(input.lessonSlug);
    mem.set(k, set);
    return { storage: 'memory' };
  }
  await db.learnUserProgress.upsert({
    where: {
      personId_trackId_lessonSlug: {
        personId: input.personId,
        trackId: input.trackId,
        lessonSlug: input.lessonSlug,
      },
    },
    create: {
      personId: input.personId,
      trackId: input.trackId,
      lessonSlug: input.lessonSlug,
    },
    update: { completedAt: new Date() },
  });
  return { storage: 'neon' };
}
