/**
 * NextAuth configuration with Okta OIDC + Profile Service integration
 * Includes RBAC via app_grant table
 */

import NextAuth from 'next-auth';
import Okta from 'next-auth/providers/okta';
import { getProfileClient } from '@/infra/profile';
import { mapOktaClaims, systemRolesFromGroups } from '@platform/auth-okta';
import { sql } from '@/lib/db';

const oktaScopes = (process.env.OKTA_SCOPES || 'openid profile email')
  .split(/\s+/)
  .filter((s) => s && s !== 'groups')
  .join(' ') || 'openid profile email';

/**
 * IMPORTANT: Never fall back to example.okta.com / build-placeholder.
 * Use the official Okta provider so Auth.js includes required `state` + PKCE.
 * Strip `groups` from scopes — Okta default auth server rejects it with invalid_scope.
 */
export const { handlers, auth, signIn, signOut } = NextAuth({
  // Use the request host for callback URLs (osakaoaks.org vs *.vercel.app).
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
    /**
     * Called after successful sign-in
     * Creates/resolves user in Profile Service and grants roles
     */
    async signIn({ user, account, profile }) {
      try {
        console.log('[Auth] Sign-in attempt:', {
          userId: user.id,
          email: user.email,
        });
        
        // Get Profile Service client
        const profileClient = getProfileClient();
        
        // Map Okta claims
        const oktaProfile = mapOktaClaims(profile as Record<string, unknown>);
        
        console.log('[Auth] Mapped Okta profile:', {
          external_sub: oktaProfile.external_sub,
          email: oktaProfile.verified_email,
          groups: oktaProfile.groups,
        });
        
        // Resolve or create user in Profile Service
        const resolvedProfile = await profileClient.resolve({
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

        console.log('[Auth] Profile Service resolved user:', {
          person_id: resolvedProfile.person_id,
          status: resolvedProfile.status,
        });

        // Store person_id for use in JWT/session
        user.id = resolvedProfile.person_id;
        user.personId = resolvedProfile.person_id;
        user.displayName = resolvedProfile.display_name;
        user.avatarUri = resolvedProfile.avatar_uri;
        
        // Map Okta groups to system roles
        const roles = systemRolesFromGroups(oktaProfile.groups);
        
        // Default to 'user' role if no groups matched
        if (roles.length === 0) {
          roles.push('user');
        }
        
        console.log('[Auth] Assigning roles:', roles);
        
        // Check if app_grant already exists
        const existingGrant = await sql<{ grant_id: string; roles: string[] }[]>`
          SELECT grant_id, roles FROM app_grant
          WHERE person_id = ${resolvedProfile.person_id}
          AND app_id = 'ledgerlens'
          AND org_id IS NULL
        `;
        
        if (existingGrant.length === 0) {
          // Create new app_grant
          await sql`
            INSERT INTO app_grant (person_id, app_id, roles)
            VALUES (${resolvedProfile.person_id}, 'ledgerlens', ${roles})
          `;
          console.log('[Auth] Created new app_grant');
        } else {
          // Update existing roles (merge with existing)
          const currentRoles = existingGrant[0].roles;
          const mergedRoles = [...new Set([...currentRoles, ...roles])];
          
          await sql`
            UPDATE app_grant
            SET roles = ${mergedRoles}
            WHERE grant_id = ${existingGrant[0].grant_id}
          `;
          console.log('[Auth] Updated app_grant with merged roles:', mergedRoles);
        }
        
        return true;
      } catch (error) {
        console.error('[Auth] Sign-in failed:', error);
        // Okta authentication succeeded. Do not discard that session just
        // because Profile Service or Neon is temporarily unavailable.
        user.profileError = true;
        return true;
      }
    },

    /**
     * Called whenever a JWT is created or updated
     * Store person_id and roles in the token
     */
    async jwt({ token, user, trigger, session }) {
      // On initial sign-in, add person_id from user object
      if (user) {
        if (user.personId) token.id = user.personId;
        token.oktaSub = user.oktaSub;
        token.groups = user.groups;
        token.givenName = user.givenName;
        token.familyName = user.familyName;
        token.displayName = user.displayName ?? user.name ?? null;
        token.avatarUri = user.avatarUri ?? null;
        token.profileError = Boolean(user.profileError);
      }

      if (trigger === 'update') {
        if (session?.displayName !== undefined) token.displayName = session.displayName;
        if (session?.avatarUri !== undefined) token.avatarUri = session.avatarUri;
      }
      
      // On every request, refresh roles from database
      if (token.id) {
        try {
          const grants = await sql<{ roles: string[] }[]>`
            SELECT roles FROM app_grant
            WHERE person_id = ${token.id as string}
            AND app_id = 'ledgerlens'
          `;
          
          if (grants.length > 0) {
            token.roles = grants[0].roles;
          } else {
            token.roles = ['user']; // Default role
          }
        } catch (error) {
          console.error('[Auth] Failed to fetch roles:', error);
          token.roles = ['user'];
        }
      }
      
      return token;
    },

    /**
     * Called whenever session is checked
     * Expose person_id and roles to client
     */
    async session({ session, token }) {
      if (token?.id) {
        session.user.id = token.id as string;
        session.user.oktaSub = token.oktaSub as string;
        session.user.groups = token.groups as string[];
        session.user.roles = token.roles as string[];
        session.user.givenName = token.givenName as string;
        session.user.familyName = token.familyName as string;
        session.user.personId = token.id as string;
        session.user.displayName = (token.displayName as string | null) ?? null;
        session.user.avatarUri = (token.avatarUri as string | null) ?? null;
      }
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
    updateAge: 24 * 60 * 60, // refresh at most once per day
  },
  
  debug: process.env.NODE_ENV === 'development',
});
