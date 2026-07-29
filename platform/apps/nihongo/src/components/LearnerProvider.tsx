'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { GameId, LearnerProgress, LessonStatus } from '@/domain/progress';

type MeProfile = {
  person_id: string;
  display_name?: string | null;
  locale?: string;
  avatar_uri?: string | null;
};

type MeResponse = {
  ok: boolean;
  signedIn: boolean;
  person_id: string | null;
  profile: MeProfile | null;
  progress: LearnerProgress | null;
  demo?: boolean;
  error?: string;
};

type LearnerContextValue = {
  loading: boolean;
  signedIn: boolean;
  personId: string | null;
  profile: MeProfile | null;
  progress: LearnerProgress | null;
  refresh: () => Promise<void>;
  signInDemo: () => Promise<boolean>;
  signOut: () => Promise<void>;
  saveGameScore: (gameId: GameId, score: number) => Promise<void>;
  saveLesson: (
    unitSlug: string,
    lessonId: string,
    status: LessonStatus,
  ) => Promise<void>;
};

const LearnerContext = createContext<LearnerContextValue | null>(null);

export function LearnerProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [signedIn, setSignedIn] = useState(false);
  const [personId, setPersonId] = useState<string | null>(null);
  const [profile, setProfile] = useState<MeProfile | null>(null);
  const [progress, setProgress] = useState<LearnerProgress | null>(null);

  const applyMe = useCallback((data: MeResponse) => {
    setSignedIn(Boolean(data.signedIn));
    setPersonId(data.person_id);
    setProfile(data.profile);
    setProgress(data.progress);
  }, []);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch('/api/me', { credentials: 'same-origin' });
      const data = (await res.json()) as MeResponse;
      applyMe(data);
    } catch {
      setSignedIn(false);
      setPersonId(null);
      setProfile(null);
      setProgress(null);
    } finally {
      setLoading(false);
    }
  }, [applyMe]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const signInDemo = useCallback(async () => {
    const res = await fetch('/api/me/demo', {
      method: 'POST',
      credentials: 'same-origin',
    });
    if (!res.ok) return false;
    await refresh();
    return true;
  }, [refresh]);

  const signOut = useCallback(async () => {
    await fetch('/api/me', { method: 'DELETE', credentials: 'same-origin' });
    await refresh();
  }, [refresh]);

  const saveGameScore = useCallback(
    async (gameId: GameId, score: number) => {
      if (!signedIn) return;
      const res = await fetch('/api/progress', {
        method: 'PATCH',
        credentials: 'same-origin',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ type: 'game', gameId, score }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        progress?: LearnerProgress;
      };
      if (data.ok && data.progress) setProgress(data.progress);
    },
    [signedIn],
  );

  const saveLesson = useCallback(
    async (unitSlug: string, lessonId: string, status: LessonStatus) => {
      if (!signedIn) return;
      const res = await fetch('/api/progress', {
        method: 'PATCH',
        credentials: 'same-origin',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ type: 'lesson', unitSlug, lessonId, status }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        progress?: LearnerProgress;
      };
      if (data.ok && data.progress) setProgress(data.progress);
    },
    [signedIn],
  );

  const value = useMemo(
    () => ({
      loading,
      signedIn,
      personId,
      profile,
      progress,
      refresh,
      signInDemo,
      signOut,
      saveGameScore,
      saveLesson,
    }),
    [
      loading,
      signedIn,
      personId,
      profile,
      progress,
      refresh,
      signInDemo,
      signOut,
      saveGameScore,
      saveLesson,
    ],
  );

  return (
    <LearnerContext.Provider value={value}>{children}</LearnerContext.Provider>
  );
}

export function useLearner() {
  const ctx = useContext(LearnerContext);
  if (!ctx) throw new Error('useLearner requires LearnerProvider');
  return ctx;
}
