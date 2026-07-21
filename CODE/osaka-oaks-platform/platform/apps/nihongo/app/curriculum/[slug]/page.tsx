'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { AppShell } from '@/components/AppShell';
import { useLocale } from '@/components/LocaleProvider';
import { getUnit } from '@/lib/curriculum';

export default function CurriculumUnitPage() {
  const params = useParams();
  const slug = String(params?.slug ?? '');
  const unit = getUnit(slug);
  const { locale, tr } = useLocale();

  if (!unit) {
    return (
      <AppShell>
        <div className="page">
          <h1>404</h1>
          <p className="muted">Unit not found.</p>
          <Link href="/curriculum">{tr('navCurriculum')}</Link>
        </div>
      </AppShell>
    );
  }

  const goals = locale === 'ja' ? unit.goalsJa : unit.goalsEn;

  return (
    <AppShell>
      <div className="page">
        <p className="muted">
          <Link href="/curriculum">{tr('navCurriculum')}</Link> /{' '}
          {locale === 'ja' ? unit.titleJa : unit.titleEn}
        </p>
        <h1>{locale === 'ja' ? unit.titleJa : unit.titleEn}</h1>
        <p className="page-lead">
          {unit.level} · {unit.minutes} min
        </p>
        <div className="panel" style={{ marginBottom: '1.25rem' }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem' }}>
            {locale === 'ja' ? 'ゴール' : 'Goals'}
          </h2>
          <ul>
            {goals.map((g) => (
              <li key={g}>{g}</li>
            ))}
          </ul>
        </div>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem' }}>
          {locale === 'ja' ? 'レッスン' : 'Lessons'}
        </h2>
        <ul className="unit-list">
          {unit.lessons.map((l) => (
            <li key={l.id}>
              <div className="panel">
                <strong>{locale === 'ja' ? l.titleJa : l.titleEn}</strong>
                <div className="cta-row" style={{ marginTop: '0.65rem' }}>
                  <Link className="btn btn-primary" href="/sensei">
                    {tr('ctaSensei')}
                  </Link>
                  <Link className="btn btn-ghost" href="/games/kana">
                    {tr('playNow')}
                  </Link>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </AppShell>
  );
}
