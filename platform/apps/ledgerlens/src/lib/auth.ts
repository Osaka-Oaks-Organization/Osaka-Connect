/**
 * NextAuth authentication utilities
 * Exports auth, signIn, signOut helpers for use in server components and middleware
 */

import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import type { OIDCConfig } from 'next-auth/providers/index';
import { getProfileClient } from '@/infra/profile';
import { oktaConfigFromEnv, mapOktaClaims, systemRolesFromGroups } from '@platform/auth-okta';
import { normalizeRoles, resolveDemoPerson, upsertLedgerGrant } from '@/lib/identity';
import { ledgerlensOktaIssuer } from '@/lib/okta-issuer';

/**
 * Preview users open the git alias, not the unique VERCEL_URL host.
 * Pinning AUTH_URL to VERCEL_URL makes NextAuth return Configuration and
 * bounce Sign in with Okta off the alias. Prefer the branch alias; otherwise
 * leave AUTH_URL unset so trustHost uses the incoming Host header.
 */
function bindVercelAuthUrl() {
  process.env.AUTH_TRUST_HOST = 'true';
  if (!process.env.AUTH_SECRET && process.env.NEXTAUTH_SECRET) {
    process.env.AUTH_SECRET = process.env.NEXTAUTH_SECRET;
  }

  if (process.env.VERCEL_ENV === 'production') return;

  if (process.env.VERCEL) {
    const branch = process.env.VERCEL_BRANCH_URL;
    if (branch) {
      const origin = branch.startsWith('http') ? branch : `https://${branch}`;
      process.env.AUTH_URL = origin;
      process.env.NEXTAUTH_URL = origin;
    }
    return;
  }

  // Local: keep .env NEXTAUTH_URL. Wiping it makes Auth.js emit a state Okta rejects.
  const local =
    process.env.AUTH_URL || process.env.NEXTAUTH_URL || 'http://localhost:3001';
  process.env.AUTH_URL = local;
  process.env.NEXTAUTH_URL = local;
}
bindVercelAuthUrl();

const rawOkta = oktaConfigFromEnv(process.env);
const oktaConfig = { ...rawOkta, issuer: ledgerlensOktaIssuer(rawOkta.issuer) };
/** Okta requires `state`, but rejects Auth.js JWT states. PKCE binds the callback. */
const oktaAuthorizeState = `ll${crypto.randomUUID().replace(/-/g, '')}`;
const ENABLE_DEMO_LOGIN =
  process.env.ENABLE_DEMO_LOGIN === 'true' ||
  process.env.DEMO_LOGIN === 'true' ||
  process.env.AUTH_DEMO === 'true';
const oktaReady = Boolean(oktaConfig.issuer && oktaConfig.clientId && oktaConfig.clientSecret);

