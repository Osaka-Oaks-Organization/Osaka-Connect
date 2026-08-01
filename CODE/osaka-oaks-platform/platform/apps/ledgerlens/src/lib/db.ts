/**
 * Database client for LedgerLens
 * Uses Neon serverless driver for Vercel Edge compatibility
 */

import { neon } from '@neondatabase/serverless';

// Preserve the project's typed tagged-template call sites across Neon driver
// versions. Runtime behavior is still the native Neon query function.
type NeonSql = ReturnType<typeof neon>;
let neonSql: NeonSql | undefined;

function getNeonSql(): NeonSql {
  if (neonSql) return neonSql;
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString || !connectionString.startsWith('postgres')) {
    throw new Error('DATABASE_URL environment variable is not a valid Postgres URL');
  }
  neonSql = neon(connectionString);
  return neonSql;
}

interface TypedSql {
  <T extends Record<string, any>[] = Record<string, any>[]>(
    strings: TemplateStringsArray,
    ...params: any[]
  ): Promise<T>;
  query: NeonSql['query'];
  unsafe: NeonSql['unsafe'];
  transaction: NeonSql['transaction'];
}

export const sql = ((
  strings: TemplateStringsArray,
  ...params: any[]
) => getNeonSql()(strings, ...params)) as unknown as TypedSql;
sql.query = ((...args: Parameters<NeonSql['query']>) =>
  getNeonSql().query(...args)) as NeonSql['query'];
sql.unsafe = ((...args: Parameters<NeonSql['unsafe']>) =>
  getNeonSql().unsafe(...args)) as NeonSql['unsafe'];
sql.transaction = ((...args: Parameters<NeonSql['transaction']>) =>
  getNeonSql().transaction(...args)) as NeonSql['transaction'];

// ============================================================================
// TypeScript Types
// ============================================================================

