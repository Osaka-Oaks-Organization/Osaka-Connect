/**
 * NextAuth configuration with Okta OIDC + Profile Service integration
 * Includes RBAC via app_grant table
 */

import NextAuth from 'next-auth';
import type { OIDCConfig } from 'next-auth/providers/index';
import { getProfileClient } from '@/infra/profile';
import { oktaConfigFromEnv, mapOktaClaims, systemRolesFromGroups } from '@platform/auth-okta';
import { sql } from '@/lib/db';

// Allow Next.js build/page-data collection without real Okta secrets.
const oktaConfig = process.env.OKTA_ORG_URL
  ? oktaConfigFromEnv(process.env)
  : {
      orgUrl: 'https://example.okta.com',
      issuer: 'https://example.okta.com/oauth2/default',
      clientId: 'build-placeholder',
      clientSecret: 'build-placeholder',
      redirectUri: 'http://localhost:3001/api/auth/callback/okta',
      scopes: ['openid', 'profile', 'email', 'groups'],
    };

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    // Okta OIDC Provider
    {
      id: 'okta',
      name: 'Okta',
      type: 'oidc',
      issuer: oktaConfig.issuer,
      clientId: oktaConfig.clientId,
      clientSecret: oktaConfig.clientSecret,
      authorization: {
        params: {
          scope: oktaConfig.scopes.join(' '),
        },
      },
      profile(profile) {
        // Map Okta claims to standardized format
        const mapped = mapOktaClaims(profile);
        
        return {
          id: mapped.external_sub,
          email: mapped.verified_email,
          name: mapped.display_name,
          image: null,
          // Store additional Okta data
          oktaSub: mapped.external_sub,
          groups: mapped.groups,
          givenName: mapped.given_name,
          familyName: mapped.family_name,
        };
      },
    } as OIDCConfig<any>,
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
        
        // Map Okta groups to system roles
        const roles = systemRolesFromGroups(oktaProfile.groups);
        
        // Default to 'user' role if no groups matched
        if (roles.length === 0) {
          roles.push('user');
        }
        
        console.log('[Auth] Assigning roles:', roles);
        
        // Check if app_grant already exists
        const existingGrant = await sql<{ id: string; roles: string[] }[]>`
          SELECT id, roles FROM app_grant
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
            WHERE id = ${existingGrant[0].id}
          `;
          console.log('[Auth] Updated app_grant with merged roles:', mergedRoles);
        }
        
        return true;
      } catch (error) {
        console.error('[Auth] Sign-in failed:', error);
        return false;
      }
    },

    /**
     * Called whenever a JWT is created or updated
     * Store person_id and roles in the token
     */
    async jwt({ token, user, account, trigger }) {
      // On initial sign-in, add person_id from user object
      if (user) {
        token.id = user.id;
        token.oktaSub = user.oktaSub;
        token.groups = user.groups;
        token.givenName = user.givenName;
        token.familyName = user.familyName;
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
      }
      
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
  },
  
  debug: process.env.NODE_ENV === 'development',
});