// Demo users for testing (only active when ENABLE_DEMO_LOGIN=true)
const DEMO_USERS = [
  {
    id: 'demo-user-1',
    email: 'demo@ledgerlens.local',
    password: 'demo123',
    name: 'Demo User',
    givenName: 'Demo',
    familyName: 'User',
    roles: ['user'],
  },
  {
    id: 'demo-admin-1',
    email: 'admin@ledgerlens.local',
    password: 'admin123',
    name: 'Admin User',
    givenName: 'Admin',
    familyName: 'User',
    roles: ['user', 'admin'],
  },
];

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  secret: process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET,
  providers: [
    // Demo credentials provider (for testing only)
    ...(ENABLE_DEMO_LOGIN
      ? [
          Credentials({
            id: 'credentials',
            name: 'Demo Login',
            credentials: {
              email: { label: 'Email', type: 'email' },
              password: { label: 'Password', type: 'password' },
            },
            async authorize(credentials) {
              if (!credentials?.email || !credentials?.password) {
                return null;
              }

              const user = DEMO_USERS.find(
                (u) => u.email === credentials.email && u.password === credentials.password
              );

              if (!user) {
                return null;
              }

              return {
                id: user.id,
                email: user.email,
                name: user.name,
                givenName: user.givenName,
                familyName: user.familyName,
                roles: user.roles,
                groups: [],
                oktaSub: 'demo',
                isDemo: true,
              };
            },
          }),
        ]
      : []),

    ...(oktaReady
      ? [
          {
            id: 'okta',
            name: 'Okta',
            type: 'oidc',
            clientId: oktaConfig.clientId,
            clientSecret: oktaConfig.clientSecret,
            issuer: oktaConfig.issuer,
            // Do not use next-auth/providers/okta: it defaults checks to
            // ['pkce','state'] and Auth.js deep-merges arrays, so state cannot
            // be removed. That state value is a JWT; Okta Integrator returns 400.
            checks: ['pkce'],
            authorization: {
              url: `${oktaConfig.issuer}/v1/authorize`,
              params: {
                scope: oktaConfig.scopes.join(' '),
                state: oktaAuthorizeState,
              },
            },
            token: `${oktaConfig.issuer}/v1/token`,
            userinfo: `${oktaConfig.issuer}/v1/userinfo`,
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
                isDemo: false,
              };
            },
          } as OIDCConfig<Record<string, unknown>>,
        ]
      : []),
  ],

  callbacks: {
    async signIn({ user, account, profile }) {
      try {
        if (account?.provider === 'credentials' || (user as { isDemo?: boolean }).isDemo) {
          const demo = DEMO_USERS.find((u) => u.email === user.email) ?? DEMO_USERS[0];
          try {
            const resolved = await resolveDemoPerson(demo);
            user.id = resolved.person_id;
            user.oktaSub = demo.id;
            user.givenName = resolved.given_name ?? demo.givenName;
            user.familyName = resolved.family_name ?? demo.familyName;
            user.name = resolved.display_name ?? demo.name;
            const roles = normalizeRoles([
              ...demo.roles,
              ...(resolved.grants.find((g) => g.app_id === 'ledgerlens')?.roles ?? []),
            ]);
            (user as { roles?: string[] }).roles = roles;
            await upsertLedgerGrant(resolved.person_id, roles);
          } catch (error) {
            console.warn('[Auth] Demo profile resolve failed; using local demo id:', error);
            user.id = demo.id;
            user.oktaSub = demo.id;
            (user as { roles?: string[] }).roles = normalizeRoles(demo.roles);
          }
          return true;
        }

        const oktaProfile = mapOktaClaims(profile as Record<string, unknown>);
        const roles = normalizeRoles(systemRolesFromGroups(oktaProfile.groups));
        (user as { roles?: string[] }).roles = roles;
        user.oktaSub = oktaProfile.external_sub;

        try {
          const resolvedProfile = await getProfileClient().resolve({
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
          const grantRoles = normalizeRoles([
            ...roles,
            ...(resolvedProfile.grants.find((g) => g.app_id === 'ledgerlens')?.roles ?? []),
          ]);
          (user as { roles?: string[] }).roles = grantRoles;
          await upsertLedgerGrant(resolvedProfile.person_id, grantRoles);
        } catch (error) {
          console.warn('[Auth] Profile resolve failed; using Okta sub until Profile Service is healthy:', error);
          user.id = oktaProfile.external_sub;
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
        token.isDemo = (user as any).isDemo || false;

        if ((user as { roles?: string[] }).roles) {
          token.roles = normalizeRoles((user as { roles: string[] }).roles);
        }
      }

      if (token.isDemo || (Array.isArray(token.roles) && token.roles.length > 0)) {
        return token;
      }

      if (token.id && !token.isDemo) {
        try {
          const { sql } = await import('@/lib/db');
          const grants = await sql`
            SELECT roles FROM app_grant
            WHERE person_id = ${token.id as string}
            AND app_id = 'ledgerlens'
          `;
          if (grants.length > 0) {
            token.roles = normalizeRoles(grants[0].roles as string[]);
          } else if (!token.roles) {
            token.roles = ['user'];
          }
        } catch (error) {
          console.warn('[Auth] Failed to fetch roles:', error);
          if (!token.roles) token.roles = ['user'];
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
        session.user.isDemo = Boolean(token.isDemo);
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

  // Do not enable in local dev: Auth.js logs the Okta client secret.
  debug: process.env.AUTH_DEBUG === 'true',
});
