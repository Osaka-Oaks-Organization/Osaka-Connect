'use client';

import Link from 'next/link';
import { AppShell } from '@/components/AppShell';
import { useLocale } from '@/components/LocaleProvider';

export default function LearnPage() {
  const { tr, locale } = useLocale();

  const paths = [
    {
      href: '/curriculum/kana-quest',
      en: 'Hiragana foundation',
      ja: 'ひらがな基礎',
    },
    {
      href: '/curriculum/greetings',
      en: 'Greetings path',
      ja: 'あいさつパス',
    },
    {
      href: '/curriculum/daily-life',
      en: 'Daily verbs',
      ja: '日常動詞',
    },
    {
      href: '/games/kana',
      en: 'Kana drill game',
      ja: 'かなドリル',
    },
    {
      href: '/dictionary',
      en: 'Look up a word',
      ja: '辞書で調べる',
    },
    {
      href: '/sensei',
      en: 'Practice with Sensei',
      ja: '先生と練習',
    },
  ];

  return (
    <AppShell>
      <div className="page">
        <h1>{tr('learnTitle')}</h1>
        <p className="page-lead">{tr('learnLead')}</p>
        <ul className="unit-list">
          {paths.map((p) => (
            <li key={p.href}>
              <Link href={p.href}>{locale === 'ja' ? p.ja : p.en}</Link>
            </li>
          ))}
        </ul>
      </div>
    </AppShell>
  );
}
