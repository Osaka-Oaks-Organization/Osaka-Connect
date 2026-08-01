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

  // Check if (provider, subject) unique constraint exists
  const hasProviderSubjectUnique = identityLinkConstraints.some(c =>
    c.constraint_name.includes('provider_subject')
  );

  if (!hasProviderSubjectUnique) {
    console.log('⚠️  Missing UNIQUE(provider, subject) on identity_link');
    console.log('   Adding constraint...');
    try {
      await sql`
        ALTER TABLE identity_link
        ADD CONSTRAINT identity_link_provider_subject_key UNIQUE (provider, subject)
      `;
      console.log('✅ Added identity_link_provider_subject_key constraint');
    } catch (err) {
      if (err.message.includes('already exists')) {
        console.log('✅ Constraint already exists');
      } else {
        console.error('❌ Failed to add constraint:', err.message);
      }
    }
  } else {
    console.log('✅ identity_link has UNIQUE(provider, subject)');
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

  console.log('\n✅ Constraint check complete!');
}

main().catch(console.error);
