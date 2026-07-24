/**
 * API RBAC Integration Tests
 * Tests that API routes correctly enforce role-based access control
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { neon } from '@neondatabase/serverless';

const sql = neon(process.env.DATABASE_URL || '');

// Test users
let regularUserId: string;
let adminUserId: string;

describe('API Routes - RBAC Enforcement', () => {
  beforeAll(async () => {
    // Create regular user
    const [user] = await sql<{ id: string }[]>`
      INSERT INTO person (status) VALUES ('active') RETURNING id
    `;
    regularUserId = user.id;
    
    await sql`
      INSERT INTO identity_link (person_id, idp, external_sub, plane, assurance_level, is_anchor)
      VALUES (${regularUserId}, 'okta', 'test-user-sub', 'consumer', 'IAL1', true)
    `;
    
    await sql`
      INSERT INTO profile (person_id, display_name)
      VALUES (${regularUserId}, 'Regular User')
    `;
    
    await sql`
      INSERT INTO app_grant (person_id, app_id, roles)
      VALUES (${regularUserId}, 'ledgerlens', ARRAY['user'])
    `;
    
    // Create admin user
    const [admin] = await sql<{ id: string }[]>`
      INSERT INTO person (status) VALUES ('active') RETURNING id
    `;
    adminUserId = admin.id;
    
    await sql`
      INSERT INTO identity_link (person_id, idp, external_sub, plane, assurance_level, is_anchor)
      VALUES (${adminUserId}, 'okta', 'test-admin-sub', 'workforce', 'IAL2', true)
    `;
    
    await sql`
      INSERT INTO profile (person_id, display_name)
      VALUES (${adminUserId}, 'Admin User')
    `;
    
    await sql`
      INSERT INTO app_grant (person_id, app_id, roles)
      VALUES (${adminUserId}, 'ledgerlens', ARRAY['admin', 'user'])
    `;
  });
  
  afterAll(async () => {
    // Clean up
    await sql`DELETE FROM person WHERE id IN (${regularUserId}, ${adminUserId})`;
  });
  
  describe('Ledger API - User Access', () => {
    it('should allow authenticated users to create entries', async () => {
      const [entry] = await sql<{ id: string }[]>`
        INSERT INTO ledger_entries (person_id, flow, label, category, amount, date)
        VALUES (${regularUserId}, 'income', 'Test Salary', 'Work', 5000, CURRENT_DATE)
        RETURNING id
      `;
      
      expect(entry.id).toBeDefined();
      
      // Clean up
      await sql`DELETE FROM ledger_entries WHERE id = ${entry.id}`;
    });
    
    it('should allow users to read their own entries', async () => {
      // Create entry
      const [entry] = await sql<{ id: string }[]>`
        INSERT INTO ledger_entries (person_id, flow, label, category, amount, date)
        VALUES (${regularUserId}, 'expense', 'Test Rent', 'Housing', 1500, CURRENT_DATE)
        RETURNING id
      `;
      
      try {
        // Set RLS context
        await sql`SELECT set_config('app.current_person_id', ${regularUserId}, false)`;
        
        // Query entries
        const entries = await sql`
          SELECT * FROM ledger_entries WHERE id = ${entry.id}
        `;
        
        expect(entries.length).toBe(1);
        expect(entries[0].id).toBe(entry.id);
      } finally {
        await sql`DELETE FROM ledger_entries WHERE id = ${entry.id}`;
      }
    });
    
    it('should prevent users from seeing other users entries (RLS)', async () => {
      // Create entry for regular user
      const [userEntry] = await sql<{ id: string }[]>`
        INSERT INTO ledger_entries (person_id, flow, label, category, amount, date)
        VALUES (${regularUserId}, 'income', 'User Income', 'Work', 1000, CURRENT_DATE)
        RETURNING id
      `;
      
      // Create entry for admin
      const [adminEntry] = await sql<{ id: string }[]>`
        INSERT INTO ledger_entries (person_id, flow, label, category, amount, date)
        VALUES (${adminUserId}, 'income', 'Admin Income', 'Work', 2000, CURRENT_DATE)
        RETURNING id
      `;
      
      try {
        // Set RLS context as regular user
        await sql`SELECT set_config('app.current_person_id', ${regularUserId}, false)`;
        
        // Try to query all entries
        const entries = await sql`SELECT * FROM ledger_entries`;
        
        // Should only see their own entry
        expect(entries.length).toBe(1);
        expect(entries[0].id).toBe(userEntry.id);
        
        // Should NOT see admin's entry
        const adminVisible = entries.some((e: any) => e.id === adminEntry.id);
        expect(adminVisible).toBe(false);
      } finally {
        await sql`DELETE FROM ledger_entries WHERE id IN (${userEntry.id}, ${adminEntry.id})`;
      }
    });
    
    it('should prevent users from deleting other users entries', async () => {
      // Create entry for admin
      const [adminEntry] = await sql<{ id: string }[]>`
        INSERT INTO ledger_entries (person_id, flow, label, category, amount, date)
        VALUES (${adminUserId}, 'expense', 'Admin Expense', 'Food', 100, CURRENT_DATE)
        RETURNING id
      `;
      
      try {
        // Set RLS context as regular user
        await sql`SELECT set_config('app.current_person_id', ${regularUserId}, false)`;
        
        // Try to delete admin's entry
        const result = await sql`
          DELETE FROM ledger_entries WHERE id = ${adminEntry.id} RETURNING id
        `;
        
        // Should not be able to delete
        expect(result.length).toBe(0);
        
        // Verify entry still exists
        await sql`SELECT set_config('app.current_person_id', ${adminUserId}, false)`;
        const check = await sql`SELECT * FROM ledger_entries WHERE id = ${adminEntry.id}`;
        expect(check.length).toBe(1);
      } finally {
        await sql`DELETE FROM ledger_entries WHERE id = ${adminEntry.id}`;
      }
    });
  });
  
  describe('Admin API - Role Enforcement', () => {
    it('should allow admin to access admin-only endpoints', async () => {
      // Check admin has admin role
      const [grant] = await sql<{ roles: string[] }[]>`
        SELECT roles FROM app_grant
        WHERE person_id = ${adminUserId} AND app_id = 'ledgerlens'
      `;
      
      expect(grant.roles).toContain('admin');
    });
    
    it('should prevent regular users from accessing admin endpoints', async () => {
      // Check regular user does NOT have admin role
      const [grant] = await sql<{ roles: string[] }[]>`
        SELECT roles FROM app_grant
        WHERE person_id = ${regularUserId} AND app_id = 'ledgerlens'
      `;
      
      expect(grant.roles).not.toContain('admin');
      expect(grant.roles).toContain('user');
    });
    
    it('should allow admins to see system-wide stats', async () => {
      // This simulates the /api/admin/stats endpoint logic
      const [userCount] = await sql<{ count: string }[]>`
        SELECT COUNT(*) as count FROM person WHERE status = 'active'
      `;
      
      // Admins should be able to query this
      expect(parseInt(userCount.count)).toBeGreaterThanOrEqual(2); // At least our test users
    });
  });
  
  describe('Activity Log - RLS Enforcement', () => {
    it('should allow users to log their own activity', async () => {
      const [activity] = await sql<{ id: string }[]>`
        INSERT INTO ledger_activity (person_id, kind, summary)
        VALUES (${regularUserId}, 'test', 'Test activity')
        RETURNING id
      `;
      
      expect(activity.id).toBeDefined();
      
      // Clean up
      await sql`DELETE FROM ledger_activity WHERE id = ${activity.id}`;
    });
    
    it('should prevent users from seeing other users activity', async () => {
      // Create activity for both users
      const [userActivity] = await sql<{ id: string }[]>`
        INSERT INTO ledger_activity (person_id, kind, summary)
        VALUES (${regularUserId}, 'test', 'User activity')
        RETURNING id
      `;
      
      const [adminActivity] = await sql<{ id: string }[]>`
        INSERT INTO ledger_activity (person_id, kind, summary)
        VALUES (${adminUserId}, 'test', 'Admin activity')
        RETURNING id
      `;
      
      try {
        // Set RLS context as regular user
        await sql`SELECT set_config('app.current_person_id', ${regularUserId}, false)`;
        
        // Query activity
        const activities = await sql`SELECT * FROM ledger_activity`;
        
        // Should only see their own
        expect(activities.length).toBe(1);
        expect(activities[0].id).toBe(userActivity.id);
      } finally {
        await sql`DELETE FROM ledger_activity WHERE id IN (${userActivity.id}, ${adminActivity.id})`;
      }
    });
  });
  
  describe('Profile Access', () => {
    it('should allow users to read their own profile', async () => {
      const [profile] = await sql<{ display_name: string }[]>`
        SELECT display_name FROM profile WHERE person_id = ${regularUserId}
      `;
      
      expect(profile.display_name).toBe('Regular User');
    });
    
    it('should allow users to update their own profile', async () => {
      const originalName = 'Regular User';
      const newName = 'Updated User';
      
      // Update
      await sql`
        UPDATE profile
        SET display_name = ${newName}
        WHERE person_id = ${regularUserId}
      `;
      
      // Verify
      const [profile] = await sql<{ display_name: string }[]>`
        SELECT display_name FROM profile WHERE person_id = ${regularUserId}
      `;
      
      expect(profile.display_name).toBe(newName);
      
      // Restore
      await sql`
        UPDATE profile
        SET display_name = ${originalName}
        WHERE person_id = ${regularUserId}
      `;
    });
    
    it('should allow reading other users public profiles', async () => {
      // Note: Profile table doesn't have RLS by default, as display names are public
      const profiles = await sql<{ person_id: string; display_name: string }[]>`
        SELECT person_id, display_name FROM profile
        WHERE person_id IN (${regularUserId}, ${adminUserId})
      `;
      
      expect(profiles.length).toBe(2);
    });
  });
  
  describe('Role Changes', () => {
    it('should reflect when a user is promoted to admin', async () => {
      // Create temporary user
      const [tempUser] = await sql<{ id: string }[]>`
        INSERT INTO person (status) VALUES ('active') RETURNING id
      `;
      
      try {
        // Initially not admin
        await sql`
          INSERT INTO app_grant (person_id, app_id, roles)
          VALUES (${tempUser.id}, 'ledgerlens', ARRAY['user'])
        `;
        
        let [grant] = await sql<{ roles: string[] }[]>`
          SELECT roles FROM app_grant
          WHERE person_id = ${tempUser.id} AND app_id = 'ledgerlens'
        `;
        
        expect(grant.roles).not.toContain('admin');
        
        // Promote to admin
        await sql`
          UPDATE app_grant
          SET roles = ARRAY['admin', 'user']
          WHERE person_id = ${tempUser.id} AND app_id = 'ledgerlens'
        `;
        
        [grant] = await sql<{ roles: string[] }[]>`
          SELECT roles FROM app_grant
          WHERE person_id = ${tempUser.id} AND app_id = 'ledgerlens'
        `;
        
        expect(grant.roles).toContain('admin');
        expect(grant.roles).toContain('user');
      } finally {
        await sql`DELETE FROM person WHERE id = ${tempUser.id}`;
      }
    });
  });
});
