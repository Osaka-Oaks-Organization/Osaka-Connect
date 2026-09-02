import { sql } from './db';
import { isMissingColumn, listTransactions } from './pf-db';
import { localIsoDate } from '@/domain/insights/cents';
import { merchantNorm } from '@/domain/pf/merchant';
import { assertBalanced, type JournalLineInput } from '@/domain/books/journal';

export async function refreshMerchantNorm(personId: string) {
  const txns = await listTransactions(personId, 800);
  for (const t of txns) {
    const norm = merchantNorm(t.merchant_clean || t.merchant_raw || '');
    try {
      await sql`
        UPDATE pf_transactions
        SET merchant_norm = ${norm}
        WHERE id = ${t.id} AND person_id = ${personId}
      `;
    } catch (err) {
      if (isMissingColumn(err)) return;
      throw err;
    }
  }
}

export async function refreshDetectedSubscriptions(personId: string) {
  const { detectAndStoreSubscriptions } = await import('./pf-subscriptions');
  const result = await detectAndStoreSubscriptions(personId);
  return {
    detected: result.subscriptions,
    missingSchema: Boolean(result.missingSchema),
  };
}

export async function postJournal(input: {
  personId: string;
  occurredAt: string;
  source: string;
  sourceRef?: string | null;
  memo?: string | null;
  lines: JournalLineInput[];
}) {
  assertBalanced(input.lines);
  const linesJson = JSON.stringify(
    input.lines.map((l) => ({ account_code: l.accountCode, amount_cents: l.amountCents })),
  );
  const rows = await sql`
    SELECT books_post(
      ${input.personId}::uuid,
      ${input.occurredAt}::timestamptz,
      ${input.source},
      ${input.sourceRef ?? ''},
      ${input.memo ?? ''},
      ${linesJson}::jsonb
    ) AS id
  `;
  return String(rows[0]?.id);
}

export async function reserveProviderQuota(provider: string, units: number) {
  const month = `${localIsoDate().slice(0, 7)}-01`;
  const rows = await sql`
    SELECT books_reserve_quota(${provider}, ${month}::date, ${units}) AS used
  `;
  const used = rows[0]?.used;
  return used == null ? { ok: false as const } : { ok: true as const, usedUnits: Number(used) };
}
