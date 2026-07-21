import { handle } from 'hono/vercel';
import { createApp } from '../src/app.js';
import { createMemoryStore } from '../src/store/memory.js';
import { createPostgresStore } from '../src/store/postgres.js';
import type { ProfileStore } from '../src/store/types.js';

export const config = { runtime: 'nodejs' };

let store: ProfileStore | undefined;

function getStore(): ProfileStore {
  if (store) return store;
  const databaseUrl = process.env.DATABASE_URL;
  store = databaseUrl
    ? createPostgresStore(databaseUrl)
    : createMemoryStore();
  if (!databaseUrl) {
    console.warn(
      '[profile-service] DATABASE_URL unset — in-memory store (data resets on cold start)',
    );
  }
  return store;
}

const app = createApp(getStore(), process.env.PROFILE_SERVICE_TOKEN);

export default handle(app);
