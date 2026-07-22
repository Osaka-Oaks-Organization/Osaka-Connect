'use client';

import Link from 'next/link';
import { AppShell } from '@/components/AppShell';
import { WeatherStrip } from '@/components/WeatherStrip';
import { WordOfDayCard } from '@/components/WordOfDayCard';
import { useLocale } from '@/components/LocaleProvider';
import { LineLoginButton } from '@/components/LineLoginButton';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { ROUTES } from '@/lib/routes';

export default function LandingPage() {
  const { tr } = useLocale();

  const products = [
    { href: ROUTES.learn, title: tr('cardLearn'), desc: tr('cardLearnDesc') },
    { href: ROUTES.games, title: tr('cardGames'), desc: tr('cardGamesDesc') },
    {
      href: ROUTES.curriculum,
      title: tr('cardCurriculum'),
      desc: tr('cardCurriculumDesc'),
    },
    { href: ROUTES.dictionary, title: tr('cardDict'), desc: tr('cardDictDesc') },
    { href: ROUTES.sensei, title: tr('cardSensei'), desc: tr('cardSenseiDesc') },
    { href: ROUTES.word, title: tr('cardWord'), desc: tr('cardWordDesc') },
  ];

  return (
    <AppShell>
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-copy">
          <h1 id="hero-title">{tr('brand')}</h1>
          <p className="tagline">{tr('tagline')}</p>
          <p className="lead">{tr('heroLead')}</p>
          <div className="cta-row flex flex-wrap gap-3">
            <Button asChild>
              <Link href={ROUTES.learn}>{tr('ctaStart')}</Link>
            </Button>
            <Button asChild variant="accent">
              <Link href={ROUTES.games}>{tr('ctaGames')}</Link>
            </Button>
            <Button asChild variant="outline" className="border-white/40 text-white hover:bg-white/10">
              <Link href={ROUTES.curriculum}>{tr('navCurriculum')}</Link>
            </Button>
          </div>
        </div>
      </section>

      <div className="section pb-0">
        <WeatherStrip />
      </div>

      <WordOfDayCard />

      <section className="section" id="products" aria-labelledby="products-title">
        <h2 id="products-title">{tr('productsTitle')}</h2>
        <p className="lead">{tr('productsLead')}</p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((p) => (
            <Link key={p.href} href={p.href} className="block transition hover:-translate-y-0.5">
              <Card className="h-full bg-white/85">
                <CardHeader>
                  <CardTitle>{p.title}</CardTitle>
                  <CardDescription>{p.desc}</CardDescription>
                </CardHeader>
              </Card>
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
