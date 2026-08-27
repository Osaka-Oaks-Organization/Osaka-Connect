import type { ProfileResponse } from '@platform/profile-client';
import { getProfileClient } from '@/infra/profile';
import { sql } from '@/lib/db';

export type DemoIdentity = {
  id: string;
  email: string;
  name: string;
  givenName: string;
  familyName: string;
  roles: string[];
};

export function normalizeRoles(roles: string[]): string[] {
  const out = new Set(roles.filter(Boolean));
  if (out.has('system-admin')) out.add('admin');
  if (out.size === 0) out.add('user');
  return [...out];
}

export async function resolveDemoPerson(demo: DemoIdentity): Promise<ProfileResponse> {
  const client = getProfileClient();
  return client.resolve({
    idp: 'firebase',
    external_sub: demo.id,
    assurance_level: 'IAL1',
    aal: 'AAL1',
    verified_email: demo.email,
    given_name: demo.givenName,
    family_name: demo.familyName,
    display_name: demo.name,
    allow_standalone_consumer: true,
  });
}

/** Best-effort local grant. Profile Service is the identity source of truth. */
export async function upsertLedgerGrant(personId: string, roles: string[]): Promise<void> {
  try {
    const existing = await sql`
      SELECT grant_id AS id, roles FROM app_grant
      WHERE person_id = ${personId}
      AND app_id = 'ledgerlens'
      AND org_id IS NULL
    `;
    if (existing.length === 0) {
      await sql`
        INSERT INTO app_grant (person_id, app_id, roles)
        VALUES (${personId}, 'ledgerlens', ${roles})
      `;
      return;
    }
    const merged = [...new Set([...(existing[0].roles as string[]), ...roles])];
    await sql`
      UPDATE app_grant SET roles = ${merged} WHERE grant_id = ${existing[0].id}
    `;
  } catch {
    try {
      const existing = await sql`
        SELECT id, roles FROM app_grant
        WHERE person_id = ${personId}
        AND app_id = 'ledgerlens'
        AND org_id IS NULL
      `;
      if (existing.length === 0) {
        await sql`
          INSERT INTO app_grant (person_id, app_id, roles)
          VALUES (${personId}, 'ledgerlens', ${roles})
        `;
        return;
      }
      const merged = [...new Set([...(existing[0].roles as string[]), ...roles])];
      await sql`
        UPDATE app_grant SET roles = ${merged} WHERE id = ${existing[0].id}
      `;
    } catch (error) {
      console.warn('[Auth] app_grant upsert skipped:', error);
    }
  }
}
