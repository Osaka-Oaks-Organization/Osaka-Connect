import type { VercelRequest, VercelResponse } from '@vercel/node';
import { handle } from 'hono/vercel';
import { createApp } from '../src/app';
import { createMemoryStore } from '../src/store/memory';
import { createPostgresStore } from '../src/store/postgres';
import type { ProfileStore } from '../src/store/types';

export const config = { runtime: 'nodejs' };

let store: ProfileStore | undefined;
let honoHandler: ReturnType<typeof handle> | undefined;

function getStore(): ProfileStore {
  if (!store) {
    const databaseUrl = process.env.DATABASE_URL;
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

function getHonoHandler() {
  if (!honoHandler) {
    honoHandler = handle(
      createApp(getStore(), process.env.PROFILE_SERVICE_TOKEN),
    );
  }
  return honoHandler;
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
    return await getHonoHandler()(req, res);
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
