import { NextResponse } from 'next/server';
import { z } from 'zod';
import { chatCompletion, sha256Hex } from '@/lib/llm';

export const dynamic = 'force-dynamic';

const BodySchema = z.object({
  prompt: z.string().min(1).max(50_000),
  system: z.string().max(8_000).optional(),
});

/**
 * Server-side LLM proxy — OpenRouter / Groq keys never ship to the browser.
 * Not used as a public GovCon chatbot; rate-limit and auth as you harden.
 */
export async function POST(req: Request) {
  if (process.env.LLM_PUBLIC_ENABLED !== 'true' && process.env.NODE_ENV === 'production') {
    // Require explicit opt-in in production until staff auth is wired on this route
    if (!req.headers.get('x-llm-internal')) {
      return NextResponse.json(
        {
          ok: false,
          error:
            'LLM proxy disabled in production (set LLM_PUBLIC_ENABLED=true or use internal header).',
        },
        { status: 403 }
      );
    }
  }

  let json: unknown;
  try {
    json = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON' }, { status: 400 });
  }

  const parsed = BodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: parsed.error.message }, { status: 400 });
  }

  const { prompt, system } = parsed.data;
  const cacheKey = sha256Hex(`${system ?? ''}\n${prompt}`);

  try {
    const text = await chatCompletion([
      ...(system ? [{ role: 'system' as const, content: system }] : []),
      { role: 'user', content: prompt },
    ]);
    return NextResponse.json({
      ok: true,
      text,
      cache_key: cacheKey,
      hint: 'Persist cache_key → result in Neon to avoid re-spend',
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    const status = /required when LLM_PROVIDER/i.test(message) ? 503 : 502;
    return NextResponse.json({ ok: false, error: message }, { status });
  }
}
