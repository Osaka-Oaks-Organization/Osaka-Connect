'use client';

import Link from 'next/link';
import { DualCityClock } from '@/components/DualCityClock';
import { FujiSprite, SenseiSprite, StarSprite } from '@/components/Sprites';
import { useLocale } from '@/components/LocaleProvider';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/lib/routes';

export function HeroBanner() {
  const { tr, locale } = useLocale();

  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="hero-sky" aria-hidden />
      <div className="hero-sprites" aria-hidden>
        <StarSprite className="hero-sprite hero-sprite--star" />
        <SenseiSprite className="hero-sprite hero-sprite--sensei" />
        <FujiSprite className="hero-sprite hero-sprite--fuji" />
      </div>

      <div className="hero-copy">
        <p className="hero-brand" id="hero-title">
          Nihongo Connect <span>Quest</span>
        </p>
        <h1 className="hero-headline">{tr('tagline')}</h1>
        <p className="lead">{tr('heroLead')}</p>
        <div className="cta-row">
          <Button asChild size="lg" className="btn-kawaii-primary">
            <Link href={ROUTES.learn}>{tr('ctaStart')}</Link>
          </Button>
          <Button asChild size="lg" variant="accent" className="btn-kawaii-play">
            <Link href={ROUTES.games}>{tr('ctaGames')}</Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="btn-kawaii-ghost">
            <Link href={ROUTES.curriculum}>{tr('navCurriculum')}</Link>
          </Button>
        </div>
      </div>

      <div className="hero-clocks">
        <p className="hero-clocks-label">{tr('clocksTitle')}</p>
        <DualCityClock locale={locale} compact />
      </div>
    </section>
  );
}
