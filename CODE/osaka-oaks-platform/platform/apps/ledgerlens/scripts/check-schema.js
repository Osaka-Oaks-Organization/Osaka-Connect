#!/usr/bin/env node
const { neon } = require('@neondatabase/serverless');

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  console.error('ERROR: DATABASE_URL not set');
  process.exit(1);
}

const sql = neon(DATABASE_URL);

async function checkSchema() {
  try {
    const columns = await sql`
      SELECT table_name, column_name, data_type, is_nullable
      FROM information_schema.columns 
      WHERE table_schema = 'public' 
      AND table_name IN ('person', 'profile', 'app_grant')
      ORDER BY table_name, ordinal_position
    `;
    
    console.log('\n📊 Database Schema:\n');
    let currentTable = '';
    for (const col of columns) {
      if (col.table_name !== currentTable) {
        currentTable = col.table_name;
        console.log(`\n${currentTable}:`);
      }
      console.log(`  - ${col.column_name} (${col.data_type}, nullable: ${col.is_nullable})`);
    }
    console.log('');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

checkSchema();
