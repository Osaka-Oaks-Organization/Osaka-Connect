import { Prisma } from '@prisma/client';
import { getPrisma } from './db';

export type AuditInput = {
  personId?: string | null;
  orgId?: string | null;
  action: string;
  resource: string;
  resourceId?: string | null;
  before?: unknown;
  after?: unknown;
  ipAddress?: string | null;
  userAgent?: string | null;
  correlationId?: string | null;
  metadata?: Record<string, unknown>;
};

function asJson(value: unknown): Prisma.InputJsonValue | undefined {
  if (value === undefined) return undefined;
  return value as Prisma.InputJsonValue;
}

/** Best-effort audit write — never throws to callers. */
export async function writeAudit(input: AuditInput): Promise<void> {
  const db = getPrisma();
  if (!db) return;
  try {
    await db.auditLog.create({
      data: {
        personId: input.personId ?? undefined,
        orgId: input.orgId ?? undefined,
        action: input.action,
        resource: input.resource,
        resourceId: input.resourceId ?? undefined,
        before: asJson(input.before),
        after: asJson(input.after),
        ipAddress: input.ipAddress ?? undefined,
        userAgent: input.userAgent ?? undefined,
        correlationId: input.correlationId ?? undefined,
        metadata: asJson(input.metadata ?? {}) ?? {},
      },
    });
  } catch {
    // Swallow — audit must not break request path
  }
}
