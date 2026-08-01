/**
 * Persist Plaid liability due dates as calendar_items (deadline / debt).
 * Idempotent on (person_id, source='plaid_liability', source_id=account_id).
 */

import { sql } from '@/lib/db';
import {
  draftsFromLiabilities,
  type LiabilityDueDraft,
} from './liabilities-drafts';

export { draftsFromLiabilities, type LiabilityDueDraft };

export async function upsertLiabilityCalendarItems(
  personId: string,
  drafts: LiabilityDueDraft[],
  institutionName?: string | null,
): Promise<number> {
  let n = 0;
  for (const d of drafts) {
    const dueAt = `${d.dueOn}T23:59:00.000Z`;
    const title = institutionName
      ? `${d.title} (${institutionName})`.slice(0, 80)
      : d.title;
    const description =
      d.aprAnnual != null
        ? `APR ${d.aprAnnual}% · min/next payment`
        : 'Plaid liability due date';
    const tags = ['calendar', 'debt', 'plaid', d.kind];
    const metaJson = JSON.stringify({
      plaid_kind: d.kind,
      apr_annual: d.aprAnnual,
      source: 'plaid_liability',
    });

    const updated = await sql`
      UPDATE calendar_items SET
        title = ${title},
        description = ${description},
        due_at = ${dueAt},
        amount_cents = ${d.amountCents},
        metadata = ${metaJson}::jsonb,
        updated_at = NOW()
      WHERE person_id = ${personId}::uuid
        AND source = 'plaid_liability'
        AND source_id = ${d.accountId}
      RETURNING id
    `;
    if (!updated.length) {
      await sql`
        INSERT INTO calendar_items (
          person_id, type, title, description, due_at, all_day, status, priority,
          source, source_id, tags, amount_cents, direction, metadata
        ) VALUES (
          ${personId}::uuid,
          'deadline',
          ${title},
          ${description},
          ${dueAt},
          TRUE,
          'pending',
          2,
          'plaid_liability',
          ${d.accountId},
          ${tags},
          ${d.amountCents},
          'debt',
          ${metaJson}::jsonb
        )
      `;
    }
    n += 1;
  }
  return n;
}
