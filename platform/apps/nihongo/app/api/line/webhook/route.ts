import { createHmac, timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/**
 * LINE Messaging API webhook (Nihon Connect channel 2010571625).
 * Console: https://nihonpractice-z5ms.vercel.app/api/line/webhook
 *
 * Env: LINE_MESSAGING_CHANNEL_SECRET
 * Does not create Profile identities — bot events only.
 * Link users later via LINE Login userId ↔ person_id when they open LIFF.
 */
export async function POST(req: Request) {
  const secret = process.env.LINE_MESSAGING_CHANNEL_SECRET;
  const body = await req.text();
  const signature = req.headers.get('x-line-signature') ?? '';

  if (!secret) {
    return NextResponse.json(
      { ok: false, error: 'LINE_MESSAGING_CHANNEL_SECRET unset' },
      { status: 500 },
    );
  }

  if (!verifySignature(body, secret, signature)) {
    return NextResponse.json({ ok: false, error: 'bad signature' }, { status: 401 });
  }

  // Acknowledge immediately; process async in production if needed
  let events: unknown[] = [];
  try {
    const parsed = JSON.parse(body) as { events?: unknown[] };
    events = parsed.events ?? [];
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  // Log event types only (no PII in logs)
  for (const ev of events) {
    const type = (ev as { type?: string })?.type ?? 'unknown';
    console.log('[line-webhook]', type);
  }

  return NextResponse.json({ ok: true });
}

/** LINE health check sometimes uses GET */
export async function GET() {
  return NextResponse.json({
    ok: true,
    service: 'line-webhook',
    channel: 'messaging',
  });
}

function verifySignature(body: string, secret: string, signature: string): boolean {
  const digest = createHmac('sha256', secret).update(body).digest('base64');
  try {
    const a = Buffer.from(digest);
    const b = Buffer.from(signature);
    return a.length === b.length && timingSafeEqual(a, b);
  } catch {
    return false;
  }
}
