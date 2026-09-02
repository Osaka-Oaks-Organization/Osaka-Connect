import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { postJournal } from '@/lib/pf-books';
import { isMissingRelation } from '@/lib/pf-db';
import { UnbalancedEntryError, type JournalLineInput } from '@/domain/books/journal';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }
  const body = (await req.json()) as {
    source?: string;
    sourceRef?: string;
    memo?: string;
    occurredAt?: string;
    lines?: JournalLineInput[];
  };
  if (!body.source || !body.lines) {
    return NextResponse.json({ ok: false, error: 'source and lines required' }, { status: 400 });
  }
  try {
    const id = await postJournal({
      personId: session.user.id,
      occurredAt: body.occurredAt ?? new Date().toISOString(),
      source: body.source,
      sourceRef: body.sourceRef,
      memo: body.memo,
      lines: body.lines,
    });
    return NextResponse.json({ ok: true, id });
  } catch (err) {
    if (err instanceof UnbalancedEntryError) {
      return NextResponse.json({ ok: false, error: err.message }, { status: 400 });
    }
    if (isMissingRelation(err)) {
      return NextResponse.json({ ok: false, error: 'Run schema/005_books.sql' }, { status: 503 });
    }
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'post failed' },
      { status: 500 },
    );
  }
}
