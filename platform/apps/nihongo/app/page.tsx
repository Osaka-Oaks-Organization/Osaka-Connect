'use client';

import Link from 'next/link';
import { AppShell } from '@/components/AppShell';
import { HeroBanner } from '@/components/HeroBanner';
import { WeatherStrip } from '@/components/WeatherStrip';
import { WordOfDayCard } from '@/components/WordOfDayCard';
import { useLocale } from '@/components/LocaleProvider';
import { LineLoginButton } from '@/components/LineLoginButton';
import {
  KanaIcon,
  LearnIcon,
  MatchIcon,
  QuestIcon,
  SenseiSprite,
} from '@/components/Sprites';
import { ROUTES } from '@/lib/routes';

export default function LandingPage() {
  const { tr } = useLocale();

  const products = [
    {
      href: ROUTES.learn,
      title: tr('cardLearn'),
      desc: tr('cardLearnDesc'),
      icon: <LearnIcon />,
    },
    {
      href: ROUTES.games,
      title: tr('cardGames'),
      desc: tr('cardGamesDesc'),
      icon: <KanaIcon />,
    },
    {
      href: ROUTES.curriculum,
      title: tr('cardCurriculum'),
      desc: tr('cardCurriculumDesc'),
      icon: <QuestIcon />,
    },
    {
      href: ROUTES.dictionary,
      title: tr('cardDict'),
      desc: tr('cardDictDesc'),
      icon: <MatchIcon />,
    },
    {
      href: ROUTES.sensei,
      title: tr('cardSensei'),
      desc: tr('cardSenseiDesc'),
      icon: <SenseiSprite className="sprite-icon" />,
    },
    {
      href: ROUTES.word,
      title: tr('cardWord'),
      desc: tr('cardWordDesc'),
      icon: <QuestIcon />,
    },
  ];

  return (
    <AppShell>
      <HeroBanner />

      <div className="section pb-0">
        <WeatherStrip />
      </div>

      <WordOfDayCard />

      <section className="section" id="products" aria-labelledby="products-title">
        <h2 id="products-title">{tr('productsTitle')}</h2>
        <p className="lead">{tr('productsLead')}</p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((p) => (
            <Link key={p.href} href={p.href} className="quest-card">
              {p.icon}
              <div>
                <h3>{p.title}</h3>
                <p>{p.desc}</p>
              </div>
            </Link>
          ))}
        </div>
        <div className="mt-6">
          <LineLoginButton />
        </div>
      </section>
    </AppShell>
  );
}
