/**
 * Migration Script: cPanel MySQL Users → Profile Service PostgreSQL
 * 
 * Migrates users from existing cPanel MySQL database (osakuqbj_userauth)
 * to new Profile Service PostgreSQL database.
 * 
 * Usage:
 *   pnpm tsx scripts/migrate-cpanel-users.ts
 * 
 * Prerequisites:
 *   - CPANEL_DATABASE_URL set in environment (MySQL connection string)
 *   - DATABASE_URL set in environment (PostgreSQL connection string)
 */

import { createConnection } from 'mysql2/promise';
import { neon } from '@neondatabase/serverless';

// ============================================================================
// Configuration
// ============================================================================

const CPANEL_DB_URL = process.env.CPANEL_DATABASE_URL;
const POSTGRES_DB_URL = process.env.DATABASE_URL;
const DRY_RUN = process.env.DRY_RUN === 'true';

if (!CPANEL_DB_URL) {
  console.error('❌ CPANEL_DATABASE_URL environment variable not set');
  console.error('   Format: mysql://user:password@host:3306/osakuqbj_userauth');
  process.exit(1);
}

if (!POSTGRES_DB_URL) {
  console.error('❌ DATABASE_URL environment variable not set');
  console.error('   Format: postgresql://user:password@host:5432/db');
  process.exit(1);
}

// ============================================================================
// Database Clients
// ============================================================================

const sql = neon(POSTGRES_DB_URL);

// ============================================================================
// Types
// ============================================================================

interface CPanelUser {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  role: 'user' | 'admin';
  avatar_url: string | null;
  bio: string | null;
  email_verified: boolean;
  created_at: Date;
  updated_at: Date;
}

interface MigrationResult {
  total: number;
  migrated: number;
  skipped: number;
  errors: number;
  details: Array<{
    email: string;
    status: 'success' | 'skipped' | 'error';
    person_id?: string;
    reason?: string;
  }>;
}

// ============================================================================
// Migration Functions
// ============================================================================

async function fetchCPanelUsers(): Promise<CPanelUser[]> {
  console.log('📊 Connecting to cPanel MySQL database...');
  
  const connection = await createConnection(CPANEL_DB_URL);
  
  try {
    const [rows] = await connection.execute<any[]>(
      'SELECT * FROM users ORDER BY created_at ASC'
    );
    
    console.log(`✅ Found ${rows.length} users in cPanel database`);
    
    return rows as CPanelUser[];
  } finally {
    await connection.end();
  }
}

async function migrateUser(user: CPanelUser): Promise<{
  status: 'success' | 'skipped' | 'error';
  person_id?: string;
  reason?: string;
}> {
  try {
    // Check if user already exists in Profile Service
    const existing = await sql<{ person_id: string }[]>`
      SELECT il.person_id
      FROM identity_link il
      WHERE il.idp = 'cpanel_migration' 
      AND il.external_sub = ${user.id.toString()}
    `;
    
    if (existing.length > 0) {
      return {
        status: 'skipped',
        person_id: existing[0].person_id,
        reason: 'User already migrated',
      };
    }
    
    if (DRY_RUN) {
      console.log(`  [DRY RUN] Would migrate: ${user.email}`);
      return {
        status: 'success',
        reason: 'Dry run - no changes made',
      };
    }
    
    // Create person record
    const [person] = await sql<{ id: string }[]>`
      INSERT INTO person (status)
      VALUES ('active')
      RETURNING id
    `;
    
    const personId = person.id;
    
    // Create identity_link (map old cPanel user ID)
    await sql`
      INSERT INTO identity_link (
        person_id,
        idp,
        external_sub,
        plane,
        assurance_level,
        is_anchor,
        verified_email
      ) VALUES (
        ${personId},
        'cpanel_migration',
        ${user.id.toString()},
        'consumer',
        ${user.email_verified ? 'IAL2' : 'IAL1'},
        true,
        ${user.email}
      )
    `;
    
    // Split name into given_name and family_name (best guess)
    const nameParts = user.name.trim().split(/\s+/);
    const givenName = nameParts[0] || null;
    const familyName = nameParts.length > 1 ? nameParts.slice(1).join(' ') : null;
    
    // Create profile
    await sql`
      INSERT INTO profile (
        person_id,
        display_name,
        given_name,
        family_name,
        locale,
        avatar_uri,
        prefs
      ) VALUES (
        ${personId},
        ${user.name},
        ${givenName},
        ${familyName},
        'en',
        ${user.avatar_url},
        ${JSON.stringify({ bio: user.bio })}
      )
    `;
    
    // Grant roles based on cPanel role
    const roles = user.role === 'admin' ? ['admin', 'user'] : ['user'];
    
    await sql`
      INSERT INTO app_grant (person_id, app_id, roles)
      VALUES (${personId}, 'ledgerlens', ${roles})
    `;
    
    console.log(`  ✅ Migrated: ${user.email} → ${personId}`);
    
    return {
      status: 'success',
      person_id: personId,
    };
  } catch (error) {
    console.error(`  ❌ Failed to migrate ${user.email}:`, error);
    
    return {
      status: 'error',
      reason: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

async function runMigration(): Promise<MigrationResult> {
  console.log('\n🚀 Starting user migration...\n');
  
  if (DRY_RUN) {
    console.log('⚠️  DRY RUN MODE - No changes will be made\n');
  }
  
  // Fetch users from cPanel
  const cpanelUsers = await fetchCPanelUsers();
  
  console.log('\n🔄 Migrating users...\n');
  
  const result: MigrationResult = {
    total: cpanelUsers.length,
    migrated: 0,
    skipped: 0,
    errors: 0,
    details: [],
  };
  
  // Migrate each user
  for (const user of cpanelUsers) {
    const migrationResult = await migrateUser(user);
    
    result.details.push({
      email: user.email,
      ...migrationResult,
    });
    
    if (migrationResult.status === 'success') {
      result.migrated++;
    } else if (migrationResult.status === 'skipped') {
      result.skipped++;
    } else {
      result.errors++;
    }
  }
  
  return result;
}

// ============================================================================
// Main
// ============================================================================

async function main() {
  try {
    const startTime = Date.now();
    
    const result = await runMigration();
    
    const duration = ((Date.now() - startTime) / 1000).toFixed(2);
    
    console.log('\n' + '='.repeat(60));
    console.log('📊 MIGRATION SUMMARY');
    console.log('='.repeat(60));
    console.log(`Total users:     ${result.total}`);
    console.log(`✅ Migrated:     ${result.migrated}`);
    console.log(`⏭️  Skipped:      ${result.skipped}`);
    console.log(`❌ Errors:       ${result.errors}`);
    console.log(`⏱️  Duration:     ${duration}s`);
    console.log('='.repeat(60));
    
    if (result.errors > 0) {
      console.log('\n❌ ERRORS:\n');
      result.details
        .filter(d => d.status === 'error')
        .forEach(d => {
          console.log(`  ${d.email}: ${d.reason}`);
        });
    }
    
    if (DRY_RUN) {
      console.log('\n⚠️  This was a DRY RUN - no changes were made');
      console.log('   Remove DRY_RUN=true to perform actual migration\n');
    } else {
      console.log('\n✅ Migration complete!\n');
    }
    
    // Exit with error code if there were errors
    process.exit(result.errors > 0 ? 1 : 0);
  } catch (error) {
    console.error('\n💥 Migration failed:', error);
    process.exit(1);
  }
}

main();
