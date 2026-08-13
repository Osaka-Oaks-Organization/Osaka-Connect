import { NextResponse } from 'next/server';
import { resolveAfterFederalLogin } from '@/ports/profile';
import { upsertMembership } from '@/infra/membership';
import { SESSION_COOKIE, encodeSession, sessionCookieOptions } from '@/infra/session';
import { normalizeRoles, type AppRole } from '@/lib/rbac';
import type { AppRole as OktaRole } from '@/lib/auth-okta';

export const dynamic = 'force-dynamic';

/**
 * Local full-stack login without real IdP credentials.
 * Opt-in via ALLOW_DEV_AUTH=true (works in Docker even when NODE_ENV=production).
 * Never set ALLOW_DEV_AUTH in real cloud production.
 */
export async function GET(req: Request) {
  if (process.env.ALLOW_DEV_AUTH !== 'true') {
    return NextResponse.json(
      { ok: false, error: 'Dev auth disabled. Set ALLOW_DEV_AUTH=true for local stack.' },
      { status: 403 }
    );
  }

  const url = new URL(req.url);
  const plane = url.searchParams.get('plane') === 'workforce' ? 'workforce' : 'citizen';
  const roleParam = (url.searchParams.get('role') ?? 'user') as AppRole;
  const roles = normalizeRoles([roleParam]) as OktaRole[];
  const idp =
    plane === 'workforce'
      ? 'okta'
      : url.searchParams.get('idp') === 'id_me'
        ? 'id_me'
        : 'login_gov';
  const sub = url.searchParams.get('sub') ?? `dev-${idp}-${Date.now()}`;

  try {
    const profile = await resolveAfterFederalLogin({
      idp,
      external_sub: sub,
      assurance_level: plane === 'workforce' ? 'IAL1' : 'IAL2',
      aal: plane === 'workforce' ? 'AAL1' : 'AAL2',
      verified_email: plane === 'workforce' ? 'dev.staff@example.com' : 'dev.veteran@example.com',
      given_name: 'Dev',
      family_name: plane === 'workforce' ? 'Staff' : 'Veteran',
      display_name: plane === 'workforce' ? `Dev ${roles.join('+')}` : 'Dev Veteran',
      allow_standalone_consumer: plane === 'workforce',
    });

    await upsertMembership({
      personId: profile.person_id,
      roles,
      email: profile.active_link ? undefined : undefined,
      displayName: profile.display_name,
    });

    const token = await encodeSession({
      person_id: profile.person_id,
      idp,
      plane,
      assurance_level: plane === 'workforce' ? 'IAL1' : 'IAL2',
      aal: plane === 'workforce' ? 'AAL1' : 'AAL2',
      display_name: profile.display_name,
      verified_email: plane === 'workforce' ? 'dev.staff@example.com' : 'dev.veteran@example.com',
      roles,
    });

    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3003';
    const dest =
      roles.includes('admin') || roles.includes('staff')
        ? `${appUrl}/staff`
        : `${appUrl}/dashboard`;
    const res = NextResponse.redirect(dest);
    res.cookies.set(SESSION_COOKIE, token, sessionCookieOptions());
    return res;
  } catch (e) {
    return NextResponse.json(
      {
        ok: false,
        error: e instanceof Error ? e.message : String(e),
        hint: 'Is Profile Service running on PROFILE_SERVICE_URL?',
      },
      { status: 502 }
    );
  }
}
