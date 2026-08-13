'use client';

import { useEffect, useState } from 'react';

/** Mark lesson complete — uses person_id from session when authenticated. */
export function MarkLessonComplete({
  trackId,
  lessonSlug,
}: {
  trackId: string;
  lessonSlug: string;
}) {
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/learn/progress?track=${encodeURIComponent(trackId)}`)
      .then(async (r) => {
        if (r.status === 401) {
          setMsg('Sign in to sync progress across devices.');
          return null;
        }
        return r.json();
      })
      .then((j: { ok?: boolean; completed?: string[] } | null) => {
        if (j?.completed?.includes(lessonSlug)) setDone(true);
      })
      .catch(() => undefined);
  }, [trackId, lessonSlug]);

  async function mark() {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch('/api/learn/progress', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ track_id: trackId, lesson_slug: lessonSlug }),
      });
      const j = (await res.json()) as { ok?: boolean; error?: string; storage?: string };
      if (res.status === 401) {
        setMsg('Sign in (Login.gov / Okta / Dev login) to save progress.');
        return;
      }
      if (!res.ok) throw new Error(j.error ?? `HTTP ${res.status}`);
      setDone(true);
      setMsg(j.storage === 'memory' ? 'Saved locally (no DATABASE_URL).' : 'Saved to Neon.');
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Could not save');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ marginTop: '1rem' }}>
      <button type="button" className="btn btn-ghost btn-sm" disabled={busy || done} onClick={mark}>
        {done ? 'Completed' : busy ? 'Saving…' : 'Mark complete'}
      </button>
      {msg ? (
        <span className="muted" style={{ marginLeft: '0.75rem', fontSize: '0.85rem' }}>
          {msg}
        </span>
      ) : null}
    </div>
  );
}
