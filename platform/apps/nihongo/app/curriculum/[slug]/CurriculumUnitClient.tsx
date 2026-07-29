'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { AppShell } from '@/components/AppShell';
import { useLocale } from '@/components/LocaleProvider';
import { useLearner } from '@/components/LearnerProvider';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { getUnit } from '@/lib/curriculum';

export function CurriculumUnitClient() {
  const params = useParams();
  const slug = String(params?.slug ?? '');
  const unit = getUnit(slug);
  const { locale, tr } = useLocale();
  const { signedIn, progress, saveLesson } = useLearner();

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
  const lessonRows = progress?.curriculum[slug] ?? [];
  const doneCount = lessonRows.filter((l) => l.status === 'done').length;
  const pct = unit.lessons.length
    ? Math.round((doneCount / unit.lessons.length) * 100)
    : 0;

  function statusFor(lessonId: string) {
    return lessonRows.find((l) => l.lessonId === lessonId)?.status;
  }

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

        {signedIn ? (
          <div style={{ marginBottom: '1.25rem', maxWidth: '28rem' }}>
            <p className="muted" style={{ marginBottom: '0.4rem' }}>
              {locale === 'ja' ? 'あなたの進捗' : 'Your progress'} · {doneCount}/
              {unit.lessons.length}
            </p>
            <Progress value={pct} />
          </div>
        ) : (
          <p className="muted" style={{ marginBottom: '1rem' }}>
            {locale === 'ja'
              ? 'ログインするとレッスン進捗がプロフィールに保存されます。'
              : 'Sign in to save lesson progress to your profile.'}
          </p>
        )}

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
          {unit.lessons.map((l) => {
            const st = statusFor(l.id);
            return (
              <li key={l.id}>
                <div className="panel">
                  <strong>{locale === 'ja' ? l.titleJa : l.titleEn}</strong>
                  {st ? (
                    <p className="muted" style={{ margin: '0.35rem 0 0' }}>
                      {st === 'done'
                        ? locale === 'ja'
                          ? '完了'
                          : 'Done'
                        : locale === 'ja'
                          ? '開始済み'
                          : 'Started'}
                    </p>
                  ) : null}
                  <div className="cta-row" style={{ marginTop: '0.65rem' }}>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => void saveLesson(slug, l.id, 'started')}
                      disabled={!signedIn}
                    >
                      {locale === 'ja' ? '開始' : 'Start'}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => void saveLesson(slug, l.id, 'done')}
                      disabled={!signedIn}
                    >
                      {locale === 'ja' ? '完了' : 'Mark done'}
                    </Button>
                    <Button asChild size="sm" variant="outline">
                      <Link href="/sensei">{tr('ctaSensei')}</Link>
                    </Button>
                    <Button asChild size="sm" variant="ghost">
                      <Link href="/games/kana">{tr('playNow')}</Link>
                    </Button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </AppShell>
  );
}
