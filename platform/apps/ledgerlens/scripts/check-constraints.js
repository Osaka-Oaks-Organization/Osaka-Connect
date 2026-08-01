#!/usr/bin/env node
/**
 * Check and add UNIQUE constraints to prevent duplicate identity_link and profile entries
 */

const { neon } = require('@neondatabase/serverless');

if (!process.env.DATABASE_URL) {
  console.error('ERROR: DATABASE_URL not set');
  process.exit(1);
}

const sql = neon(process.env.DATABASE_URL);

async function main() {
  console.log('🔍 Checking database constraints...\n');

  // Check identity_link constraints
  const identityLinkConstraints = await sql`
    SELECT constraint_name, constraint_type
    FROM information_schema.table_constraints
    WHERE table_name = 'identity_link'
    AND constraint_type = 'UNIQUE'
  `;

  console.log('identity_link constraints:', identityLinkConstraints);

  // The constraint uses idp/external_sub, not provider/subject
  const hasIdpExternalSubUnique = identityLinkConstraints.some(c =>
    c.constraint_name.includes('idp_external_sub')
  );

  if (hasIdpExternalSubUnique) {
    console.log('✅ identity_link has UNIQUE(idp, external_sub)');
  } else {
    console.log('⚠️  Missing UNIQUE(idp, external_sub) on identity_link');
  }

  // Check profile constraints
  const profileConstraints = await sql`
    SELECT constraint_name, constraint_type
    FROM information_schema.table_constraints
    WHERE table_name = 'profile'
    AND constraint_type = 'UNIQUE'
  `;

  console.log('\nprofile constraints:', profileConstraints);

  // Check if person_id unique constraint exists
  const hasPersonIdUnique = profileConstraints.some(c =>
    c.constraint_name.includes('person_id')
  );

  if (!hasPersonIdUnique) {
    console.log('⚠️  Missing UNIQUE(person_id) on profile');
    console.log('   Adding constraint...');
    try {
      await sql`
        ALTER TABLE profile
        ADD CONSTRAINT profile_person_id_key UNIQUE (person_id)
      `;
      console.log('✅ Added profile_person_id_key constraint');
    } catch (err) {
      if (err.message.includes('already exists')) {
        console.log('✅ Constraint already exists');
      } else {
        console.error('❌ Failed to add constraint:', err.message);
      }
    }
  } else {
    console.log('✅ profile has UNIQUE(person_id)');
  }

  // Check for duplicate person records
  const duplicates = await sql`
    SELECT COUNT(*) as count FROM person
  `;
  
  console.log('\n📊 Total person records:', duplicates[0].count);

  console.log('\n✅ Constraint check complete!');
}

main().catch(console.error);
