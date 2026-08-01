#!/usr/bin/env node
/**
 * Test database connection and show tables
 */
const { neon } = require('@neondatabase/serverless');

const DATABASE_URL = process.env.DATABASE_URL;

if (!DATABASE_URL) {
  console.error('ERROR: DATABASE_URL not set');
  process.exit(1);
}

const sql = neon(DATABASE_URL);

async function testConnection() {
  try {
    console.log('🔍 Testing database connection...\n');
    
    // Test basic query
    const versionResult = await sql`SELECT version()`;
    console.log('✅ Connection successful!');
    console.log(`   PostgreSQL: ${versionResult[0].version.split(' ').slice(0, 2).join(' ')}\n`);
    
    // List tables
    const tables = await sql`
      SELECT tablename 
      FROM pg_tables 
      WHERE schemaname = 'public' 
      ORDER BY tablename
    `;
    
    console.log(`📊 Tables in database (${tables.length}):`);
    if (tables.length === 0) {
      console.log('   ⚠️  No tables found - database needs migration\n');
    } else {
      tables.forEach(t => console.log(`   - ${t.tablename}`));
      console.log('');
    }
    
    // Check for required tables
    const requiredTables = ['person', 'profile', 'app_grant', 'ledger_entries', 'ledger_activity'];
    const existingTables = tables.map(t => t.tablename);
    const missing = requiredTables.filter(t => !existingTables.includes(t));
    
    if (missing.length > 0) {
      console.log('⚠️  Missing required tables:');
      missing.forEach(t => console.log(`   - ${t}`));
      console.log('\n💡 Run migrations to create these tables\n');
    } else {
      console.log('✅ All required tables exist!\n');
    }
    
  } catch (error) {
    console.error('❌ Connection failed:', error.message);
    process.exit(1);
  }
}

testConnection();
