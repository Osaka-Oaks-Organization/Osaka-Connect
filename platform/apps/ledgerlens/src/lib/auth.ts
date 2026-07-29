/**
 * NextAuth authentication utilities
 * Exports auth, signIn, signOut helpers for use in server components and middleware
 */

import NextAuth from 'next-auth';
import type { OIDCConfig } from 'next-auth/providers/index';
import { getProfileClient } from '@/infra/profile';
import { oktaConfigFromEnv, mapOktaClaims, systemRolesFromGroups } from '@platform/auth-okta';
import { sql } from '@/lib/db';

const oktaConfig = oktaConfigFromEnv(process.env);

export const { auth, signIn, signOut } = NextAuth({
  providers: [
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
        const mapped = mapOktaClaims(profile);
        
        return {
          id: mapped.external_sub,
          email: mapped.verified_email,
          name: mapped.display_name,
          image: null,
          oktaSub: mapped.external_sub,
          groups: mapped.groups,
          givenName: mapped.given_name,
          familyName: mapped.family_name,
        };
      },
    } as OIDCConfig<any>,
  ],
  
  callbacks: {
    async signIn({ user, account, profile }) {
      try {
        const profileClient = getProfileClient();
        const oktaProfile = mapOktaClaims(profile as Record<string, unknown>);
        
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

        user.id = resolvedProfile.person_id;
        
        const roles = systemRolesFromGroups(oktaProfile.groups);
        if (roles.length === 0) {
          roles.push('user');
        }
        
        const existingGrant = await sql`
          SELECT id, roles FROM app_grant
          WHERE person_id = ${resolvedProfile.person_id}
          AND app_id = 'ledgerlens'
          AND org_id IS NULL
        `;
        
        if (existingGrant.length === 0) {
          await sql`
            INSERT INTO app_grant (person_id, app_id, roles)
            VALUES (${resolvedProfile.person_id}, 'ledgerlens', ${roles})
          `;
        } else {
          const currentRoles = existingGrant[0].roles;
          const mergedRoles = [...new Set([...currentRoles, ...roles])];
          
          await sql`
            UPDATE app_grant
            SET roles = ${mergedRoles}
            WHERE id = ${existingGrant[0].id}
          `;
        }
        
        return true;
      } catch (error) {
        console.error('[Auth] Sign-in failed:', error);
        return false;
      }
    },

    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.oktaSub = user.oktaSub;
        token.groups = user.groups;
        token.givenName = user.givenName;
        token.familyName = user.familyName;
      }
      
      if (token.id) {
        try {
          const grants = await sql`
            SELECT roles FROM app_grant
            WHERE person_id = ${token.id as string}
            AND app_id = 'ledgerlens'
          `;
          
          if (grants.length > 0) {
            token.roles = grants[0].roles;
          } else {
            token.roles = ['user'];
          }
        } catch (error) {
          console.error('[Auth] Failed to fetch roles:', error);
          token.roles = ['user'];
        }
      }
      
      return token;
    },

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
