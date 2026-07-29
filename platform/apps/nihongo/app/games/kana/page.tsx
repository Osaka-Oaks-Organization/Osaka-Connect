'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { AppShell } from '@/components/AppShell';
import { useLocale } from '@/components/LocaleProvider';
import { useLearner } from '@/components/LearnerProvider';
import { buildChoices } from '@/lib/learning';
import { learning } from '@/lib/learning';

const ROWS: { jp: string; romaji: string }[] = [
  { jp: 'あ', romaji: 'a' },
  { jp: 'い', romaji: 'i' },
  { jp: 'う', romaji: 'u' },
  { jp: 'え', romaji: 'e' },
  { jp: 'お', romaji: 'o' },
  { jp: 'か', romaji: 'ka' },
  { jp: 'き', romaji: 'ki' },
  { jp: 'く', romaji: 'ku' },
  { jp: 'け', romaji: 'ke' },
  { jp: 'こ', romaji: 'ko' },
  { jp: 'さ', romaji: 'sa' },
  { jp: 'し', romaji: 'shi' },
  { jp: 'す', romaji: 'su' },
  { jp: 'せ', romaji: 'se' },
  { jp: 'そ', romaji: 'so' },
];

export default function KanaGamePage() {
  const { locale, tr } = useLocale();
  const { signedIn, progress, saveGameScore } = useLearner();
  const [score, setScore] = useState(0);
  const [round, setRound] = useState(0);
  const [flash, setFlash] = useState<'correct' | 'wrong' | null>(null);

  const best = progress?.games.kana?.bestScore ?? 0;

  const target = ROWS[round % ROWS.length]!;
  const choices = useMemo(
    () => buildChoices(target, ROWS, 4, (r) => r.jp),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [round],
  );

  useEffect(() => {
    if (round > 0 && round % ROWS.length === 0) {
      void saveGameScore('kana', score);
    }
  }, [round, score, saveGameScore]);

  function pick(jp: string) {
    const ok = jp === target.jp;
    setFlash(ok ? 'correct' : 'wrong');
    if (ok) setScore((s) => s + 1);
    window.setTimeout(() => {
      setFlash(null);
      setRound((r) => r + 1);
    }, 450);
  }

  return (
    <AppShell>
      <div className="page">
        <p className="muted">
          <Link href="/games">{tr('navGames')}</Link> /{' '}
          {locale === 'ja' ? 'かなクエスト' : 'Kana Quest'}
        </p>
        <h1>{locale === 'ja' ? 'かなクエスト' : 'Kana Quest'}</h1>
        <p className="score">
          {locale === 'ja' ? 'スコア' : 'Score'}: {score}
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
        <p className="page-lead">
          {locale === 'ja' ? 'このローマ字は？' : 'Which hiragana is'}{' '}
          <strong style={{ fontSize: '1.4rem' }}>
            {learning.toRomaji(target.jp) || target.romaji}
          </strong>
          {locale === 'ja' ? '' : '?'}
        </p>
        <div className="game-board" role="group" aria-label="Kana choices">
          {choices.map((c) => (
            <button
              key={c.jp}
              type="button"
              className={`kana-btn ${flash && c.jp === target.jp && flash === 'correct' ? 'correct' : ''} ${flash === 'wrong' && c.jp === target.jp ? 'correct' : ''}`}
              onClick={() => pick(c.jp)}
            >
              {c.jp}
            </button>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
