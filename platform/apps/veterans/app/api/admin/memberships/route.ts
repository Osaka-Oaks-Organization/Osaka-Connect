import { NextResponse } from 'next/server';
import { getPrisma } from '@/infra/db';
import { SESSION_COOKIE, decodeSession } from '@/infra/session';
import { can, normalizeRoles } from '@/lib/rbac';

export const dynamic = 'force-dynamic';

function parseCookie(header: string | null): Record<string, string> {
  if (!header) return {};
  return Object.fromEntries(
    header.split(';').map((p) => {
      const [k, ...rest] = p.trim().split('=');
      return [k, decodeURIComponent(rest.join('=') ?? '')];
    })
  );
}

/** List app memberships — admin only. */
export async function GET(req: Request) {
  const session = await decodeSession(parseCookie(req.headers.get('cookie'))[SESSION_COOKIE]);
  const roles = normalizeRoles(session?.roles);
  if (!session || !can(roles, 'access:admin')) {
    return NextResponse.json({ ok: false, error: 'Forbidden' }, { status: 403 });
  }

  const db = getPrisma();
  if (!db) {
    return NextResponse.json({
      ok: true,
      memberships: [],
      notice: 'DATABASE_URL unset — membership table unavailable',
    });
  }

  const memberships = await db.appMembership.findMany({
    orderBy: { updatedAt: 'desc' },
    take: 200,
    include: { org: { select: { name: true, slug: true } } },
  });

  return NextResponse.json({
    ok: true,
    memberships: memberships.map((m) => ({
      id: m.id,
      person_id: m.personId,
      email: m.email,
      display_name: m.displayName,
      roles: m.roles,
      org: m.org ? { name: m.org.name, slug: m.org.slug } : null,
      updated_at: m.updatedAt.toISOString(),
    })),
  });
}
