'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { AppShell } from '@/components/AppShell';
import { useLocale } from '@/components/LocaleProvider';
import { useLearner } from '@/components/LearnerProvider';
import { shuffleCopy } from '@/lib/learning';
import { WORD_BANK } from '@/lib/words';

type Side = { id: string; text: string; pairId: string; kind: 'jp' | 'en' };

export default function MatchGamePage() {
  const { locale, tr } = useLocale();
  const { signedIn, progress, saveGameScore } = useLearner();
  const pairs = useMemo(() => WORD_BANK.slice(0, 6), []);
  const [selected, setSelected] = useState<string | null>(null);
  const [matched, setMatched] = useState<Set<string>>(new Set());
  const [score, setScore] = useState(0);
  const [saved, setSaved] = useState(false);

  const best = progress?.games.match?.bestScore ?? 0;

  const tiles = useMemo(() => {
    const left: Side[] = pairs.map((p) => ({
      id: `jp-${p.id}`,
      text: p.jp,
      pairId: p.id,
      kind: 'jp',
    }));
    const right: Side[] = pairs.map((p) => ({
      id: `en-${p.id}`,
      text: p.en,
      pairId: p.id,
      kind: 'en',
    }));
    return shuffleCopy([...left, ...right]);
  }, [pairs]);

  const done = matched.size === pairs.length;

  useEffect(() => {
    if (done && !saved) {
      setSaved(true);
      void saveGameScore('match', score);
    }
  }, [done, saved, score, saveGameScore]);

  function onPick(tile: Side) {
    if (matched.has(tile.pairId)) return;
    if (!selected) {
      setSelected(tile.id);
      return;
    }
    if (selected === tile.id) {
      setSelected(null);
      return;
    }
    const first = tiles.find((t) => t.id === selected);
    if (!first) return;
    if (first.pairId === tile.pairId && first.kind !== tile.kind) {
      setMatched((m) => new Set(m).add(tile.pairId));
      setScore((s) => s + 1);
      setSelected(null);
    } else {
      setSelected(null);
    }
  }

  return (
    <AppShell>
      <div className="page">
        <p className="muted">
          <Link href="/games">{tr('navGames')}</Link> /{' '}
          {locale === 'ja' ? 'マッチング' : 'Word Match'}
        </p>
        <h1>{locale === 'ja' ? 'マッチング' : 'Word Match'}</h1>
        <p className="score">
          {locale === 'ja' ? 'ペア' : 'Pairs'}: {score}/{pairs.length}
          {signedIn ? (
            <span className="muted">
              {' '}
              · {locale === 'ja' ? 'ベスト' : 'Best'}: {Math.max(best, score)}
            </span>
          ) : (
            <span className="muted">
              {' '}
              · {locale === 'ja' ? 'ログインで保存' : 'Sign in to save'}
            </span>
          )}
        </p>
        {done ? (
          <p>
            {locale === 'ja' ? 'クリア！' : 'Cleared!'}{' '}
            <Link href="/games">{tr('navGames')}</Link>
          </p>
        ) : null}
        <div className="match-grid">
          {tiles.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`${selected === t.id ? 'selected' : ''} ${matched.has(t.pairId) ? 'matched' : ''}`}
              onClick={() => onPick(t)}
            >
              {t.text}
            </button>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
