import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createApp } from '../src/app';
import { createMemoryStore } from '../src/store/memory';
import { createPostgresStore } from '../src/store/postgres';
import type { ProfileStore } from '../src/store/types';

export const config = {
  runtime: 'nodejs',
};

let store: ProfileStore | undefined;
let honoApp: ReturnType<typeof createApp> | undefined;

function getStore(): ProfileStore {
  if (!store) {
    const databaseUrl = process.env.PROFILE_DATABASE_URL ?? process.env.DATABASE_URL;
    store = databaseUrl
      ? createPostgresStore(databaseUrl)
      : createMemoryStore();
    if (!databaseUrl) {
      console.warn(
        '[profile-service] DATABASE_URL unset — in-memory store (resets on cold start)',
      );
    }
  }
  return store;
}

function getHonoApp() {
  if (!honoApp) {
    honoApp = createApp(getStore(), process.env.PROFILE_SERVICE_TOKEN);
  }
  return honoApp;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const path = String(req.url ?? '').split('?')[0];

  // Always answer health without depending on Hono boot.
  if (path === '/health' || path.endsWith('/health')) {
    res.statusCode = 200;
    res.setHeader('content-type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ ok: true, service: 'profile' }));
    return;
  }

  try {
    const protocol = String(req.headers['x-forwarded-proto'] ?? 'https');
    const host = String(req.headers.host ?? 'localhost');
    const method = String(req.method ?? 'GET').toUpperCase();
    const body = method === 'GET' || method === 'HEAD'
      ? undefined
      : typeof req.body === 'string' || Buffer.isBuffer(req.body)
        ? req.body
        : JSON.stringify(req.body ?? {});
    const response = await getHonoApp().fetch(
      new Request(`${protocol}://${host}${req.url ?? '/'}`, {
        method,
        headers: req.headers as any,
        body,
      }),
    );
    res.statusCode = response.status;
    response.headers.forEach((value, name) => res.setHeader(name, value));
    res.end(Buffer.from(await response.arrayBuffer()));
    return;
  } catch (err) {
    console.error('[profile-service]', err);
    res.statusCode = 500;
    res.setHeader('content-type', 'application/json; charset=utf-8');
    res.end(
      JSON.stringify({
        ok: false,
        error: 'FUNCTION_BOOT_FAILED',
        message: err instanceof Error ? err.message : String(err),
      }),
    );
  }
}
