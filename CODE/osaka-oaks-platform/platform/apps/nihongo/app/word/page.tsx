'use client';

import Link from 'next/link';
import { AppShell } from '@/components/AppShell';
import { WeatherStrip } from '@/components/WeatherStrip';
import { useLocale } from '@/components/LocaleProvider';
import { wordOfTheDay } from '@/lib/words';

export default function WordPage() {
  const { tr } = useLocale();
  const word = wordOfTheDay();

  return (
    <AppShell>
      <div className="page">
        <h1>{tr('wordOfDay')}</h1>
        <div className="wotd-inner" style={{ marginBottom: '1.5rem' }}>
          <h2 style={{ fontFamily: 'var(--font-display)', margin: '0 0 0.5rem' }}>
            {word.jp}
          </h2>
          <p>
            {tr('reading')}: {word.reading}
          </p>
          <p>
            {tr('meaning')}: {word.en}
          </p>
          <p>
            {tr('example')}: {word.exampleJp}
          </p>
          <p className="muted">{word.exampleEn}</p>
          <div className="cta-row" style={{ marginTop: '1rem' }}>
            <Link className="btn btn-primary" href="/dictionary">
              {tr('navDictionary')}
            </Link>
            <Link className="btn btn-ghost" href="/sensei">
              {tr('ctaSensei')}
            </Link>
          </div>
        </div>
        <WeatherStrip />
      </div>
    </AppShell>
  );
}
