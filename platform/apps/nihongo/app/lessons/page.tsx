'use client';

import Link from 'next/link';
import { AppShell } from '@/components/AppShell';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { ROUTES } from '@/lib/routes';

const LESSONS = [
  {
    href: ROUTES.curriculumUnit('kana-quest'),
    title: 'Hiragana',
    desc: 'Learn the basic Japanese alphabet',
    meta: '46 characters · Beginner',
  },
  {
    href: ROUTES.curriculumUnit('katakana-signs'),
    title: 'Katakana',
    desc: 'Loanwords and signs',
    meta: '46 characters · Beginner',
  },
  {
    href: ROUTES.curriculumUnit('greetings'),
    title: 'Greetings',
    desc: 'Common phrases and first contact',
    meta: 'Phrases · Beginner',
  },
  {
    href: ROUTES.curriculumUnit('daily-life'),
    title: 'Daily verbs',
    desc: 'Eat, drink, go, come',
    meta: 'Verbs · Beginner',
  },
  {
    href: ROUTES.curriculumUnit('weather-talk'),
    title: 'Weather talk',
    desc: 'Austin ↔ Shizuoka weather phrases',
    meta: 'Conversation · Beginner',
  },
  {
    href: ROUTES.curriculumUnit('polite-bridge'),
    title: 'Polite bridge',
    desc: 'desu / masu patterns',
    meta: 'Grammar · Bridge',
  },
];

export default function LessonsPage() {
  return (
    <AppShell>
      <div className="page">
        <h1 className="font-display text-3xl font-bold">Lessons</h1>
        <p className="page-lead muted">
          Structured units — same curriculum, Tailwind cards.
        </p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {LESSONS.map((l) => (
            <Link key={l.href} href={l.href}>
              <Card className="h-full transition hover:-translate-y-0.5">
                <CardHeader>
                  <CardTitle>{l.title}</CardTitle>
                  <CardDescription>{l.desc}</CardDescription>
                  <p className="pt-2 text-xs text-muted-foreground">{l.meta}</p>
                </CardHeader>
              </Card>
            </Link>
          ))}
        </div>
        <div className="mt-6">
          <Button asChild variant="outline">
            <Link href={ROUTES.curriculum}>Full curriculum</Link>
          </Button>
        </div>
      </div>
    </AppShell>
  );
}
