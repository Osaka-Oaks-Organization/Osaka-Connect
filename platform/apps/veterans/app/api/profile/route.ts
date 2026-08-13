import { NextResponse } from 'next/server';
import { z } from 'zod';
import { SESSION_COOKIE, decodeSession } from '@/infra/session';
import { upsertUserProfile } from '@/infra/user-profile';
import { writeAudit } from '@/infra/audit';

export const dynamic = 'force-dynamic';

const PatchSchema = z.object({
  preferred_facility_id: z.string().max(64).nullable().optional(),
  preferred_contact: z.enum(['email', 'phone', 'none']).optional(),
  phone_e164: z.string().max(20).nullable().optional(),
  locale: z.string().max(32).optional(),
  timezone: z.string().max(64).optional(),
  theme_preference: z.enum(['light', 'dark', 'system']).optional(),
  notify_email: z.boolean().optional(),
  notify_sms: z.boolean().optional(),
});

/** Update app-local profile prefs (Postgres). Identity stays in Profile Service. */
export async function PATCH(req: Request) {
  const session = await decodeSession(parseCookie(req.headers.get('cookie'))[SESSION_COOKIE]);
  if (!session) {
    return NextResponse.json({ ok: false, error: 'unauthorized' }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'invalid_json' }, { status: 400 });
  }

  const parsed = PatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: 'validation', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const updated = await upsertUserProfile(session.person_id, d);

  await writeAudit({
    personId: session.person_id,
    action: 'profile.update',
    resource: 'user_profile',
    resourceId: session.person_id,
    after: d,
    userAgent: req.headers.get('user-agent'),
  });

  return NextResponse.json({
    ok: true,
    app_profile: updated,
    database: Boolean(process.env.DATABASE_URL),
  });
}

function parseCookie(header: string | null): Record<string, string> {
  if (!header) return {};
  return Object.fromEntries(
    header.split(';').map((p) => {
      const [k, ...rest] = p.trim().split('=');
      return [k, decodeURIComponent(rest.join('=') ?? '')];
    })
  );
}
