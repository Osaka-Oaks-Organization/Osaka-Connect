/**
 * Map Plaid /liabilities/get rows → calendar_items (deadline / debt).
 * Idempotent on (person_id, source='plaid_liability', source_id=account_id).
 */

import { sql } from '@/lib/db';

export type LiabilityDueDraft = {
  accountId: string;
  title: string;
  dueOn: string; // YYYY-MM-DD
  amountCents: number | null;
  aprAnnual: number | null;
  kind: 'credit' | 'student' | 'mortgage' | 'other';
};

type LiabilitiesPayload = {
  credit?: Array<{
    account_id?: string | null;
    last_payment_amount?: number | null;
    last_statement_balance?: number | null;
    minimum_payment_amount?: number | null;
    next_payment_due_date?: string | null;
    aprs?: Array<{ apr_percentage?: number | null; apr_type?: string | null }>;
  }>;
  student?: Array<{
    account_id?: string | null;
    minimum_payment_amount?: number | null;
    next_payment_due_date?: string | null;
    interest_rate_percentage?: number | null;
  }>;
  mortgage?: Array<{
    account_id?: string | null;
    next_monthly_payment?: number | null;
    next_payment_due_date?: string | null;
    interest_rate?: { percentage?: number | null } | null;
  }>;
};

type AccountMeta = {
  account_id: string;
  name?: string | null;
  official_name?: string | null;
  mask?: string | null;
  subtype?: string | null;
};

function dollarsToCents(n: number | null | undefined): number | null {
  if (n == null || !Number.isFinite(n)) return null;
  return Math.round(Math.abs(n) * 100);
}

function titleFor(account: AccountMeta | undefined, kind: string, accountId: string): string {
  const base =
    account?.official_name?.trim() ||
    account?.name?.trim() ||
    `${kind} account`;
  const mask = account?.mask ? ` ···${account.mask}` : '';
  return `${base}${mask}`.slice(0, 80) || accountId.slice(0, 12);
}

/** Flatten Plaid liabilities + account names into due-date drafts. */
export function draftsFromLiabilities(
  liabilities: LiabilitiesPayload,
  accounts: AccountMeta[],
): LiabilityDueDraft[] {
  const byId = new Map(accounts.map((a) => [a.account_id, a]));
  const out: LiabilityDueDraft[] = [];

  for (const c of liabilities.credit ?? []) {
    if (!c.account_id || !c.next_payment_due_date) continue;
    const apr =
      c.aprs?.find((a) => a.apr_type === 'purchase_apr')?.apr_percentage ??
      c.aprs?.[0]?.apr_percentage ??
      null;
    out.push({
      accountId: c.account_id,
      title: titleFor(byId.get(c.account_id), 'Credit', c.account_id),
      dueOn: c.next_payment_due_date.slice(0, 10),
      amountCents: dollarsToCents(c.minimum_payment_amount),
      aprAnnual: apr,
      kind: 'credit',
    });
  }

  for (const s of liabilities.student ?? []) {
    if (!s.account_id || !s.next_payment_due_date) continue;
    out.push({
      accountId: s.account_id,
      title: titleFor(byId.get(s.account_id), 'Student loan', s.account_id),
      dueOn: s.next_payment_due_date.slice(0, 10),
      amountCents: dollarsToCents(s.minimum_payment_amount),
      aprAnnual: s.interest_rate_percentage ?? null,
      kind: 'student',
    });
  }

  for (const m of liabilities.mortgage ?? []) {
    if (!m.account_id || !m.next_payment_due_date) continue;
    out.push({
      accountId: m.account_id,
      title: titleFor(byId.get(m.account_id), 'Mortgage', m.account_id),
      dueOn: m.next_payment_due_date.slice(0, 10),
      amountCents: dollarsToCents(m.next_monthly_payment),
      aprAnnual: m.interest_rate?.percentage ?? null,
      kind: 'mortgage',
    });
  }

  return out;
}

/** Upsert deadline rows; unique on (person_id, source, source_id). */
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
    const meta = {
      plaid_kind: d.kind,
      apr_annual: d.aprAnnual,
      source: 'plaid_liability',
    };
    const description =
      d.aprAnnual != null
        ? `APR ${d.aprAnnual}% · min/next payment`
        : 'Plaid liability due date';
    const tags = ['calendar', 'debt', 'plaid', d.kind];
    const metaJson = JSON.stringify(meta);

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
