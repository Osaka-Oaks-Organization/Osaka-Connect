import { sql } from '@/lib/db';
import { decryptAccessToken, encryptAccessToken } from './crypto';

export type PlaidItemRow = {
  id: string;
  person_id: string;
  item_id: string;
  access_token_enc: string;
  institution_id: string | null;
  institution_name: string | null;
  products: string[];
  cursor: string | null;
  status: string;
  error_code: string | null;
  error_message: string | null;
  created_at: string;
  updated_at: string;
};

export type PlaidItemPublic = Omit<PlaidItemRow, 'access_token_enc'> & {
  has_token: true;
};

export function toPublicItem(row: PlaidItemRow): PlaidItemPublic {
  const { access_token_enc: _, ...rest } = row;
  return { ...rest, has_token: true };
}

export async function listPlaidItems(personId: string): Promise<PlaidItemPublic[]> {
  const rows = await sql<PlaidItemRow[]>`
    SELECT * FROM plaid_items
    WHERE person_id = ${personId}
    ORDER BY created_at DESC
  `;
  return rows.map(toPublicItem);
}

export async function getPlaidItemForPerson(
  personId: string,
  itemId: string,
): Promise<PlaidItemRow | null> {
  const [row] = await sql<PlaidItemRow[]>`
    SELECT * FROM plaid_items
    WHERE person_id = ${personId} AND item_id = ${itemId}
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

export async function upsertPlaidItem(input: {
  personId: string;
  itemId: string;
  accessToken: string;
  institutionId?: string | null;
  institutionName?: string | null;
  products?: string[];
}): Promise<PlaidItemPublic> {
  const enc = encryptAccessToken(input.accessToken);
  const products = input.products ?? [];
  const [row] = await sql<PlaidItemRow[]>`
    INSERT INTO plaid_items (
      person_id, item_id, access_token_enc, institution_id, institution_name,
      products, status, error_code, error_message, updated_at
    ) VALUES (
      ${input.personId}::uuid,
      ${input.itemId},
      ${enc},
      ${input.institutionId ?? null},
      ${input.institutionName ?? null},
      ${products},
      'active',
      NULL,
      NULL,
      NOW()
    )
    ON CONFLICT (item_id) DO UPDATE SET
      access_token_enc = EXCLUDED.access_token_enc,
      institution_id = COALESCE(EXCLUDED.institution_id, plaid_items.institution_id),
      institution_name = COALESCE(EXCLUDED.institution_name, plaid_items.institution_name),
      products = CASE
        WHEN cardinality(EXCLUDED.products) > 0 THEN EXCLUDED.products
        ELSE plaid_items.products
      END,
      status = 'active',
      error_code = NULL,
      error_message = NULL,
      updated_at = NOW()
    RETURNING *
  `;
  return toPublicItem(row);
}

export function accessTokenFromRow(row: PlaidItemRow): string {
  return decryptAccessToken(row.access_token_enc);
}

export async function updatePlaidCursor(itemId: string, cursor: string | null) {
  await sql`
    UPDATE plaid_items
    SET cursor = ${cursor}, updated_at = NOW()
    WHERE item_id = ${itemId}
  `;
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
