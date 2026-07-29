const PROFILE_SERVICE_URL = process.env.NEXT_PUBLIC_PROFILE_SERVICE_URL || 'http://localhost:3100';

export interface AppGrant {
  grant_id: string;
  person_id: string;
  app_id: string;
  roles: string[];
  org_id?: string;
  granted_at: string;
  expires_at?: string;
}

export interface Profile {
  person_id: string;
  display_name?: string;
  given_name?: string;
  family_name?: string;
  locale: 'en' | 'ja' | 'es';
  timezone: string;
  avatar_uri?: string;
  primary_email?: string;
  preferences: Record<string, unknown>;
}

export function getPersonId(): string | null {
  if (typeof window === 'undefined') return null;
  return sessionStorage.getItem('person_id');
}

export function getUserProfile(): Profile | null {
  if (typeof window === 'undefined') return null;
  const profile = sessionStorage.getItem('user_profile');
  return profile ? JSON.parse(profile) : null;
}

export function getUserRoles(): string[] {
  if (typeof window === 'undefined') return [];
  const roles = sessionStorage.getItem('user_roles');
  return roles ? JSON.parse(roles) : [];
}

export function getAppGrant(): AppGrant | null {
  if (typeof window === 'undefined') return null;
  const grant = sessionStorage.getItem('app_grant');
  return grant ? JSON.parse(grant) : null;
}

export function hasRole(role: string): boolean {
  const roles = getUserRoles();
  return roles.includes(role);
}

export function isAdmin(): boolean {
  return hasRole('admin');
}

export function isStaff(): boolean {
  return hasRole('staff') || hasRole('admin');
}

export async function checkAppAccess(personId: string, appId: string = 'vc_staff'): Promise<AppGrant> {
  const response = await fetch(
    `${PROFILE_SERVICE_URL}/v1/profile/${personId}/access/${appId}`,
    {
      headers: {
        'Content-Type': 'application/json',
      },
    }
  );

  if (!response.ok) {
    throw new Error('Access denied');
  }

  const data = await response.json();
  return data.grant;
}

export async function requireRole(role: string): Promise<void> {
  const grant = getAppGrant();
  
  if (!grant || !grant.roles.includes(role)) {
    throw new Error(`Insufficient permissions: ${role} required`);
  }
}

export async function requireAnyRole(roles: string[]): Promise<void> {
  const grant = getAppGrant();
  
  if (!grant || !roles.some(r => grant.roles.includes(r))) {
    throw new Error(`Insufficient permissions: one of [${roles.join(', ')}] required`);
  }
}

export function logout(): void {
  if (typeof window === 'undefined') return;
  
  sessionStorage.removeItem('person_id');
  sessionStorage.removeItem('user_profile');
  sessionStorage.removeItem('user_roles');
  sessionStorage.removeItem('app_grant');
  
  window.location.href = '/';
}
