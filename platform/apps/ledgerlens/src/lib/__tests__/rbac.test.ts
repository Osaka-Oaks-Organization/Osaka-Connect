/**
 * RBAC Tests
 * Tests for Role-Based Access Control functionality
 *
 * NOTE: These are integration tests that require a Neon serverless endpoint.
 * They are automatically skipped when DATABASE_URL points to localhost because
 * @neondatabase/serverless uses HTTPS fetch, not raw TCP connections.
 * Run against a real Neon DB: DATABASE_URL=postgresql://...@ep-xxx.neon.tech/...
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';

const isLocalDb = !process.env.DATABASE_URL || process.env.DATABASE_URL.includes('localhost');

// Conditionally import neon and db only when we have a remote endpoint
const neonModule = isLocalDb ? null : await import('@neondatabase/serverless');
const dbModule = isLocalDb ? null : await import('../db');

const sql = neonModule ? neonModule.neon(process.env.DATABASE_URL!) : null;

// Test data
let testUserId: string;
let testAdminId: string;

describe.skipIf(isLocalDb)('RBAC - Role-Based Access Control', () => {
  beforeAll(async () => {
    // Create test user (regular user)
    const [user] = await sql`
      INSERT INTO person (status)
      VALUES ('active')
      RETURNING id
    `;
    testUserId = user.id;
    
    await sql`
      INSERT INTO profile (person_id, display_name)
      VALUES (${testUserId}, 'Test User')
    `;
    
    await sql`
      INSERT INTO app_grant (person_id, app_id, roles)
      VALUES (${testUserId}, 'ledgerlens', ARRAY['user'])
    `;
    
    // Create test admin
    const [admin] = await sql`
      INSERT INTO person (status)
      VALUES ('active')
      RETURNING id
    `;
    testAdminId = admin.id;
    
    await sql`
      INSERT INTO profile (person_id, display_name)
      VALUES (${testAdminId}, 'Test Admin')
    `;
    
    await sql`
      INSERT INTO app_grant (person_id, app_id, roles)
      VALUES (${testAdminId}, 'ledgerlens', ARRAY['admin', 'user'])
    `;
  });
  
  afterAll(async () => {
    // Clean up test data
    await sql`DELETE FROM person WHERE id IN (${testUserId}, ${testAdminId})`;
  });
  
  describe('userHasRole', () => {
    it('should return true when user has the role', async () => {
      const hasRole = await dbModule!.userHasRole(testUserId, 'ledgerlens', 'user');
      expect(hasRole).toBe(true);
    });
    
    it('should return false when user does not have the role', async () => {
      const hasRole = await dbModule!.userHasRole(testUserId, 'ledgerlens', 'admin');
      expect(hasRole).toBe(false);
    });
    
    it('should return true when admin has admin role', async () => {
      const hasRole = await dbModule!.userHasRole(testAdminId, 'ledgerlens', 'admin');
      expect(hasRole).toBe(true);
    });
    
    it('should return false for non-existent user', async () => {
      const fakeUserId = '00000000-0000-0000-0000-000000000000';
      const hasRole = await dbModule!.userHasRole(fakeUserId, 'ledgerlens', 'user');
      expect(hasRole).toBe(false);
    });
    
    it('should return false for non-existent app', async () => {
      const hasRole = await dbModule!.userHasRole(testUserId, 'non-existent-app', 'user');
      expect(hasRole).toBe(false);
    });
  });
  
  describe('getUserRoles', () => {
    it('should return correct roles for regular user', async () => {
      const roles = await dbModule!.getUserRoles(testUserId, 'ledgerlens');
      expect(roles).toEqual(['user']);
    });
    
    it('should return correct roles for admin', async () => {
      const roles = await dbModule!.getUserRoles(testAdminId, 'ledgerlens');
      expect(roles).toContain('admin');
      expect(roles).toContain('user');
      expect(roles.length).toBe(2);
    });
    
    it('should return empty array for user without grants', async () => {
      const [newUser] = await sql`
        INSERT INTO person (status) VALUES ('active') RETURNING id
      `;
      
      try {
        const roles = await dbModule!.getUserRoles(newUser.id, 'ledgerlens');
        expect(roles).toEqual([]);
      } finally {
        await sql`DELETE FROM person WHERE id = ${newUser.id}`;
      }
    });
  });
  
  describe('isAdmin', () => {
    it('should return true for admin user', async () => {
      const admin = await dbModule!.isAdmin(testAdminId);
      expect(admin).toBe(true);
    });
    
    it('should return false for regular user', async () => {
      const admin = await dbModule!.isAdmin(testUserId);
      expect(admin).toBe(false);
    });
    
    it('should return false for non-existent user', async () => {
      const fakeUserId = '00000000-0000-0000-0000-000000000000';
      const admin = await dbModule!.isAdmin(fakeUserId);
      expect(admin).toBe(false);
    });
  });
  
  describe('Role Inheritance', () => {
    it('should allow admin to have user permissions', async () => {
      const hasUserRole = await dbModule!.userHasRole(testAdminId, 'ledgerlens', 'user');
      expect(hasUserRole).toBe(true);
    });
    
    it('should not allow user to have admin permissions', async () => {
      const hasAdminRole = await dbModule!.userHasRole(testUserId, 'ledgerlens', 'admin');
      expect(hasAdminRole).toBe(false);
    });
  });
  
  describe('Multiple Roles', () => {
    it('should support users with multiple roles', async () => {
      const [multiRoleUser] = await sql`
        INSERT INTO person (status) VALUES ('active') RETURNING id
      `;
      
      try {
        await sql`
          INSERT INTO app_grant (person_id, app_id, roles)
          VALUES (${multiRoleUser.id}, 'ledgerlens', ARRAY['user', 'support-readonly', 'moderator'])
        `;
        
        const roles = await dbModule!.getUserRoles(multiRoleUser.id, 'ledgerlens');
        
        expect(roles).toContain('user');
        expect(roles).toContain('support-readonly');
        expect(roles).toContain('moderator');
        expect(roles.length).toBe(3);
        
        expect(await dbModule!.userHasRole(multiRoleUser.id, 'ledgerlens', 'user')).toBe(true);
        expect(await dbModule!.userHasRole(multiRoleUser.id, 'ledgerlens', 'support-readonly')).toBe(true);
        expect(await dbModule!.userHasRole(multiRoleUser.id, 'ledgerlens', 'moderator')).toBe(true);
        expect(await dbModule!.userHasRole(multiRoleUser.id, 'ledgerlens', 'admin')).toBe(false);
      } finally {
        await sql`DELETE FROM person WHERE id = ${multiRoleUser.id}`;
      }
    });
  });
  
  describe('App Isolation', () => {
    it('should isolate roles per app', async () => {
      const [crossAppUser] = await sql`
        INSERT INTO person (status) VALUES ('active') RETURNING id
      `;
      
      try {
        // Grant admin in ledgerlens
        await sql`
          INSERT INTO app_grant (person_id, app_id, roles)
          VALUES (${crossAppUser.id}, 'ledgerlens', ARRAY['admin'])
        `;
        
        // Grant only user in another app
        await sql`
          INSERT INTO app_grant (person_id, app_id, roles)
          VALUES (${crossAppUser.id}, 'other-app', ARRAY['user'])
        `;
        
        // Should be admin in ledgerlens
        expect(await dbModule!.userHasRole(crossAppUser.id, 'ledgerlens', 'admin')).toBe(true);
        expect(await dbModule!.userHasRole(crossAppUser.id, 'ledgerlens', 'user')).toBe(false);
        
        // Should only be user in other-app
        expect(await dbModule!.userHasRole(crossAppUser.id, 'other-app', 'user')).toBe(true);
        expect(await dbModule!.userHasRole(crossAppUser.id, 'other-app', 'admin')).toBe(false);
      } finally {
        await sql`DELETE FROM person WHERE id = ${crossAppUser.id}`;
      }
    });
  });
  
  describe('Role Updates', () => {
    it('should reflect role changes immediately', async () => {
      const [dynamicUser] = await sql`
        INSERT INTO person (status) VALUES ('active') RETURNING id
      `;
      
      try {
        // Start with user role
        await sql`
          INSERT INTO app_grant (person_id, app_id, roles)
          VALUES (${dynamicUser.id}, 'ledgerlens', ARRAY['user'])
        `;
        
        expect(await dbModule!.isAdmin(dynamicUser.id)).toBe(false);
        
        // Promote to admin
        await sql`
          UPDATE app_grant
          SET roles = ARRAY['admin', 'user']
          WHERE person_id = ${dynamicUser.id} AND app_id = 'ledgerlens'
        `;
        
        expect(await dbModule!.isAdmin(dynamicUser.id)).toBe(true);
        
        // Demote back to user
        await sql`
          UPDATE app_grant
          SET roles = ARRAY['user']
          WHERE person_id = ${dynamicUser.id} AND app_id = 'ledgerlens'
        `;
        
        expect(await dbModule!.isAdmin(dynamicUser.id)).toBe(false);
      } finally {
        await sql`DELETE FROM person WHERE id = ${dynamicUser.id}`;
      }
    });
  });
  
  describe('Okta Group Mapping', () => {
    it('should map Okta groups to system roles correctly', async () => {
      // This would be tested in the auth flow, but we can verify the logic
      const { systemRolesFromGroups } = await import('@platform/auth-okta');
      
      expect(systemRolesFromGroups(['sys-admin'])).toContain('system-admin');
      expect(systemRolesFromGroups(['admin'])).toContain('system-admin');
      expect(systemRolesFromGroups(['support'])).toContain('support-readonly');
      expect(systemRolesFromGroups(['readonly'])).toContain('support-readonly');
      expect(systemRolesFromGroups(['random-group'])).toEqual([]);
      expect(systemRolesFromGroups(['sys-admin', 'support'])).toEqual(['system-admin', 'support-readonly']);
    });
  });
});
