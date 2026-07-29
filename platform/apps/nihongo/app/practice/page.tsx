'use client';

import Link from 'next/link';
import { AppShell } from '@/components/AppShell';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { ROUTES } from '@/lib/routes';

export default function PracticePage() {
  return (
    <AppShell>
      <div className="page">
        <h1 className="font-display text-3xl font-bold">Practice</h1>
        <p className="page-lead muted">
          Drills and quizzes — linked into games for now.
        </p>
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Flashcards / drills</CardTitle>
              <CardDescription>Kana recognition practice</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              <Button asChild>
                <Link href={ROUTES.gamesKana}>Kana Quest</Link>
              </Button>
              <Button asChild variant="secondary">
                <Link href={ROUTES.gamesMatch}>Word Match</Link>
              </Button>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>With Sensei</CardTitle>
              <CardDescription>Ask grammar and phrasing questions</CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild variant="outline">
                <Link href={ROUTES.sensei}>Open AI Sensei</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
