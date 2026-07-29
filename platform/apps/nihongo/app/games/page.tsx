'use client';

import Link from 'next/link';
import { AppShell } from '@/components/AppShell';
import { useLocale } from '@/components/LocaleProvider';
import { KanaIcon, MatchIcon } from '@/components/Sprites';
import { ROUTES } from '@/lib/routes';

export default function GamesHubPage() {
  const { tr, locale } = useLocale();

  const games = [
    {
      href: ROUTES.gamesKana,
      icon: <KanaIcon />,
      title: locale === 'ja' ? 'かなクエスト' : 'Kana Quest',
      desc:
        locale === 'ja'
          ? 'ローマ字を見て正しいひらがなを選ぶ'
          : 'See romaji — tap the matching hiragana',
    },
    {
      href: ROUTES.gamesMatch,
      icon: <MatchIcon />,
      title: locale === 'ja' ? 'マッチング' : 'Word Match',
      desc:
        locale === 'ja'
          ? '日本語と英語をつなげる'
          : 'Pair Japanese with English meanings',
    },
  ];

  return (
    <AppShell>
      <div className="page">
        <h1>{tr('gamesTitle')}</h1>
        <p className="page-lead">{tr('gamesLead')}</p>
        <ul className="unit-list">
          {games.map((g) => (
            <li key={g.href}>
              <Link href={g.href}>
                {g.icon}
                <div>
                  <strong>{g.title}</strong>
                  <div className="muted">{g.desc}</div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </AppShell>
  );
}
