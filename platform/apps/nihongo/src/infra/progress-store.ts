import { promises as fs } from 'fs';
import path from 'path';
import {
  emptyProgress,
  type GameId,
  type GameProgress,
  type LearnerProgress,
  type LessonProgress,
  type LessonStatus,
} from '@/domain/progress';

type StoreFile = {
  version: 1;
  learners: Record<string, LearnerProgress>;
};

const DATA_DIR = path.join(process.cwd(), '.data');
const STORE_PATH = path.join(DATA_DIR, 'progress.json');

async function readStore(): Promise<StoreFile> {
  try {
    const raw = await fs.readFile(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as StoreFile;
    if (!parsed?.learners) return { version: 1, learners: {} };
    return parsed;
  } catch {
    return { version: 1, learners: {} };
  }
}

async function writeStore(store: StoreFile): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(STORE_PATH, JSON.stringify(store, null, 2), 'utf8');
}

export async function getProgress(
  personId: string,
): Promise<LearnerProgress> {
  const store = await readStore();
  return store.learners[personId] ?? emptyProgress(personId);
}

export async function recordGameScore(
  personId: string,
  gameId: GameId,
  score: number,
): Promise<LearnerProgress> {
  const store = await readStore();
  const current = store.learners[personId] ?? emptyProgress(personId);
  const prev: GameProgress = current.games[gameId] ?? {
    bestScore: 0,
    lastScore: 0,
    plays: 0,
    updatedAt: new Date(0).toISOString(),
  };
  const next: GameProgress = {
    bestScore: Math.max(prev.bestScore, score),
    lastScore: score,
    plays: prev.plays + 1,
    updatedAt: new Date().toISOString(),
  };
  const updated: LearnerProgress = {
    ...current,
    games: { ...current.games, [gameId]: next },
    updatedAt: new Date().toISOString(),
  };
  store.learners[personId] = updated;
  await writeStore(store);
  return updated;
}

export async function upsertLessonProgress(
  personId: string,
  unitSlug: string,
  lessonId: string,
  status: LessonStatus,
): Promise<LearnerProgress> {
  const store = await readStore();
  const current = store.learners[personId] ?? emptyProgress(personId);
  const list = [...(current.curriculum[unitSlug] ?? [])];
  const idx = list.findIndex((l) => l.lessonId === lessonId);
  const row: LessonProgress = {
    lessonId,
    status,
    updatedAt: new Date().toISOString(),
  };
  if (idx >= 0) {
    const existing = list[idx]!;
    // never downgrade done → started
    if (existing.status === 'done' && status === 'started') {
      list[idx] = existing;
    } else {
      list[idx] = row;
    }
  } else {
    list.push(row);
  }
  const updated: LearnerProgress = {
    ...current,
    curriculum: { ...current.curriculum, [unitSlug]: list },
    updatedAt: new Date().toISOString(),
  };
  store.learners[personId] = updated;
  await writeStore(store);
  return updated;
}
