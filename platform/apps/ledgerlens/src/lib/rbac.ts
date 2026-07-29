/**
 * Role-Based Access Control (RBAC) Utilities
 * Provides helpers for checking user roles and permissions
 */

import { Session } from 'next-auth';

export type UserRole = 'admin' | 'user' | 'readonly';

export interface RBACSession extends Session {
  user: Session['user'] & {
    id: string;
    roles?: string[];
  };
}

/**
 * Check if user has admin role
 */
export function isAdmin(session: RBACSession | null): boolean {
  if (!session?.user?.roles) return false;
  return session.user.roles.includes('admin');
}

/**
 * Check if user has specific role
 */
export function hasRole(session: RBACSession | null, role: UserRole): boolean {
  if (!session?.user?.roles) return false;
  return session.user.roles.includes(role);
}

/**
 * Check if user has any of the specified roles
 */
export function hasAnyRole(session: RBACSession | null, roles: UserRole[]): boolean {
  if (!session?.user?.roles) return false;
  return roles.some((role) => session.user.roles?.includes(role));
}

/**
 * Check if user has all of the specified roles
 */
export function hasAllRoles(session: RBACSession | null, roles: UserRole[]): boolean {
  if (!session?.user?.roles) return false;
  return roles.every((role) => session.user.roles?.includes(role));
}

/**
 * Get user's highest priority role
 * Priority: admin > user > readonly
 */
export function getHighestRole(session: RBACSession | null): UserRole | null {
  if (!session?.user?.roles) return null;
  
  if (session.user.roles.includes('admin')) return 'admin';
  if (session.user.roles.includes('user')) return 'user';
  if (session.user.roles.includes('readonly')) return 'readonly';
  
  return null;
}

/**
 * Check if user can access admin routes
 */
export function canAccessAdmin(session: RBACSession | null): boolean {
  return isAdmin(session);
}

/**
 * Check if user can edit/modify data
 */
export function canEdit(session: RBACSession | null): boolean {
  if (!session?.user?.roles) return false;
  return session.user.roles.includes('admin') || session.user.roles.includes('user');
}

/**
 * Check if user is authenticated
 */
export function isAuthenticated(session: RBACSession | null): boolean {
  return !!session?.user?.id;
}

/**
 * Get user display name
 */
export function getUserDisplayName(session: RBACSession | null): string {
  if (!session?.user) return 'Guest';
  return session.user.name || session.user.email || 'User';
}

/**
 * Format roles for display
 */
export function formatRoles(roles: string[] | undefined): string {
  if (!roles || roles.length === 0) return 'No roles';
  return roles.map((role) => role.charAt(0).toUpperCase() + role.slice(1)).join(', ');
}
