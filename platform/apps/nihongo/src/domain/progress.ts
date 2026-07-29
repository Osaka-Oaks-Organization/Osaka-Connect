/** Nihongo app data keyed by Profile Service person_id (not LINE sub). */

export type GameId = 'kana' | 'match';

export type LessonStatus = 'started' | 'done';

export type GameProgress = {
  bestScore: number;
  lastScore: number;
  plays: number;
  updatedAt: string;
};

export type LessonProgress = {
  lessonId: string;
  status: LessonStatus;
  updatedAt: string;
};

export type LearnerProgress = {
  person_id: string;
  games: Partial<Record<GameId, GameProgress>>;
  /** unit slug → lessons */
  curriculum: Record<string, LessonProgress[]>;
  updatedAt: string;
};

export function emptyProgress(personId: string): LearnerProgress {
  return {
    person_id: personId,
    games: {},
    curriculum: {},
    updatedAt: new Date().toISOString(),
  };
}
