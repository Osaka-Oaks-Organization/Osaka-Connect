/**
 * Database client for LedgerLens
 * Uses Neon serverless driver for Vercel Edge compatibility
 */

import { neon, neonConfig } from '@neondatabase/serverless';

// Enable connection caching for serverless functions
neonConfig.fetchConnectionCache = true;

// Get connection string from environment
const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL environment variable is not set');
}

// Create SQL client
export const sql = neon(connectionString);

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
 * RLS automatically filters by person_id
 */
export async function getLedgerEntries(personId: string): Promise<LedgerEntry[]> {
  await setRLSContext(personId);
  
  return sql<LedgerEntry[]>`
    SELECT * FROM ledger_entries 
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
  await setRLSContext(personId);
  
  return sql<LedgerEntry[]>`
    SELECT * FROM ledger_entries 
    WHERE date >= ${startDate} AND date <= ${endDate}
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
  await setRLSContext(personId);
  
  return sql<LedgerEntry[]>`
    SELECT * FROM ledger_entries 
    WHERE flow = ${flow}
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
  
  const setClauses: string[] = [];
  const values: any[] = [];
  
  if (updates.flow) {
    setClauses.push(`flow = $${values.length + 1}`);
    values.push(updates.flow);
  }
  if (updates.label) {
    setClauses.push(`label = $${values.length + 1}`);
    values.push(updates.label);
  }
  if (updates.category) {
    setClauses.push(`category = $${values.length + 1}`);
    values.push(updates.category);
  }
  if (updates.amount) {
    setClauses.push(`amount = $${values.length + 1}`);
    values.push(updates.amount);
  }
  if (updates.date) {
    setClauses.push(`date = $${values.length + 1}`);
    values.push(updates.date);
  }
  if (updates.metadata) {
    setClauses.push(`metadata = $${values.length + 1}`);
    values.push(JSON.stringify(updates.metadata));
  }
  
  if (setClauses.length === 0) {
    return null;
  }
  
  const [updated] = await sql<LedgerEntry[]>`
    UPDATE ledger_entries 
    SET ${sql.raw(setClauses.join(', '))}
    WHERE id = ${entryId}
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
  await setRLSContext(personId);
  
  return sql<LedgerActivity[]>`
    SELECT * FROM ledger_activity 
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
  const setClauses: string[] = [];
  const values: any[] = [];
  
  if (updates.display_name !== undefined) {
    setClauses.push(`display_name = $${values.length + 1}`);
    values.push(updates.display_name);
  }
  if (updates.given_name !== undefined) {
    setClauses.push(`given_name = $${values.length + 1}`);
    values.push(updates.given_name);
  }
  if (updates.family_name !== undefined) {
    setClauses.push(`family_name = $${values.length + 1}`);
    values.push(updates.family_name);
  }
  if (updates.locale) {
    setClauses.push(`locale = $${values.length + 1}`);
    values.push(updates.locale);
  }
  if (updates.timezone) {
    setClauses.push(`timezone = $${values.length + 1}`);
    values.push(updates.timezone);
  }
  if (updates.avatar_uri !== undefined) {
    setClauses.push(`avatar_uri = $${values.length + 1}`);
    values.push(updates.avatar_uri);
  }
  if (updates.prefs) {
    setClauses.push(`prefs = $${values.length + 1}`);
    values.push(JSON.stringify(updates.prefs));
  }
  
  if (setClauses.length === 0) {
    return null;
  }
  
  const [updated] = await sql<Profile[]>`
    UPDATE profile 
    SET ${sql.raw(setClauses.join(', '))}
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
  await setRLSContext(personId);
  
  const result = await sql<{ total: string | null }[]>`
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
  
  const result = await sql<{ flow: string; total: string }[]>`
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
  
  const result = await sql<{ count: string }[]>`
    SELECT COUNT(*) as count FROM ledger_entries
  `;
  
  return parseInt(result[0]?.count || '0');
}
