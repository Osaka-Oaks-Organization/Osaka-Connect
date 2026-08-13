/**
 * Browser complete(): Prompt API when already on-device, else server /api/llm.
 * Never put API keys here.
 */

type PromptAvailability = 'available' | 'downloadable' | 'unavailable' | string;

async function tryPromptApi(prompt: string): Promise<string | null> {
  if (typeof self === 'undefined' || !('LanguageModel' in self)) return null;
  const LM = (
    self as unknown as {
      LanguageModel: {
        availability: () => Promise<PromptAvailability>;
        create: () => Promise<{ prompt: (p: string) => Promise<string> }>;
      };
    }
  ).LanguageModel;
  const avail = await LM.availability();
  // Only use when weights are already present — skip "downloadable"
  if (avail !== 'available') return null;
  const session = await LM.create();
  return session.prompt(prompt);
}

export async function complete(prompt: string): Promise<string> {
  const local = await tryPromptApi(prompt);
  if (local != null) return local;

  const res = await fetch('/api/llm', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ prompt }),
  });
  const data = (await res.json()) as { ok?: boolean; text?: string; error?: string };
  if (!res.ok || !data.text) {
    throw new Error(data.error ?? `LLM proxy failed (${res.status})`);
  }
  return data.text;
}
