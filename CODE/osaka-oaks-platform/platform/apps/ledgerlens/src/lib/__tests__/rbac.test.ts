/**
 * RBAC Tests
 * Tests for Role-Based Access Control functionality
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { neon } from '@neondatabase/serverless';
import {
  userHasRole,
  getUserRoles,
  isAdmin,
} from '../db';

// Test database connection
const sql = neon(process.env.DATABASE_URL || '');

// Test data
let testUserId: string;
let testAdminId: string;

describe('RBAC - Role-Based Access Control', () => {
  beforeAll(async () => {
    // Create test user (regular user)
    const [user] = await sql<{ person_id: string }[]>`
      INSERT INTO person (status)
      VALUES ('active')
      RETURNING person_id
    `;
    testUserId = user.person_id;
    
    await sql`
      INSERT INTO profile (person_id, display_name)
      VALUES (${testUserId}, 'Test User')
    `;
    
    await sql`
      INSERT INTO app_grant (person_id, app_id, roles)
      VALUES (${testUserId}, 'ledgerlens', ARRAY['user'])
    `;
    
    // Create test admin
    const [admin] = await sql<{ person_id: string }[]>`
      INSERT INTO person (status)
      VALUES ('active')
      RETURNING person_id
    `;
    testAdminId = admin.person_id;
    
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
    await sql`DELETE FROM person WHERE person_id IN (${testUserId}, ${testAdminId})`;
  });
  
  describe('userHasRole', () => {
    it('should return true when user has the role', async () => {
      const hasRole = await userHasRole(testUserId, 'ledgerlens', 'user');
      expect(hasRole).toBe(true);
    });
    
    it('should return false when user does not have the role', async () => {
      const hasRole = await userHasRole(testUserId, 'ledgerlens', 'admin');
      expect(hasRole).toBe(false);
    });
    
    it('should return true when admin has admin role', async () => {
      const hasRole = await userHasRole(testAdminId, 'ledgerlens', 'admin');
      expect(hasRole).toBe(true);
    });
    
    it('should return false for non-existent user', async () => {
      const fakeUserId = '00000000-0000-0000-0000-000000000000';
      const hasRole = await userHasRole(fakeUserId, 'ledgerlens', 'user');
      expect(hasRole).toBe(false);
    });
    
    it('should return false for non-existent app', async () => {
      const hasRole = await userHasRole(testUserId, 'non-existent-app', 'user');
      expect(hasRole).toBe(false);
    });
  });
  
  describe('getUserRoles', () => {
    it('should return correct roles for regular user', async () => {
      const roles = await getUserRoles(testUserId, 'ledgerlens');
      expect(roles).toEqual(['user']);
    });
    
    it('should return correct roles for admin', async () => {
      const roles = await getUserRoles(testAdminId, 'ledgerlens');
      expect(roles).toContain('admin');
      expect(roles).toContain('user');
      expect(roles.length).toBe(2);
    });
    
    it('should return empty array for user without grants', async () => {
      const [newUser] = await sql<{ person_id: string }[]>`
        INSERT INTO person (status) VALUES ('active') RETURNING person_id
      `;
      
      try {
        const roles = await getUserRoles(newUser.person_id, 'ledgerlens');
        expect(roles).toEqual([]);
      } finally {
        await sql`DELETE FROM person WHERE person_id = ${newUser.person_id}`;
      }
    });
  });
  
  describe('isAdmin', () => {
    it('should return true for admin user', async () => {
      const admin = await isAdmin(testAdminId);
      expect(admin).toBe(true);
    });
    
    it('should return false for regular user', async () => {
      const admin = await isAdmin(testUserId);
      expect(admin).toBe(false);
    });
    
    it('should return false for non-existent user', async () => {
      const fakeUserId = '00000000-0000-0000-0000-000000000000';
      const admin = await isAdmin(fakeUserId);
      expect(admin).toBe(false);
    });
  });
  
  describe('Role Inheritance', () => {
    it('should allow admin to have user permissions', async () => {
      const hasUserRole = await userHasRole(testAdminId, 'ledgerlens', 'user');
      expect(hasUserRole).toBe(true);
    });
    
    it('should not allow user to have admin permissions', async () => {
      const hasAdminRole = await userHasRole(testUserId, 'ledgerlens', 'admin');
      expect(hasAdminRole).toBe(false);
    });
  });
  
  describe('Multiple Roles', () => {
    it('should support users with multiple roles', async () => {
      const [multiRoleUser] = await sql<{ person_id: string }[]>`
        INSERT INTO person (status) VALUES ('active') RETURNING person_id
      `;
      
      try {
        await sql`
          INSERT INTO app_grant (person_id, app_id, roles)
          VALUES (${multiRoleUser.person_id}, 'ledgerlens', ARRAY['user', 'support-readonly', 'moderator'])
        `;
        
        const roles = await getUserRoles(multiRoleUser.person_id, 'ledgerlens');
        
        expect(roles).toContain('user');
        expect(roles).toContain('support-readonly');
        expect(roles).toContain('moderator');
        expect(roles.length).toBe(3);
        
        expect(await userHasRole(multiRoleUser.person_id, 'ledgerlens', 'user')).toBe(true);
        expect(await userHasRole(multiRoleUser.person_id, 'ledgerlens', 'support-readonly')).toBe(true);
        expect(await userHasRole(multiRoleUser.person_id, 'ledgerlens', 'moderator')).toBe(true);
        expect(await userHasRole(multiRoleUser.person_id, 'ledgerlens', 'admin')).toBe(false);
      } finally {
        await sql`DELETE FROM person WHERE person_id = ${multiRoleUser.person_id}`;
      }
    });
  });
  
  describe('App Isolation', () => {
    it('should isolate roles per app', async () => {
      const [crossAppUser] = await sql<{ person_id: string }[]>`
        INSERT INTO person (status) VALUES ('active') RETURNING person_id
      `;
      
      try {
        // Grant admin in ledgerlens
        await sql`
          INSERT INTO app_grant (person_id, app_id, roles)
          VALUES (${crossAppUser.person_id}, 'ledgerlens', ARRAY['admin'])
        `;
        
        // Grant only user in another supported app
        await sql`
          INSERT INTO app_grant (person_id, app_id, roles)
          VALUES (${crossAppUser.person_id}, 'nihon_quest', ARRAY['user'])
        `;
        
        // Should be admin in ledgerlens
        expect(await userHasRole(crossAppUser.person_id, 'ledgerlens', 'admin')).toBe(true);
        expect(await userHasRole(crossAppUser.person_id, 'ledgerlens', 'user')).toBe(false);
        
        // Should only be user in the other app
        expect(await userHasRole(crossAppUser.person_id, 'nihon_quest', 'user')).toBe(true);
        expect(await userHasRole(crossAppUser.person_id, 'nihon_quest', 'admin')).toBe(false);
      } finally {
        await sql`DELETE FROM person WHERE person_id = ${crossAppUser.person_id}`;
      }
    });
  });
  
  describe('Role Updates', () => {
    it('should reflect role changes immediately', async () => {
      const [dynamicUser] = await sql<{ person_id: string }[]>`
        INSERT INTO person (status) VALUES ('active') RETURNING person_id
      `;
      
      try {
        // Start with user role
        await sql`
          INSERT INTO app_grant (person_id, app_id, roles)
          VALUES (${dynamicUser.person_id}, 'ledgerlens', ARRAY['user'])
        `;
        
        expect(await isAdmin(dynamicUser.person_id)).toBe(false);
        
        // Promote to admin
        await sql`
          UPDATE app_grant
          SET roles = ARRAY['admin', 'user']
          WHERE person_id = ${dynamicUser.person_id} AND app_id = 'ledgerlens'
        `;
        
        expect(await isAdmin(dynamicUser.person_id)).toBe(true);
        
        // Demote back to user
        await sql`
          UPDATE app_grant
          SET roles = ARRAY['user']
          WHERE person_id = ${dynamicUser.person_id} AND app_id = 'ledgerlens'
        `;
        
        expect(await isAdmin(dynamicUser.person_id)).toBe(false);
      } finally {
        await sql`DELETE FROM person WHERE person_id = ${dynamicUser.person_id}`;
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
