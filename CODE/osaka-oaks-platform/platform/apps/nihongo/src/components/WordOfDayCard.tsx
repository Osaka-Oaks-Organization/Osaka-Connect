'use client';

import Link from 'next/link';
import { useLocale } from '@/components/LocaleProvider';
import { wordOfTheDay } from '@/lib/words';

export function WordOfDayCard() {
  const { tr } = useLocale();
  const word = wordOfTheDay();

  return (
    <section className="wotd" aria-labelledby="wotd-title">
      <div className="wotd-inner">
        <p className="eyebrow">{tr('wordOfDay')}</p>
        <h2 id="wotd-title">{word.jp}</h2>
        <p className="reading">
          {tr('reading')}: {word.reading}
        </p>
        <p className="meaning">
          {tr('meaning')}: {word.en}
        </p>
        <p className="example">
          {tr('example')}: {word.exampleJp}
        </p>
        <p className="muted">{word.exampleEn}</p>
        <Link className="btn btn-ghost" href="/word">
          {tr('navWord')} →
        </Link>
      </div>
    </section>
  );
}
