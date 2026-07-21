'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { AppShell } from '@/components/AppShell';
import { useLocale } from '@/components/LocaleProvider';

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

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

export default function KanaGamePage() {
  const { locale, tr } = useLocale();
  const [score, setScore] = useState(0);
  const [round, setRound] = useState(0);
  const [flash, setFlash] = useState<'correct' | 'wrong' | null>(null);

  const target = ROWS[round % ROWS.length]!;
  const choices = useMemo(() => {
    const others = shuffle(ROWS.filter((r) => r.jp !== target.jp)).slice(0, 3);
    return shuffle([target, ...others]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round]);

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
        </p>
        <p className="page-lead">
          {locale === 'ja' ? 'このローマ字は？' : 'Which hiragana is'}{' '}
          <strong style={{ fontSize: '1.4rem' }}>{target.romaji}</strong>
          {locale === 'ja' ? '' : '?'}
        </p>
        <div className="game-board" role="group" aria-label="Kana choices">
          {choices.map((c) => (
            <button
              key={c.jp}
              type="button"
              className={`kana-btn ${flash && c.jp === target.jp && flash === 'correct' ? 'correct' : ''} ${flash === 'wrong' && c.jp !== target.jp ? '' : ''} ${flash === 'wrong' && c.jp === target.jp ? 'correct' : ''}`}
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
