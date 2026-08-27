/**
 * Optional Python sidecar (engine/ FastAPI).
 * Existing local unpdf + Adobe paths stay the default.
 * Set STATEMENT_ENGINE_URL (e.g. http://127.0.0.1:8000) to enable.
 */

export const ENGINE_URL = (process.env.STATEMENT_ENGINE_URL ?? '').replace(
  /\/$/,
  '',
);

export async function engineAvailable(): Promise<boolean> {
  if (!ENGINE_URL) return false;
  try {
    const res = await fetch(`${ENGINE_URL}/health`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(1500),
    });
    if (!res.ok) return false;
    const json = (await res.json()) as { ok?: boolean };
    return json.ok === true;
  } catch {
    return false;
  }
}

export async function engineExtract(
  bytes: Buffer,
  filename: string,
  password?: string,
): Promise<{ pageCount: number; pages: unknown; text: string }> {
  if (!ENGINE_URL) {
    throw new Error('STATEMENT_ENGINE_URL is not set');
  }
  const form = new FormData();
  form.set(
    'file',
    new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }),
    filename,
  );
  if (password) form.set('password', password);

  const res = await fetch(`${ENGINE_URL}/extract`, {
    method: 'POST',
    body: form,
    signal: AbortSignal.timeout(120_000),
  });
  const json = (await res.json()) as {
    ok?: boolean;
    error?: string;
    pageCount?: number;
    pages?: Array<{ text?: string }>;
    text?: string;
  };
  if (!res.ok || json.ok === false) {
    throw new Error(json.error ?? `engine extract failed (${res.status})`);
  }
  const pages = json.pages ?? [];
  const text =
    json.text ?? pages.map((p) => p.text ?? '').join('\n\n');
  return { pageCount: json.pageCount ?? pages.length, pages, text };
}

export async function engineIngest(
  bytes: Buffer,
  filename: string,
  extra?: Record<string, string>,
) {
  if (!ENGINE_URL) {
    throw new Error('STATEMENT_ENGINE_URL is not set');
  }
  const form = new FormData();
  form.set(
    'file',
    new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }),
    filename,
  );
  if (extra) {
    for (const [k, v] of Object.entries(extra)) form.set(k, v);
  }
  const res = await fetch(`${ENGINE_URL}/ingest`, {
    method: 'POST',
    body: form,
    signal: AbortSignal.timeout(120_000),
  });
  return res.json();
}

export async function enginePost<T>(path: string, body: unknown): Promise<T> {
  if (!ENGINE_URL) {
    throw new Error('STATEMENT_ENGINE_URL is not set');
  }
  const res = await fetch(`${ENGINE_URL}${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(30_000),
  });
  const json = (await res.json()) as T & { ok?: boolean; error?: string; detail?: string };
  if (!res.ok) {
    throw new Error(json.detail ?? json.error ?? `engine ${path} failed (${res.status})`);
  }
  return json;
}