export interface LedgerEntry {
  id: string;
  person_id: string;
  flow: 'income' | 'expense' | 'debt';
  label: string;
  category: string;
  amount: string; // Decimal as string from DB
  date: string;
  source: 'manual' | 'ocr' | 'import' | 'api';
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface LedgerActivity {
  id: string;
  person_id: string;
  kind: string;
  summary: string;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface Person {
  person_id: string;
  status: 'active' | 'suspended' | 'deleted';
  created_at: string;
  updated_at: string;
}

export interface Profile {
  person_id: string;
  display_name: string | null;
  given_name: string | null;
  family_name: string | null;
  locale: 'en' | 'ja' | 'es';
  timezone: string;
  avatar_uri: string | null;
  prefs: Record<string, unknown>;
  updated_at: string;
}

export interface AppGrant {
  grant_id: string;
  person_id: string;
  app_id: string;
  org_id: string | null;
  roles: string[];
  granted_at: string;
  updated_at: string;
}

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Set Row-Level Security context for current user
 * Call this at the start of every API route
 */
export async function setRLSContext(personId: string): Promise<void> {
  await sql`SELECT set_config('app.current_person_id', ${personId}, false)`;
}

/**
 * Check if user has specific role for an app
 */
export async function userHasRole(
  personId: string,
  appId: string,
  role: string
): Promise<boolean> {
  const result = await sql<{ has_role: boolean }[]>`
    SELECT EXISTS (
      SELECT 1 FROM app_grant
      WHERE person_id = ${personId}
        AND app_id = ${appId}
        AND ${role} = ANY(roles)
    ) as has_role
  `;
  return result[0]?.has_role ?? false;
}

/**
 * Get all roles for a user in an app
 */
export async function getUserRoles(
  personId: string,
  appId: string
): Promise<string[]> {
  const result = await sql<AppGrant[]>`
    SELECT roles FROM app_grant
    WHERE person_id = ${personId} AND app_id = ${appId}
  `;
  return result[0]?.roles ?? [];
}

/**
 * Check if user is admin
 */
export async function isAdmin(personId: string, appId: string = 'ledgerlens'): Promise<boolean> {
  return userHasRole(personId, appId, 'admin');
}

// ============================================================================
// Ledger Entry Queries
// ============================================================================

/**
 * Get all ledger entries for current user
 * Explicit person_id scoping is required for serverless pooled queries.
 */
export async function getLedgerEntries(personId: string): Promise<LedgerEntry[]> {
  return sql<LedgerEntry[]>`
    SELECT * FROM ledger_entries
    WHERE person_id = ${personId}
    ORDER BY date DESC, created_at DESC
    LIMIT 1000
  `;
}

/**
 * Get ledger entries filtered by date range
 */
export async function getLedgerEntriesByDateRange(
  personId: string,
  startDate: string,
  endDate: string
): Promise<LedgerEntry[]> {
  return sql<LedgerEntry[]>`
    SELECT * FROM ledger_entries 
    WHERE person_id = ${personId}
      AND date >= ${startDate} AND date <= ${endDate}
    ORDER BY date DESC
  `;
}

/**
 * Get ledger entries by flow type
 */
export async function getLedgerEntriesByFlow(
  personId: string,
  flow: 'income' | 'expense' | 'debt'
): Promise<LedgerEntry[]> {
  return sql<LedgerEntry[]>`
    SELECT * FROM ledger_entries 
    WHERE person_id = ${personId} AND flow = ${flow}
    ORDER BY date DESC
  `;
}

/**
 * Create a new ledger entry
 */
export async function createLedgerEntry(
  personId: string,
  entry: Omit<LedgerEntry, 'id' | 'person_id' | 'created_at' | 'updated_at'>
): Promise<LedgerEntry> {
  const [created] = await sql<LedgerEntry[]>`
    INSERT INTO ledger_entries (
      person_id, flow, label, category, amount, date, source, metadata
    ) VALUES (
      ${personId},
      ${entry.flow},
      ${entry.label},
      ${entry.category},
      ${entry.amount},
      ${entry.date},
      ${entry.source},
      ${JSON.stringify(entry.metadata)}
    )
    RETURNING *
  `;
  
  return created;
}

/**
 * Delete a ledger entry
 * Explicit person_id scoping ensures users can only delete their own entries.
 */
export async function deleteLedgerEntry(
  personId: string,
  entryId: string
): Promise<boolean> {
  const result = await sql`
    DELETE FROM ledger_entries 
    WHERE id = ${entryId} AND person_id = ${personId}
    RETURNING id
  `;
  
  return result.length > 0;
}

/**
 * Update a ledger entry
 */
export async function updateLedgerEntry(
  personId: string,
  entryId: string,
  updates: Partial<Omit<LedgerEntry, 'id' | 'person_id' | 'created_at' | 'updated_at'>>
): Promise<LedgerEntry | null> {
  if (Object.keys(updates).length === 0) {
    return null;
  }

  const [updated] = await sql<LedgerEntry[]>`
    UPDATE ledger_entries SET
      flow = CASE WHEN ${updates.flow !== undefined} THEN ${updates.flow ?? null} ELSE flow END,
      label = CASE WHEN ${updates.label !== undefined} THEN ${updates.label ?? null} ELSE label END,
      category = CASE WHEN ${updates.category !== undefined} THEN ${updates.category ?? null} ELSE category END,
      amount = CASE WHEN ${updates.amount !== undefined} THEN ${updates.amount ?? null} ELSE amount END,
      date = CASE WHEN ${updates.date !== undefined} THEN ${updates.date ?? null} ELSE date END,
      metadata = CASE WHEN ${updates.metadata !== undefined}
        THEN ${JSON.stringify(updates.metadata ?? {})}::jsonb ELSE metadata END
    WHERE id = ${entryId} AND person_id = ${personId}
    RETURNING *
  `;
  
  return updated || null;
}

// ============================================================================
// Activity Log Queries
// ============================================================================

/**
 * Get activity log for current user
 */
export async function getLedgerActivity(
  personId: string,
  limit: number = 200
): Promise<LedgerActivity[]> {
  return sql<LedgerActivity[]>`
    SELECT * FROM ledger_activity
    WHERE person_id = ${personId}
    ORDER BY created_at DESC
    LIMIT ${limit}
  `;
}

/**
 * Log an activity event
 */
export async function logActivity(
  personId: string,
  kind: string,
  summary: string,
  metadata: Record<string, unknown> = {}
): Promise<void> {
  await sql`
    INSERT INTO ledger_activity (person_id, kind, summary, metadata)
    VALUES (${personId}, ${kind}, ${summary}, ${JSON.stringify(metadata)})
  `;
}

/**
 * Clear all activity for user
 */
export async function clearActivity(personId: string): Promise<void> {
  await sql`DELETE FROM ledger_activity WHERE person_id = ${personId}`;
}

// ============================================================================
// Profile Queries
// ============================================================================

/**
 * Get user profile
 */
export async function getProfile(personId: string): Promise<Profile | null> {
  const [profile] = await sql<Profile[]>`
    SELECT * FROM profile WHERE person_id = ${personId}
  `;
  return profile || null;
}

/**
 * Update user profile
 */
export async function updateProfile(
  personId: string,
  updates: Partial<Omit<Profile, 'person_id' | 'updated_at'>>
): Promise<Profile | null> {
  if (Object.keys(updates).length === 0) {
    return null;
  }

  const [updated] = await sql<Profile[]>`
    UPDATE profile SET
      display_name = CASE WHEN ${updates.display_name !== undefined}
        THEN ${updates.display_name ?? null} ELSE display_name END,
      given_name = CASE WHEN ${updates.given_name !== undefined}
        THEN ${updates.given_name ?? null} ELSE given_name END,
      family_name = CASE WHEN ${updates.family_name !== undefined}
        THEN ${updates.family_name ?? null} ELSE family_name END,
      locale = CASE WHEN ${updates.locale !== undefined}
        THEN ${updates.locale ?? null} ELSE locale END,
      timezone = CASE WHEN ${updates.timezone !== undefined}
        THEN ${updates.timezone ?? null} ELSE timezone END,
      avatar_uri = CASE WHEN ${updates.avatar_uri !== undefined}
        THEN ${updates.avatar_uri ?? null} ELSE avatar_uri END,
      prefs = CASE WHEN ${updates.prefs !== undefined}
        THEN ${JSON.stringify(updates.prefs ?? {})}::jsonb ELSE prefs END
    WHERE person_id = ${personId}
    RETURNING *
  `;
  
  return updated || null;
}

// ============================================================================
// Aggregations
// ============================================================================

/**
 * Get total by flow type
 */
export async function getTotalByFlow(
  personId: string,
  flow: 'income' | 'expense' | 'debt'
): Promise<number> {
  const result = await sql<{ total: string | null }[]>`
    SELECT COALESCE(SUM(amount), 0) as total
    FROM ledger_entries
    WHERE person_id = ${personId} AND flow = ${flow}
  `;
  
  return parseFloat(result[0]?.total || '0');
}

/**
 * Get totals for all flow types
 */
export async function getAllTotals(personId: string): Promise<{
  income: number;
  expense: number;
  debt: number;
}> {
  const result = await sql<{ flow: string; total: string }[]>`
    SELECT flow, COALESCE(SUM(amount), 0) as total
    FROM ledger_entries
    WHERE person_id = ${personId}
    GROUP BY flow
  `;
  
  const totals = {
    income: 0,
    expense: 0,
    debt: 0,
  };
  
  for (const row of result) {
    totals[row.flow as keyof typeof totals] = parseFloat(row.total);
  }
  
  return totals;
}

/**
 * Get entries count
 */
export async function getEntriesCount(personId: string): Promise<number> {
  const result = await sql<{ count: string }[]>`
    SELECT COUNT(*) as count FROM ledger_entries WHERE person_id = ${personId}
  `;
  
  return parseInt(result[0]?.count || '0');
}
