import { NextResponse } from 'next/server';
import { createLedgerEntry, getLedgerEntries } from '@/lib/db';
import { requirePersonId } from '@/lib/plaid/session';
import { listPlaidItems, listPlaidTransactions } from '@/lib/plaid/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST — import synced Plaid transactions into the person ledger.
 * Dedupes on metadata.plaidTransactionId. Call /transactions/sync first.
 */
export async function POST(req: Request) {
  const personId = await requirePersonId();
  if (!personId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let limit = 200;
  try {
    const body = (await req.json().catch(() => ({}))) as { limit?: number };
    if (body.limit) limit = body.limit;
  } catch {
    /* empty body ok */
  }

  const items = await listPlaidItems(personId);
  if (!items.length) {
    return NextResponse.json({
      ok: false,
      error: 'No linked bank. Open Banks and connect with Plaid first.',
      imported: 0,
      skipped: 0,
    });
  }

  const existing = await getLedgerEntries(personId);
  const seen = new Set(
    existing
      .map((e) => {
        const meta = (e.metadata ?? {}) as Record<string, unknown>;
        return typeof meta.plaidTransactionId === 'string'
          ? meta.plaidTransactionId
          : null;
      })
      .filter(Boolean) as string[],
  );

  const rows = await listPlaidTransactions(personId, limit);
  let imported = 0;
  let skipped = 0;

  for (const r of rows) {
    if (seen.has(r.transaction_id)) {
      skipped += 1;
      continue;
    }
    const amount = Number(r.amount);
    const flow = amount < 0 ? 'income' : 'expense';
    const pfc = r.personal_finance_category as
      | { primary?: string; detailed?: string }
      | null;
    const merchant = r.merchant_name ?? r.name;
    const cardName = r.account_official_name ?? r.account_name;
    const label = [merchant, cardName].filter(Boolean).join(' · ').slice(0, 80);

    await createLedgerEntry(personId, {
      flow,
      label: label || r.name,
      category: pfc?.primary?.toLowerCase() ?? flow,
      amount: Math.abs(amount),
      date: r.transaction_date.slice(0, 10),
      source: 'import',
      metadata: {
        frequency: 'monthly',
        tags: ['plaid', 'import', flow],
        plaidTransactionId: r.transaction_id,
        merchant,
        company: r.institution_name,
        institution: r.institution_name,
        cardName,
        cardLast4: r.account_mask,
        accountName: r.account_name,
        officialName: r.account_official_name,
        mask: r.account_mask,
        accountSubtype: r.account_subtype,
        authorizedDate: r.authorized_date,
        pending: r.pending,
        plaidCategory: pfc?.primary ?? null,
        categoryDetailed: pfc?.detailed ?? null,
        currency: r.iso_currency_code ?? 'USD',
        itemId: r.item_id,
        accountId: r.account_id,
        displayMode: 'transaction',
      },
    });
    seen.add(r.transaction_id);
    imported += 1;
  }

  return NextResponse.json({
    ok: true,
    imported,
    skipped,
    linkedItems: items.length,
    message:
      imported === 0 && skipped === 0
        ? 'No Plaid transactions stored yet. Sync from Banks first.'
        : `Imported ${imported}, skipped ${skipped} duplicates.`,
  });
}
