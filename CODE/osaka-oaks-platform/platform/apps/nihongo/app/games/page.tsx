'use client';

import Link from 'next/link';
import { AppShell } from '@/components/AppShell';
import { useLocale } from '@/components/LocaleProvider';

export default function GamesHubPage() {
  const { tr, locale } = useLocale();

  return (
    <AppShell>
      <div className="page">
        <h1>{tr('gamesTitle')}</h1>
        <p className="page-lead">{tr('gamesLead')}</p>
        <ul className="unit-list">
          <li>
            <Link href="/games/kana">
              <strong>
                {locale === 'ja' ? 'かなクエスト' : 'Kana Quest'}
              </strong>
              <div className="muted">
                {locale === 'ja'
                  ? 'ローマ字を見て正しいひらがなを選ぶ'
                  : 'See romaji — tap the matching hiragana'}
              </div>
            </Link>
          </li>
          <li>
            <Link href="/games/match">
              <strong>
                {locale === 'ja' ? 'マッチング' : 'Word Match'}
              </strong>
              <div className="muted">
                {locale === 'ja'
                  ? '日本語と英語をつなげる'
                  : 'Pair Japanese with English meanings'}
              </div>
            </Link>
          </li>
        </ul>
      </div>
    </AppShell>
  );
}
