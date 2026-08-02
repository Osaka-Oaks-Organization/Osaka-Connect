import { sql } from '@/lib/db';
import { plaidEnvName } from './config';
import { decryptAccessToken, encryptAccessToken } from './crypto';

export type PlaidItemRow = {
  id: string;
  person_id: string;
  item_id: string;
  access_token_enc: string;
  institution_id: string | null;
  institution_name: string | null;
  environment: string;
  products: string[];
  cursor: string | null;
  status: string;
  error_code: string | null;
  error_message: string | null;
  last_synced_at: string | null;
  created_at: string;
  updated_at: string;
};

export type PlaidAccountRow = {
  id: string;
  plaid_item_id: string;
  account_id: string;
  name: string | null;
  official_name: string | null;
  mask: string | null;
  type: string | null;
  subtype: string | null;
};

export type PlaidItemPublic = Omit<PlaidItemRow, 'access_token_enc'> & {
  has_token: true;
};

export function toPublicItem(row: PlaidItemRow): PlaidItemPublic {
  const { access_token_enc: _, ...rest } = row;
  return { ...rest, has_token: true };
}

export async function listPlaidItems(personId: string): Promise<PlaidItemPublic[]> {
  const env = plaidEnvName();
  const rows = await sql<PlaidItemRow[]>`
    SELECT * FROM plaid_items
    WHERE person_id = ${personId} AND environment = ${env}
    ORDER BY created_at DESC
  `;
  return rows.map(toPublicItem);
}

export async function getPlaidItemForPerson(
  personId: string,
  itemId: string,
): Promise<PlaidItemRow | null> {
  const env = plaidEnvName();
  const [row] = await sql<PlaidItemRow[]>`
    SELECT * FROM plaid_items
    WHERE person_id = ${personId}
      AND item_id = ${itemId}
      AND environment = ${env}
    LIMIT 1
  `;
  return row ?? null;
}

export async function getPlaidItemByItemId(itemId: string): Promise<PlaidItemRow | null> {
  const [row] = await sql<PlaidItemRow[]>`
    SELECT * FROM plaid_items WHERE item_id = ${itemId} LIMIT 1
  `;
  return row ?? null;
}

/**
 * Persist encrypted access_token FIRST (Trial plan: lost tokens burn Item slots forever).
 */
export async function upsertPlaidItem(input: {
  personId: string;
  itemId: string;
  accessToken: string;
  institutionId?: string | null;
  institutionName?: string | null;
  products?: string[];
}): Promise<PlaidItemRow> {
  const enc = encryptAccessToken(input.accessToken);
  const products = input.products ?? [];
  const environment = plaidEnvName();
  const [row] = await sql<PlaidItemRow[]>`
    INSERT INTO plaid_items (
      person_id, item_id, access_token_enc, institution_id, institution_name,
      environment, products, status, error_code, error_message, updated_at
    ) VALUES (
      ${input.personId}::uuid,
      ${input.itemId},
      ${enc},
      ${input.institutionId ?? null},
      ${input.institutionName ?? null},
      ${environment},
      ${products},
      'good',
      NULL,
      NULL,
      NOW()
    )
    ON CONFLICT (item_id) DO UPDATE SET
      access_token_enc = EXCLUDED.access_token_enc,
      institution_id = COALESCE(EXCLUDED.institution_id, plaid_items.institution_id),
      institution_name = COALESCE(EXCLUDED.institution_name, plaid_items.institution_name),
      environment = EXCLUDED.environment,
      products = CASE
        WHEN cardinality(EXCLUDED.products) > 0 THEN EXCLUDED.products
        ELSE plaid_items.products
      END,
      status = 'good',
      error_code = NULL,
      error_message = NULL,
      updated_at = NOW()
    RETURNING *
  `;
  return row;
}

export async function upsertPlaidAccounts(
  plaidItemId: string,
  accounts: Array<{
    account_id: string;
    name?: string | null;
    official_name?: string | null;
    mask?: string | null;
    type?: string | null;
    subtype?: string | null;
  }>,
): Promise<number> {
  let n = 0;
  for (const a of accounts) {
    await sql`
      INSERT INTO plaid_accounts (
        plaid_item_id, account_id, name, official_name, mask, type, subtype, updated_at
      ) VALUES (
        ${plaidItemId}::uuid,
        ${a.account_id},
        ${a.name ?? null},
        ${a.official_name ?? null},
        ${a.mask ?? null},
        ${a.type ?? null},
        ${a.subtype ?? null},
        NOW()
      )
      ON CONFLICT (account_id) DO UPDATE SET
        name = EXCLUDED.name,
        official_name = EXCLUDED.official_name,
        mask = EXCLUDED.mask,
        type = EXCLUDED.type,
        subtype = EXCLUDED.subtype,
        plaid_item_id = EXCLUDED.plaid_item_id,
        updated_at = NOW()
    `;
    n += 1;
  }
  return n;
}

export async function listPlaidAccounts(
  personId: string,
  itemId: string,
): Promise<PlaidAccountRow[]> {
  return sql<PlaidAccountRow[]>`
    SELECT a.*
    FROM plaid_accounts a
    JOIN plaid_items i ON i.id = a.plaid_item_id
    WHERE i.person_id = ${personId} AND i.item_id = ${itemId}
    ORDER BY a.name NULLS LAST
  `;
}

export function accessTokenFromRow(row: PlaidItemRow): string {
  return decryptAccessToken(row.access_token_enc);
}

export async function updatePlaidCursor(itemId: string, cursor: string | null) {
  await sql`
    UPDATE plaid_items
    SET cursor = ${cursor}, last_synced_at = NOW(), updated_at = NOW()
    WHERE item_id = ${itemId}
  `;
}

