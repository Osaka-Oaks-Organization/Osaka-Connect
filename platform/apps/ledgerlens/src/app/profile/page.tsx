/**
 * User Profile Page
 * Displays user information, roles, and account details
 */

import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { formatRoles } from '@/lib/rbac';
import Link from 'next/link';
import { getProfileClient } from '@/infra/profile';
import { ProfileEditor } from '@/components/profile-editor';
import type { ProfileResponse } from '@platform/profile-client';

export default async function ProfilePage() {
  const session = await auth();

  if (!session) {
    redirect('/login?callbackUrl=/profile');
  }

  const { user } = session;
  let remote: ProfileResponse | null = null;
  try {
    remote = await getProfileClient().getProfile(user.id);
  } catch {
    remote = null;
  }

  const displayName = remote?.display_name || user.name || '';
  const givenName = remote?.given_name || user.givenName || '';
  const familyName = remote?.family_name || user.familyName || '';
  const lookupKey = remote?.active_link
    ? `${remote.active_link.idp}:${remote.active_link.external_sub}`
    : user.oktaSub || 'Not linked';

  return (
    <div className="container mx-auto p-6 max-w-4xl">
      <div className="mb-6">
        <Link
          href="/workspace"
          className="text-primary hover:underline flex items-center gap-2"
        >
          <span className="material-symbols-outlined text-sm">arrow_back</span>
          Back to Workspace
        </Link>
      </div>

      <div className="bg-surface-container border border-outline-variant rounded-lg p-8">
        <div className="flex items-start gap-6 mb-8">
          <div className="w-24 h-24 rounded-full bg-primary text-on-primary flex items-center justify-center text-3xl font-bold">
            {displayName
              ? displayName
                  .split(' ')
                  .map((n) => n[0])
                  .join('')
                  .toUpperCase()
                  .slice(0, 2)
              : 'U'}
          </div>
          <div className="flex-1">
            <h1 className="text-3xl font-bold mb-2">{displayName || 'User'}</h1>
            <p className="text-lg text-on-surface-variant mb-4">{user.email}</p>
            <div className="flex gap-2 flex-wrap">
              {user.roles?.map((role) => (
                <span
                  key={role}
                  className={`px-3 py-1 rounded-full text-sm font-medium ${
                    role === 'admin'
                      ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                      : 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
                  }`}
                >
                  {role.charAt(0).toUpperCase() + role.slice(1)}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <div className="bg-surface border border-outline-variant rounded-lg p-6">
            <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
              <span className="material-symbols-outlined">person</span>
              Personal Information
            </h2>
            <dl className="space-y-3">
              <div>
                <dt className="text-sm font-medium text-on-surface-variant">
                  Full Name
                </dt>
                <dd className="mt-1 text-base">{displayName || 'Not provided'}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-on-surface-variant">
                  Email Address
                </dt>
                <dd className="mt-1 text-base">{user.email || 'Not provided'}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-on-surface-variant">
                  Given Name
                </dt>
                <dd className="mt-1 text-base">
                  {givenName || 'Not provided'}
                </dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-on-surface-variant">
                  Family Name
                </dt>
                <dd className="mt-1 text-base">
                  {familyName || 'Not provided'}
                </dd>
              </div>
            </dl>
          </div>

          <div className="bg-surface border border-outline-variant rounded-lg p-6">
            <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
              <span className="material-symbols-outlined">shield</span>
              Account Access
            </h2>
            <dl className="space-y-3">
              <div>
                <dt className="text-sm font-medium text-on-surface-variant">
                  Person ID
                </dt>
                <dd className="mt-1 text-base font-mono text-sm break-all">
                  {user.id}
                </dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-on-surface-variant">
                  Identity link
                </dt>
                <dd className="mt-1 text-base font-mono text-sm break-all">
                  {lookupKey}
                </dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-on-surface-variant">
                  Roles
                </dt>
                <dd className="mt-1 text-base">
                  {formatRoles(user.roles)}
                </dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-on-surface-variant">
                  Okta / IdP subject
                </dt>
                <dd className="mt-1 text-base font-mono text-sm break-all">
                  {remote?.active_link?.external_sub || user.oktaSub || 'Not available'}
                </dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-on-surface-variant">
                  Groups
                </dt>
                <dd className="mt-1 text-base">
                  {user.groups && user.groups.length > 0
                    ? user.groups.join(', ')
                    : 'No groups'}
                </dd>
              </div>
            </dl>
          </div>
        </div>

        <ProfileEditor
          personId={user.id}
          remote={remote}
          initial={{
            display_name: displayName,
            given_name: givenName,
            family_name: familyName,
            locale: remote?.locale || 'en',
            timezone: remote?.timezone || 'America/Chicago',
          }}
        />

        <div className="mt-8 p-6 bg-surface-container-high border border-outline-variant rounded-lg">
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
            <span className="material-symbols-outlined">security</span>
            Authentication Details
          </h2>
          <p className="text-sm text-on-surface-variant mb-4">
            Sign-in resolves the IdP subject into a canonical <code>person_id</code>.
            App tables store that UUID only. Demo login uses a firebase consumer
            link so routing tests still create a real profile row.
          </p>
          <div className="flex gap-3">
            <Link
              href="/settings"
              className="px-4 py-2 bg-primary text-on-primary rounded-lg font-medium hover:bg-primary-container transition-colors"
            >
              Account Settings
            </Link>
            <Link
              href="/api/auth/signout"
              className="px-4 py-2 bg-red-600 text-white rounded-lg font-medium hover:bg-red-700 transition-colors"
            >
              Sign Out
            </Link>
          </div>
        </div>

        <ProfileEditor
          personId={user.id}
          remote={remote}
          initial={{
            display_name: displayName,
            given_name: givenName,
            family_name: familyName,
            locale: remote?.locale || 'en',
            timezone: remote?.timezone || 'America/Chicago',
          }}
        />

        {user.roles?.includes('admin') && (
          <div className="mt-8 p-6 bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-lg">
            <h2 className="text-xl font-bold mb-4 flex items-center gap-2 text-red-800 dark:text-red-200">
              <span className="material-symbols-outlined">admin_panel_settings</span>
              Administrator Access
            </h2>
            <p className="text-sm text-red-700 dark:text-red-300 mb-4">
              You have administrator privileges. You can access all routes and
              perform administrative actions.
            </p>
            <Link
              href="/admin"
              className="inline-flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg font-medium hover:bg-red-700 transition-colors"
            >
              <span className="material-symbols-outlined text-sm">
                admin_panel_settings
              </span>
              Admin Dashboard
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
