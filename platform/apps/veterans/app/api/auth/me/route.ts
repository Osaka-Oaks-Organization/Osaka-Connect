import { NextResponse } from 'next/server';
import { getProfileClient } from '@/infra/profile';
import { SESSION_COOKIE, decodeSession } from '@/infra/session';
import { getMembership } from '@/infra/membership';
import { getUserProfile } from '@/infra/user-profile';
import { canAccessConfirmedVeteranActions } from '@/ports/profile';
import { can, highestRole, normalizeRoles } from '@/lib/rbac';

export const dynamic = 'force-dynamic';

/** Current session + Profile Service + Neon membership/prefs + RBAC. */
export async function GET(req: Request) {
  const session = await decodeSession(parseCookie(req.headers.get('cookie'))[SESSION_COOKIE]);
  if (!session) {
    return NextResponse.json({ ok: false, authenticated: false }, { status: 401 });
  }

  const [membership, appProfile] = await Promise.all([
    getMembership(session.person_id),
    getUserProfile(session.person_id),
  ]);

  const roles = normalizeRoles(session.roles);

  const base = {
    ok: true as const,
    authenticated: true as const,
    person_id: session.person_id,
    idp: session.idp,
    plane: session.plane,
    assurance_level: session.assurance_level,
    aal: session.aal,
    display_name: session.display_name,
    verified_email: session.verified_email,
    roles: session.roles,
    highest_role: highestRole(roles),
    rbac: {
      can_staff: can(roles, 'access:staff'),
      can_admin: can(roles, 'access:admin'),
    },
    membership: membership
      ? {
          id: membership.id,
          roles: membership.roles,
          org_id: membership.orgId,
          org_name: membership.org?.name ?? null,
          email: membership.email,
          display_name: membership.displayName,
          updated_at: membership.updatedAt,
        }
      : null,
    app_profile: {
      preferred_facility_id: appProfile.preferred_facility_id,
      preferred_contact: appProfile.preferred_contact,
      phone_e164: appProfile.phone_e164,
      locale: appProfile.locale,
      timezone: appProfile.timezone,
      theme_preference: appProfile.theme_preference,
      notify_email: appProfile.notify_email,
      notify_sms: appProfile.notify_sms,
      open_claim_draft_ids: appProfile.open_claim_draft_ids,
      updated_at: appProfile.updated_at,
    },
  };

  try {
    const profile = await getProfileClient().getProfile(session.person_id);
    return NextResponse.json({
      ...base,
      display_name: profile.display_name ?? session.display_name,
      can_confirmed_veteran_actions: canAccessConfirmedVeteranActions(profile),
      active_link: profile.active_link ?? null,
      grants: profile.grants,
      attributes: {
        given_name: profile.given_name,
        family_name: profile.family_name,
        locale: appProfile.locale ?? profile.locale,
        timezone: appProfile.timezone ?? profile.timezone,
        prefs: profile.prefs,
      },
    });
  } catch (e) {
    return NextResponse.json({
      ...base,
      profile_error: e instanceof Error ? e.message : String(e),
    });
  }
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
