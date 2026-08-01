/**
 * NextAuth configuration with Okta OIDC + Profile Service integration.
 * Includes RBAC via app_grant table.
 *
 * Profile linking runs in the jwt callback (not only signIn) so a Profile/Neon
 * failure cannot prevent the Auth.js session cookie from being issued.
 */

import NextAuth from 'next-auth';
import Okta from 'next-auth/providers/okta';
import { getProfileClient } from '@/infra/profile';
import { mapOktaClaims, systemRolesFromGroups } from '@platform/auth-okta';
import { sql } from '@/lib/db';

const oktaScopes =
  (process.env.OKTA_SCOPES || 'openid profile email')
    .split(/\s+/)
    .filter((s) => s && s !== 'groups')
    .join(' ') || 'openid profile email';

async function ensureAppGrant(personId: string, roles: string[]) {
  const existingGrant = await sql<{ grant_id: string; roles: string[] }[]>`
    SELECT grant_id, roles FROM app_grant
    WHERE person_id = ${personId}
    AND app_id = 'ledgerlens'
    AND org_id IS NULL
  `;

  if (existingGrant.length === 0) {
    await sql`
      INSERT INTO app_grant (person_id, app_id, roles)
      VALUES (${personId}, 'ledgerlens', ${roles})
    `;
    return roles;
  }

  const mergedRoles = [...new Set([...existingGrant[0].roles, ...roles])];
  await sql`
    UPDATE app_grant
    SET roles = ${mergedRoles}
    WHERE grant_id = ${existingGrant[0].grant_id}
  `;
  return mergedRoles;
}

/**
 * IMPORTANT: Never fall back to example.okta.com / build-placeholder.
 * Use the official Okta provider so Auth.js includes required `state` + PKCE.
 * Strip `groups` from scopes — Okta default auth server rejects it with invalid_scope.
 */
export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  providers: [
    Okta({
      clientId: process.env.OKTA_CLIENT_ID,
      clientSecret: process.env.OKTA_CLIENT_SECRET,
      issuer: process.env.OKTA_ISSUER,
      checks: ['pkce', 'state'],
      authorization: {
        params: {
          scope: oktaScopes,
        },
      },
      profile(profile) {
        const mapped = mapOktaClaims(profile as Record<string, unknown>);
        return {
          id: mapped.external_sub,
          email: mapped.verified_email,
          name: mapped.display_name,
          image: null,
          oktaSub: mapped.external_sub,
          groups: mapped.groups,
          givenName: mapped.given_name ?? undefined,
          familyName: mapped.family_name ?? undefined,
        };
      },
    }),
  ],

  callbacks: {
    async jwt({ token, user, account, profile, trigger, session }) {
      if (user) {
        token.oktaSub = user.oktaSub;
        token.groups = user.groups ?? [];
        token.givenName = user.givenName;
        token.familyName = user.familyName;
        // Prefer Neon person id when already resolved; else keep Okta sub until resolve.
        if (user.personId) token.personId = user.personId;
        token.displayName = user.displayName ?? user.name ?? null;
        token.avatarUri = user.avatarUri ?? null;
        token.profileError = Boolean(user.profileError);
      }

      // First login only — account/profile are set on the initial OAuth callback.
      if (account && profile) {
        try {
          const oktaProfile = mapOktaClaims(profile as Record<string, unknown>);
          const profileClient = getProfileClient();
          const resolved = await profileClient.resolve({
            idp: 'okta',
            external_sub: oktaProfile.external_sub,
            assurance_level: oktaProfile.assurance_level,
            aal: oktaProfile.aal,
            verified_email: oktaProfile.verified_email,
            given_name: oktaProfile.given_name,
            family_name: oktaProfile.family_name,
            display_name: oktaProfile.display_name,
            allow_standalone_consumer: true,
          });

          token.personId = resolved.person_id;
          token.id = resolved.person_id;
          token.displayName = resolved.display_name;
          token.avatarUri = resolved.avatar_uri;
          token.oktaSub = oktaProfile.external_sub;
          token.groups = oktaProfile.groups;
          token.profileError = false;

          const roles = systemRolesFromGroups(oktaProfile.groups);
          if (roles.length === 0) roles.push('user');

          try {
            token.roles = await ensureAppGrant(resolved.person_id, roles);
          } catch (grantErr) {
            console.error('[auth] app_grant upsert failed', grantErr);
            token.roles = roles;
          }
        } catch (err) {
          // Never let Profile Service / Neon kill the session cookie.
          console.error('[auth] resolveProfile failed', err);
          token.personId = null;
          token.profileError = true;
          token.roles = token.roles ?? ['user'];
        }
      }

      if (trigger === 'update') {
        if (session?.displayName !== undefined) token.displayName = session.displayName;
        if (session?.avatarUri !== undefined) token.avatarUri = session.avatarUri;
        if (session?.avatarUrl !== undefined) token.avatarUri = session.avatarUrl;
      }

      // Refresh roles from Neon when we have a person id (best-effort).
      if (token.personId) {
        try {
          const grants = await sql<{ roles: string[] }[]>`
            SELECT roles FROM app_grant
            WHERE person_id = ${token.personId as string}
            AND app_id = 'ledgerlens'
          `;
          token.roles = grants.length > 0 ? grants[0].roles : ['user'];
        } catch (error) {
          console.error('[auth] Failed to fetch roles:', error);
          token.roles = (token.roles as string[] | undefined) ?? ['user'];
        }
      }

      return token;
    },

    async session({ session, token }) {
      // Prefer personId; fall back to legacy token.id from earlier auth builds.
      const personId =
        (token.personId as string | null | undefined) ??
        (typeof token.id === 'string' ? token.id : null) ??
        null;
      session.user.id = personId ?? (token.sub as string) ?? session.user.id;
      session.user.personId = personId;
      session.user.oktaSub = token.oktaSub as string | undefined;
      session.user.groups = (token.groups as string[]) ?? [];
      session.user.roles = (token.roles as string[]) ?? [];
      session.user.givenName = token.givenName as string | undefined;
      session.user.familyName = token.familyName as string | undefined;
      session.user.displayName = (token.displayName as string | null) ?? null;
      session.user.avatarUri = (token.avatarUri as string | null) ?? null;
      session.profileError = Boolean(token.profileError);
      return session;
    },
  },

  pages: {
    signIn: '/login',
    error: '/auth/error',
  },

  session: {
    strategy: 'jwt',
    maxAge: 30 * 24 * 60 * 60, // 30 days
    updateAge: 24 * 60 * 60, // silently refresh at most once per day
  },

  debug: process.env.NODE_ENV === 'development',
});
