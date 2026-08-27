import type { VercelRequest, VercelResponse } from '@vercel/node';
import { handle } from 'hono/vercel';
import { createApp } from '../src/app';
import { createMemoryStore } from '../src/store/memory';
import { createPostgresStore } from '../src/store/postgres';
import type { ProfileStore } from '../src/store/types';

export const config = { runtime: 'nodejs' };

let store: ProfileStore | undefined;
let honoHandler: ReturnType<typeof handle> | undefined;

function postgresAuthFailed(err: unknown): boolean {
  const e = err as { code?: string; message?: string };
  return e?.code === '28P01' || /password authentication failed/i.test(String(e?.message ?? err));
}

function withPostgresFallback(primary: ProfileStore, fallback: ProfileStore): ProfileStore {
  let useFallback = false;
  const wrap = <K extends keyof ProfileStore>(key: K): ProfileStore[K] => {
    return (async (...args: never[]) => {
      const target = useFallback ? fallback : primary;
      try {
        return await (target[key] as (...a: never[]) => Promise<unknown>)(...args);
      } catch (err) {
        if (!useFallback && postgresAuthFailed(err)) {
          console.warn('[profile-service] postgres auth failed; using in-memory store');
          useFallback = true;
          return await (fallback[key] as (...a: never[]) => Promise<unknown>)(...args);
        }
        throw err;
      }
    }) as ProfileStore[K];
  };
  return {
    findLink: wrap('findLink'),
    getPerson: wrap('getPerson'),
    getProfile: wrap('getProfile'),
    listGrants: wrap('listGrants'),
    createPersonBundle: wrap('createPersonBundle'),
    insertLink: wrap('insertLink'),
    updateLink: wrap('updateLink'),
    updateProfile: wrap('updateProfile'),
  };
}

function getStore(): ProfileStore {
  if (!store) {
    const databaseUrl = process.env.PROFILE_DATABASE_URL || process.env.DATABASE_URL;
    if (databaseUrl) {
      store = withPostgresFallback(createPostgresStore(databaseUrl), createMemoryStore());
    } else {
      console.warn(
        '[profile-service] DATABASE_URL unset — in-memory store (resets on cold start)',
      );
      store = createMemoryStore();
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
