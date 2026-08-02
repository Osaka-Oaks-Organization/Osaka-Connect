import { Hono } from 'hono';
import { z } from 'zod';
import {
  getProfileById,
  patchProfile,
  resolveIdentity,
} from './linking.js';
import type { ProfileStore } from './store/types.js';
import { ResolveError, type ResolveInput } from './types.js';

const resolveSchema = z.object({
  idp: z.enum([
    'okta',
    'auth0',
    'firebase',
    'login_gov',
    'id_me',
    'line',
    'authentik',
  ]),
  external_sub: z.string().min(1),
  assurance_level: z.enum(['IAL1', 'IAL2', 'IAL3']),
  aal: z.enum(['AAL1', 'AAL2', 'AAL3']).nullable().optional(),
  verified_email: z.string().email().nullable().optional(),
  given_name: z.string().nullable().optional(),
  family_name: z.string().nullable().optional(),
  display_name: z.string().nullable().optional(),
  locale_hint: z.enum(['en', 'ja']).nullable().optional(),
  allow_standalone_consumer: z.boolean().optional(),
  attach_to_person_id: z.string().uuid().nullable().optional(),
});

const patchSchema = z.object({
  display_name: z.string().nullable().optional(),
  given_name: z.string().nullable().optional(),
  family_name: z.string().nullable().optional(),
  locale: z.enum(['en', 'ja']).optional(),
  avatar_uri: z.string().url().nullable().optional(),
  timezone: z.string().nullable().optional(),
  prefs: z.record(z.unknown()).optional(),
});

export function createApp(store: ProfileStore, serviceToken?: string) {
  const app = new Hono();

  app.get('/health', (c) => c.json({ ok: true, service: 'profile' }));

  app.use('/v1/*', async (c, next) => {
    if (!serviceToken) {
      await next();
      return;
    }
    const auth = c.req.header('authorization') ?? '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
    if (token !== serviceToken) {
      return c.json({ error: 'UNAUTHORIZED' }, 401);
    }
    await next();
    return;
  });

  app.post('/v1/resolve', async (c) => {
    const body = resolveSchema.safeParse(await c.req.json());
    if (!body.success) {
      return c.json({ error: 'VALIDATION', details: body.error.flatten() }, 400);
    }
    try {
      const input = body.data as ResolveInput;
      const result = await resolveIdentity(store, input);
      return c.json(result, 200);
    } catch (e) {
      return mapError(c, e);
    }
  });

  app.get('/v1/profile/:personId', async (c) => {
    try {
      const result = await getProfileById(store, c.req.param('personId'));
      return c.json(result, 200);
    } catch (e) {
      return mapError(c, e);
    }
  });

  app.patch('/v1/profile/:personId', async (c) => {
    const body = patchSchema.safeParse(await c.req.json());
    if (!body.success) {
      return c.json({ error: 'VALIDATION', details: body.error.flatten() }, 400);
    }
    try {
      const result = await patchProfile(store, c.req.param('personId'), body.data);
      return c.json(result, 200);
    } catch (e) {
      return mapError(c, e);
    }
  });

  app.post('/v1/links', async (c) => {
    const body = resolveSchema.safeParse(await c.req.json());
    if (!body.success) {
      return c.json({ error: 'VALIDATION', details: body.error.flatten() }, 400);
    }
    if (!body.data.attach_to_person_id) {
      return c.json(
        { error: 'VALIDATION', message: 'attach_to_person_id required for explicit link' },
        400,
      );
    }
    try {
      const input = body.data as ResolveInput;
      const result = await resolveIdentity(store, input);
      return c.json(result, 200);
    } catch (e) {
      return mapError(c, e);
    }
  });

  return app;
}

function mapError(c: { json: (body: unknown, status: number) => Response }, e: unknown) {
  if (e instanceof ResolveError) {
    const status =
      e.code === 'NOT_FOUND'
        ? 404
        : e.code === 'ACCOUNT_DELETED'
          ? 410
          : e.code === 'LINK_COLLISION'
            ? 409
            : e.code === 'ACCOUNT_SUSPENDED' || e.code === 'NEED_ANCHOR_OR_EXPLICIT_LINK'
              ? 403
              : 400;
    return c.json({ error: e.code, message: e.message, details: e.details }, status);
  }
  console.error(e);
  return c.json({ error: 'INTERNAL' }, 500);
}
