import { NextResponse } from 'next/server';
import { BASES, REFUSED, EvidenceError, generateLetter } from '@/engine/letters';
import type { Claim, LetterConsumer, LetterRecipient } from '@/engine/letters';

export const dynamic = 'force-dynamic';

/** List allowed dispute bases + refused templates. Existing FCRA route is unchanged. */
export async function GET() {
  return NextResponse.json({
    ok: true,
    bases: Object.values(BASES),
    refused: REFUSED,
  });
}

/** Assemble a letter only if every claim has required evidence. */
export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      consumer: LetterConsumer;
      recipient: LetterRecipient;
      claims: Claim[];
      corpusVersion?: string;
      narrative?: string;
    };
    if (!body?.consumer || !body?.recipient || !Array.isArray(body.claims)) {
      return NextResponse.json({ ok: false, error: 'consumer, recipient, claims required' }, { status: 400 });
    }
    const letter = generateLetter(
      body.consumer,
      body.recipient,
      body.claims,
      body.corpusVersion ?? 'local-unpinned',
      new Date(),
      body.narrative,
    );
    return NextResponse.json({ ok: true, letter });
  } catch (e) {
    const status = e instanceof EvidenceError ? 422 : 400;
    return NextResponse.json(
      { ok: false, error: e instanceof Error ? e.message : 'letter failed' },
      { status },
    );
  }
}
