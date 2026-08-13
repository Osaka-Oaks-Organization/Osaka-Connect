import type { AppRole } from '@/lib/auth-okta';
import { getPrisma } from './db';

const APP_ID = 'veteransconnect';

/** Upsert app membership in Neon (no-op if DATABASE_URL unset). */
export async function upsertMembership(input: {
  personId: string;
  roles: AppRole[];
  email?: string | null;
  displayName?: string | null;
  orgId?: string | null;
}) {
  const db = getPrisma();
  if (!db) return null;
  return db.appMembership.upsert({
    where: {
      personId_appId: { personId: input.personId, appId: APP_ID },
    },
    create: {
      personId: input.personId,
      appId: APP_ID,
      roles: input.roles,
      email: input.email ?? undefined,
      displayName: input.displayName ?? undefined,
      orgId: input.orgId ?? undefined,
    },
    update: {
      roles: input.roles,
      email: input.email ?? undefined,
      displayName: input.displayName ?? undefined,
      ...(input.orgId !== undefined ? { orgId: input.orgId } : {}),
    },
  });
}

export async function getMembership(personId: string) {
  const db = getPrisma();
  if (!db) return null;
  return db.appMembership.findUnique({
    where: { personId_appId: { personId, appId: APP_ID } },
    include: { org: true },
  });
}

export async function listMemberships(limit = 50) {
  const db = getPrisma();
  if (!db) return [];
  return db.appMembership.findMany({
    take: limit,
    orderBy: { updatedAt: 'desc' },
    include: { org: true },
  });
}
