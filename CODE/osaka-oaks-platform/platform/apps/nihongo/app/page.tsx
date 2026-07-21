'use client';

import Link from 'next/link';
import { AppShell } from '@/components/AppShell';
import { WeatherStrip } from '@/components/WeatherStrip';
import { WordOfDayCard } from '@/components/WordOfDayCard';
import { useLocale } from '@/components/LocaleProvider';
import { LineLoginButton } from '@/components/LineLoginButton';

export default function LandingPage() {
  const { tr } = useLocale();

  return (
    <AppShell>
      <section className="hero">
        <div className="hero-copy">
          <h1>{tr('brand')}</h1>
          <p className="tagline">{tr('tagline')}</p>
          <p className="lead">{tr('heroLead')}</p>
          <div className="cta-row">
            <Link className="btn btn-primary" href="/learn">
              {tr('ctaStart')}
            </Link>
            <Link className="btn btn-accent" href="/games">
              {tr('ctaGames')}
            </Link>
            <Link className="btn btn-ghost" href="/curriculum">
              {tr('navCurriculum')}
            </Link>
          </div>
        </div>
      </section>

      <div className="section" style={{ paddingBottom: 0 }}>
        <WeatherStrip />
      </div>

      <WordOfDayCard />

      <section className="section" id="products">
        <h2>{tr('productsTitle')}</h2>
        <p className="lead">{tr('productsLead')}</p>
        <div className="product-grid">
          <Link href="/learn">
            <h3>{tr('cardLearn')}</h3>
            <p>{tr('cardLearnDesc')}</p>
          </Link>
          <Link href="/games">
            <h3>{tr('cardGames')}</h3>
            <p>{tr('cardGamesDesc')}</p>
          </Link>
          <Link href="/curriculum">
            <h3>{tr('cardCurriculum')}</h3>
            <p>{tr('cardCurriculumDesc')}</p>
          </Link>
          <Link href="/dictionary">
            <h3>{tr('cardDict')}</h3>
            <p>{tr('cardDictDesc')}</p>
          </Link>
          <Link href="/sensei">
            <h3>{tr('cardSensei')}</h3>
            <p>{tr('cardSenseiDesc')}</p>
          </Link>
          <Link href="/word">
            <h3>{tr('cardWord')}</h3>
            <p>{tr('cardWordDesc')}</p>
          </Link>
        </div>
        <div style={{ marginTop: '1.5rem' }}>
          <LineLoginButton />
        </div>
      </section>
    </AppShell>
  );
}