type SyncedTransaction = {
  transaction_id: string;
  account_id: string;
  name: string;
  merchant_name?: string | null;
  amount: number;
  iso_currency_code?: string | null;
  date: string;
  authorized_date?: string | null;
  pending: boolean;
  personal_finance_category?: unknown;
};

/** Persist a complete Transactions Sync page before its cursor is committed. */
export async function applyPlaidTransactionUpdates(
  plaidItemId: string,
  added: SyncedTransaction[],
  modified: SyncedTransaction[],
  removed: Array<{ transaction_id: string }>,
): Promise<void> {
  for (const transaction of [...added, ...modified]) {
    await sql`
      INSERT INTO plaid_transactions (
        plaid_item_id, transaction_id, account_id, name, merchant_name, amount,
        iso_currency_code, transaction_date, authorized_date, pending,
        personal_finance_category, raw, updated_at
      ) VALUES (
        ${plaidItemId}::uuid,
        ${transaction.transaction_id},
        ${transaction.account_id},
        ${transaction.name},
        ${transaction.merchant_name ?? null},
        ${transaction.amount},
        ${transaction.iso_currency_code ?? null},
        ${transaction.date}::date,
        ${transaction.authorized_date ?? null}::date,
        ${transaction.pending},
        ${JSON.stringify(transaction.personal_finance_category ?? null)}::jsonb,
        ${JSON.stringify(transaction)}::jsonb,
        NOW()
      )
      ON CONFLICT (transaction_id) DO UPDATE SET
        account_id = EXCLUDED.account_id,
        name = EXCLUDED.name,
        merchant_name = EXCLUDED.merchant_name,
        amount = EXCLUDED.amount,
        iso_currency_code = EXCLUDED.iso_currency_code,
        transaction_date = EXCLUDED.transaction_date,
        authorized_date = EXCLUDED.authorized_date,
        pending = EXCLUDED.pending,
        personal_finance_category = EXCLUDED.personal_finance_category,
        raw = EXCLUDED.raw,
        updated_at = NOW()
    `;
  }
  for (const transaction of removed) {
    await sql`
      DELETE FROM plaid_transactions
      WHERE plaid_item_id = ${plaidItemId}::uuid
        AND transaction_id = ${transaction.transaction_id}
    `;
  }
}

export type PlaidTransactionView = {
  transaction_id: string;
  account_id: string;
  item_id: string;
  name: string;
  merchant_name: string | null;
  amount: string;
  iso_currency_code: string | null;
  transaction_date: string;
  authorized_date: string | null;
  pending: boolean;
  personal_finance_category: { primary?: string; detailed?: string } | null;
  account_name: string | null;
  account_official_name: string | null;
  account_mask: string | null;
  account_type: string | null;
  institution_name: string | null;
  location: Record<string, unknown> | null;
  website: string | null;
  user_category: string | null;
  user_labels: string[];
};

export async function listPlaidTransactions(
  personId: string,
  limit = 500,
): Promise<PlaidTransactionView[]> {
  const env = plaidEnvName();
  const capped = Math.max(1, Math.min(limit, 1000));
  return sql<PlaidTransactionView[]>`
    SELECT
      t.transaction_id,
      t.account_id,
      i.item_id,
      t.name,
      t.merchant_name,
      t.amount,
      t.iso_currency_code,
      t.transaction_date::text AS transaction_date,
      t.authorized_date::text AS authorized_date,
      t.pending,
      t.personal_finance_category,
      a.name AS account_name,
      a.official_name AS account_official_name,
      a.mask AS account_mask,
      a.subtype AS account_type,
      i.institution_name,
      t.raw->'location' AS location,
      NULLIF(t.raw->>'website', '') AS website,
      NULLIF(t.raw->'_ledgerlens'->>'category', '') AS user_category,
      COALESCE(ARRAY(SELECT jsonb_array_elements_text(COALESCE(t.raw->'_ledgerlens'->'labels', '[]'::jsonb))), '{}') AS user_labels
    FROM plaid_transactions t
    JOIN plaid_items i ON i.id = t.plaid_item_id
    LEFT JOIN plaid_accounts a ON a.plaid_item_id = t.plaid_item_id
      AND a.account_id = t.account_id
    WHERE i.person_id = ${personId} AND i.environment = ${env}
    ORDER BY t.transaction_date DESC, t.created_at DESC
    LIMIT ${capped}
  `;
}

export async function labelPlaidTransaction(
  personId: string,
  transactionId: string,
  category: string,
  labels: string[],
) {
  const rows = await sql<{ transaction_id: string }[]>`
    UPDATE plaid_transactions t SET raw = jsonb_set(
      COALESCE(t.raw, '{}'::jsonb), '{_ledgerlens}',
      ${JSON.stringify({ category, labels })}::jsonb, true
    ), updated_at = NOW()
    WHERE t.transaction_id = ${transactionId}
      AND EXISTS (SELECT 1 FROM plaid_items i WHERE i.id = t.plaid_item_id AND i.person_id = ${personId})
    RETURNING t.transaction_id
  `;
  return rows.length > 0;
}

export async function markPlaidItemError(
  itemId: string,
  status: string,
  errorCode?: string | null,
  errorMessage?: string | null,
) {
  await sql`
    UPDATE plaid_items SET
      status = ${status},
      error_code = ${errorCode ?? null},
      error_message = ${errorMessage ?? null},
      updated_at = NOW()
    WHERE item_id = ${itemId}
  `;
}

export async function deletePlaidItem(personId: string, itemId: string): Promise<boolean> {
  const rows = await sql`
    DELETE FROM plaid_items
    WHERE person_id = ${personId} AND item_id = ${itemId}
    RETURNING id
  `;
  return rows.length > 0;
}
