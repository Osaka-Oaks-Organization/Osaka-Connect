/**
 * Server-only OpenAI-compatible LLM client (OpenRouter gateway or Groq fast path).
 * Never import this from client components — use /api/llm or complete-client.ts.
 */

import { createHash } from 'node:crypto';
import { z } from 'zod';

export type LlmProvider = 'openrouter' | 'groq';

export function llmConfig() {
  const provider = (process.env.LLM_PROVIDER ?? 'openrouter').toLowerCase() as LlmProvider;
  if (provider === 'groq') {
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) throw new Error('GROQ_API_KEY required when LLM_PROVIDER=groq');
    return {
      provider,
      baseURL: 'https://api.groq.com/openai/v1',
      apiKey,
      model: process.env.LLM_MODEL ?? 'llama-3.1-8b-instant',
      dataCollection: process.env.LLM_DATA_COLLECTION ?? 'deny',
    };
  }
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) throw new Error('OPENROUTER_API_KEY required when LLM_PROVIDER=openrouter');
  return {
    provider: 'openrouter' as const,
    baseURL: 'https://openrouter.ai/api/v1',
    apiKey,
    model: process.env.LLM_MODEL ?? 'openai/gpt-oss-20b',
    dataCollection: process.env.LLM_DATA_COLLECTION ?? 'deny',
    referer: process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3003',
    title: process.env.LLM_APP_TITLE ?? 'OsakaOaks-VeteransConnect',
  };
}

export function sha256Hex(input: string): string {
  return createHash('sha256').update(input, 'utf8').digest('hex');
}

export type ChatMessage = { role: 'system' | 'user' | 'assistant'; content: string };

export async function chatCompletion(messages: ChatMessage[], opts?: { model?: string }) {
  const cfg = llmConfig();
  const headers: Record<string, string> = {
    'content-type': 'application/json',
    authorization: `Bearer ${cfg.apiKey}`,
  };
  if (cfg.provider === 'openrouter') {
    headers['HTTP-Referer'] = cfg.referer;
    headers['X-Title'] = cfg.title;
  }

  const body: Record<string, unknown> = {
    model: opts?.model ?? cfg.model,
    messages,
    temperature: 0,
  };
  // OpenRouter privacy preference when supported
  if (cfg.provider === 'openrouter' && cfg.dataCollection === 'deny') {
    body.provider = { data_collection: 'deny' };
  }

  const res = await fetch(`${cfg.baseURL}/chat/completions`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });
  const json = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
    error?: { message?: string };
  };
  if (!res.ok) {
    throw new Error(json.error?.message ?? `LLM HTTP ${res.status}`);
  }
  const text = json.choices?.[0]?.message?.content?.trim();
  if (!text) throw new Error('Empty LLM response');
  return text;
}

/** Structured extract: model returns JSON, Zod is the second gate. */
export async function extractWithSchema<T>(
  schema: z.ZodType<T>,
  prompt: string,
  documentText: string
): Promise<T> {
  const clipped = documentText.slice(0, 20_000);
  const raw = await chatCompletion([
    {
      role: 'system',
      content:
        'Extract fields as a single JSON object matching the user schema. Never invent values. Use null for unknown fields. No markdown.',
    },
    {
      role: 'user',
      content: `${prompt}\n\n<document>\n${clipped}\n</document>`,
    },
  ]);
  const cleaned = raw
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```$/i, '')
    .trim();
  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    throw new Error('LLM returned non-JSON; Zod gate refused');
  }
  return schema.parse(parsed);
}

/** Example schema for internal autofill demos — not used on public GovCon forms. */
export const AutofillSnippetSchema = z.object({
  summary: z.string().nullable(),
  naics_guess: z.string().nullable(),
  action_items: z.array(z.string()).default([]),
});
export type AutofillSnippet = z.infer<typeof AutofillSnippetSchema>;
