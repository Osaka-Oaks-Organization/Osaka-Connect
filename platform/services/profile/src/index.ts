import { serve } from '@hono/node-server';
import { createApp } from './app.js';
import { createMemoryStore } from './store/memory.js';
import { createPostgresStore } from './store/postgres.js';

const port = Number(process.env.PORT ?? 8787);
const databaseUrl = process.env.PROFILE_DATABASE_URL || process.env.DATABASE_URL;
const serviceToken = process.env.PROFILE_SERVICE_TOKEN;

const store = databaseUrl
  ? createPostgresStore(databaseUrl)
  : createMemoryStore();

if (!databaseUrl) {
  console.warn(
    '[profile-service] DATABASE_URL unset — using in-memory store (dev/test only)',
  );
}

const app = createApp(store, serviceToken);

console.log(`[profile-service] listening on 0.0.0.0:${port}`);
serve({ fetch: app.fetch, port, hostname: '0.0.0.0' });
