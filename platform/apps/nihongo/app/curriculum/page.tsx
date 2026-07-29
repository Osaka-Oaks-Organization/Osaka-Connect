'use client';

import Link from 'next/link';
import { AppShell } from '@/components/AppShell';
import { useLocale } from '@/components/LocaleProvider';
import { QuestIcon } from '@/components/Sprites';
import { CURRICULUM } from '@/lib/curriculum';
import { ROUTES } from '@/lib/routes';

export default function CurriculumPage() {
  const { tr, locale } = useLocale();

  return (
    <AppShell>
      <div className="page">
        <h1>{tr('curriculumTitle')}</h1>
        <p className="page-lead">{tr('curriculumLead')}</p>
        <ul className="unit-list">
          {CURRICULUM.map((u) => (
            <li key={u.slug}>
              <Link href={ROUTES.curriculumUnit(u.slug)}>
                <QuestIcon />
                <div>
                  <strong>{locale === 'ja' ? u.titleJa : u.titleEn}</strong>
                  <div className="muted">
                    {u.level} · {u.minutes} min · {u.lessons.length}{' '}
                    {locale === 'ja' ? 'レッスン' : 'lessons'}
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </AppShell>
  );
}
