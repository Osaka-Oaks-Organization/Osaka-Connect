/**
 * Database client for LedgerLens
 * Uses Neon serverless driver for Vercel Edge compatibility
 */

import { neon, neonConfig } from '@neondatabase/serverless';

// Enable connection caching for serverless functions
neonConfig.fetchConnectionCache = true;

// Get connection string from environment
const connectionString = process.env.DATABASE_URL;

// Lazy-init: fail at first query, not at import time (lets tests skip gracefully)
type SqlClient = (
  strings: TemplateStringsArray,
  ...values: unknown[]
) => Promise<Record<string, any>[]>;

let _sql: SqlClient | null = null;

function getSql(): SqlClient {
  if (!_sql) {
    if (!connectionString) {
      throw new Error('DATABASE_URL environment variable is not set');
    }
    // Default neon() return type is a union; apps treat results as row arrays.
    _sql = neon(connectionString) as unknown as SqlClient;
  }
  return _sql;
}

// Proxy so callers can still use `sql` as a tagged template
export const sql: SqlClient = new Proxy((() => {}) as unknown as SqlClient, {
  apply(_target, _thisArg, args) {
    return Reflect.apply(getSql() as Function, undefined, args);
  },
  get(_target, prop) {
    return (getSql() as any)[prop];
  },
});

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
  id: string;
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
  id: string;
  person_id: string;
  app_id: string;
  org_id: string | null;
  roles: string[];
  created_at: string;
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
  const result = await sql`
    SELECT user_has_role(${personId}, ${appId}, ${role}) as has_role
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
  const result = await sql`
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
 * RLS automatically filters by person_id
 */
export async function getLedgerEntries(personId: string): Promise<LedgerEntry[]> {
  await setRLSContext(personId);
  
  const result = await sql`
    SELECT * FROM ledger_entries 
    ORDER BY date DESC, created_at DESC
    LIMIT 1000
  `;
  return result as LedgerEntry[];
}

/**
 * Get ledger entries filtered by date range
 */
export async function getLedgerEntriesByDateRange(
  personId: string,
  startDate: string,
  endDate: string
): Promise<LedgerEntry[]> {
  await setRLSContext(personId);
  
  const result = await sql`
    SELECT * FROM ledger_entries 
    WHERE date >= ${startDate} AND date <= ${endDate}
    ORDER BY date DESC
  `;
  return result as LedgerEntry[];
}

/**
 * Get ledger entries by flow type
 */
export async function getLedgerEntriesByFlow(
  personId: string,
  flow: 'income' | 'expense' | 'debt'
): Promise<LedgerEntry[]> {
  await setRLSContext(personId);
  
  const result = await sql`
    SELECT * FROM ledger_entries 
    WHERE flow = ${flow}
    ORDER BY date DESC
  `;
  return result as LedgerEntry[];
}

/**
 * Create a new ledger entry
 */
export async function createLedgerEntry(
  personId: string,
  entry: Omit<LedgerEntry, 'id' | 'person_id' | 'created_at' | 'updated_at'>
): Promise<LedgerEntry> {
  const result = await sql`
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
  
  return result[0] as LedgerEntry;
}

/**
 * Delete a ledger entry
 * RLS ensures user can only delete their own entries
 */
export async function deleteLedgerEntry(
  personId: string,
  entryId: string
): Promise<boolean> {
  await setRLSContext(personId);
  
  const result = await sql`
    DELETE FROM ledger_entries 
    WHERE id = ${entryId}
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
  await setRLSContext(personId);
  
  if (Object.keys(updates).length === 0) {
    return null;
  }
  
  const parts = [];
  if (updates.flow !== undefined) parts.push(`flow = '${updates.flow}'`);
  if (updates.label !== undefined) parts.push(`label = '${updates.label.replace(/'/g, "''")}'`);
  if (updates.category !== undefined) parts.push(`category = '${updates.category.replace(/'/g, "''")}'`);
  if (updates.amount !== undefined) parts.push(`amount = ${updates.amount}`);
  if (updates.date !== undefined) parts.push(`date = '${updates.date}'`);
  if (updates.source !== undefined) parts.push(`source = '${updates.source.replace(/'/g, "''")}'`);
  if (updates.metadata !== undefined) parts.push(`metadata = '${JSON.stringify(updates.metadata).replace(/'/g, "''")}'::jsonb`);
  
  if (parts.length === 0) {
    return null;
  }
  
  const query = `UPDATE ledger_entries SET ${parts.join(', ')}, updated_at = NOW() WHERE id = '${entryId}' RETURNING *`;
  const result = await sql([query] as any);
  
  return (result[0] as LedgerEntry) || null;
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
  await setRLSContext(personId);
  
  const result = await sql`
    SELECT * FROM ledger_activity 
    ORDER BY created_at DESC
    LIMIT ${limit}
  `;
  return result as LedgerActivity[];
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
  await setRLSContext(personId);
  
  await sql`DELETE FROM ledger_activity`;
}

// ============================================================================
// Profile Queries
// ============================================================================

/**
 * Get user profile
 */
export async function getProfile(personId: string): Promise<Profile | null> {
  const result = await sql`
    SELECT * FROM profile WHERE person_id = ${personId}
  `;
  return (result[0] as Profile) || null;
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
  
  const parts = [];
  if (updates.display_name !== undefined) parts.push(`display_name = ${updates.display_name ? `'${updates.display_name.replace(/'/g, "''")}'` : 'NULL'}`);
  if (updates.given_name !== undefined) parts.push(`given_name = ${updates.given_name ? `'${updates.given_name.replace(/'/g, "''")}'` : 'NULL'}`);
  if (updates.family_name !== undefined) parts.push(`family_name = ${updates.family_name ? `'${updates.family_name.replace(/'/g, "''")}'` : 'NULL'}`);
  if (updates.locale !== undefined) parts.push(`locale = ${updates.locale ? `'${updates.locale.replace(/'/g, "''")}'` : 'NULL'}`);
  if (updates.timezone !== undefined) parts.push(`timezone = ${updates.timezone ? `'${updates.timezone.replace(/'/g, "''")}'` : 'NULL'}`);
  if (updates.avatar_uri !== undefined) parts.push(`avatar_uri = ${updates.avatar_uri ? `'${updates.avatar_uri.replace(/'/g, "''")}'` : 'NULL'}`);
  if (updates.prefs !== undefined) parts.push(`prefs = ${updates.prefs ? `'${JSON.stringify(updates.prefs).replace(/'/g, "''")}'::jsonb` : 'NULL'}`);
  
  if (parts.length === 0) {
    return null;
  }
  
  const query = `UPDATE profile SET ${parts.join(', ')}, updated_at = NOW() WHERE person_id = '${personId}' RETURNING *`;
  const result = await sql([query] as any);
  
  return (result[0] as Profile) || null;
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
  await setRLSContext(personId);
  
  const result = await sql`
    SELECT COALESCE(SUM(amount), 0) as total
    FROM ledger_entries
    WHERE flow = ${flow}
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
  await setRLSContext(personId);
  
  const result = await sql`
    SELECT flow, COALESCE(SUM(amount), 0) as total
    FROM ledger_entries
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
  await setRLSContext(personId);
  
  const result = await sql`
    SELECT COUNT(*) as count FROM ledger_entries
  `;
  
  return parseInt(result[0]?.count || '0');
}
