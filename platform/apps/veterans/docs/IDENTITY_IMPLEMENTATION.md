# Identity Layer Implementation Guide

**Pluggable Authentication for Multi-Provider Support**

> **VeteransConnect as-built (read first):**  
> Operational setup, CLI, and sandbox API live in **[IDENTITY_BROKER_SETUP.md](./IDENTITY_BROKER_SETUP.md)**.  
> Locked planes: citizen = Login.gov / ID.me (IAL2); workforce = Okta — see **[PLATFORM_STACK_LOCK.md](./PLATFORM_STACK_LOCK.md)**.  
> Code: `src/ports/identity.ts`, `src/infra/identity-broker.ts`, `app/api/identity/broker/route.ts`, `scripts/identity-cli.ts`.  
> Do **not** replace citizen IdPs with Keycloak for this product.

---

## Architecture Overview

```
Identity Providers          Abstraction Layer          Application
──────────────────         ─────────────────          ────────────

Keycloak     ─────┐
                  │
Okta         ─────┤──→  IdentityProvider  ──→  Auth Service  ──→  NestJS
                  │      Interface                                  Guards
Login.gov    ─────┤
                  │
Azure AD     ─────┘
```

---

## Step 1: Provider Interface

```typescript
// src/lib/identity/types.ts

export interface AuthParams {
  state: string;
  nonce: string;
  codeChallenge?: string;
  redirectUri: string;
  scopes?: string[];
  acr?: string; // Authentication Context Reference
}

export interface TokenSet {
  access_token: string;
  id_token?: string;
  refresh_token?: string;
  token_type: string;
  expires_in: number;
  scope?: string;
}

export interface Claims {
  sub: string;
  iss: string;
  aud: string | string[];
  exp: number;
  iat: number;
  email?: string;
  email_verified?: boolean;
  name?: string;
  given_name?: string;
  family_name?: string;
  groups?: string[];
  roles?: string[];

  // Federal identity attributes
  ial?: 'IAL1' | 'IAL2' | 'IAL3';
  aal?: 'AAL1' | 'AAL2' | 'AAL3';
  acr?: string;
  amr?: string[]; // Authentication Method References
}

export interface IdentityProvider {
  readonly name: string;
  readonly type: string;

  // OAuth2/OIDC flow
  buildAuthorizationUrl(params: AuthParams): string;
  exchangeCode(code: string, codeVerifier?: string): Promise<TokenSet>;
  verifyToken(token: string): Promise<Claims>;
  refreshToken(refreshToken: string): Promise<TokenSet>;
  revokeToken(token: string): Promise<void>;

  // Provider-specific
  getUserInfo?(accessToken: string): Promise<Record<string, unknown>>;
  getPublicKeys?(): Promise<Record<string, unknown>[]>;
}

export interface MappedIdentity {
  provider: string;
  external_sub: string;
  email: string;
  email_verified: boolean;
  given_name: string | null;
  family_name: string | null;
  display_name: string | null;
  ial: 'IAL1' | 'IAL2' | 'IAL3';
  aal: 'AAL1' | 'AAL2' | 'AAL3' | null;
  groups: string[];
  metadata: Record<string, unknown>;
}
```

---

## Step 2: Keycloak Provider

```typescript
// src/lib/identity/providers/keycloak.ts

import { IdentityProvider, AuthParams, TokenSet, Claims } from '../types';
import * as jose from 'jose';

export interface KeycloakConfig {
  url: string; // https://auth.example.com
  realm: string; // osaka-oaks
  clientId: string;
  clientSecret?: string;
}

export class KeycloakProvider implements IdentityProvider {
  readonly name = 'keycloak';
  readonly type = 'keycloak';

  private config: KeycloakConfig;
  private issuer: string;

  constructor(config: KeycloakConfig) {
    this.config = config;
    this.issuer = `${config.url}/realms/${config.realm}`;
  }

  buildAuthorizationUrl(params: AuthParams): string {
    const url = new URL(`${this.issuer}/protocol/openid-connect/auth`);

    url.searchParams.set('client_id', this.config.clientId);
    url.searchParams.set('response_type', 'code');
    url.searchParams.set('redirect_uri', params.redirectUri);
    url.searchParams.set('scope', (params.scopes || ['openid', 'profile', 'email']).join(' '));
    url.searchParams.set('state', params.state);
    url.searchParams.set('nonce', params.nonce);

    if (params.codeChallenge) {
      url.searchParams.set('code_challenge', params.codeChallenge);
      url.searchParams.set('code_challenge_method', 'S256');
    }

    if (params.acr) {
      url.searchParams.set('acr_values', params.acr);
    }

    return url.toString();
  }

  async exchangeCode(code: string, codeVerifier?: string): Promise<TokenSet> {
    const response = await fetch(`${this.issuer}/protocol/openid-connect/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        client_id: this.config.clientId,
        ...(this.config.clientSecret && { client_secret: this.config.clientSecret }),
        ...(codeVerifier && { code_verifier: codeVerifier }),
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Token exchange failed: ${error}`);
    }

    return response.json();
  }

  async verifyToken(token: string): Promise<Claims> {
    const JWKS = jose.createRemoteJWKSet(new URL(`${this.issuer}/protocol/openid-connect/certs`));

    const { payload } = await jose.jwtVerify(token, JWKS, {
      issuer: this.issuer,
      audience: this.config.clientId,
    });

    return payload as Claims;
  }

  async refreshToken(refreshToken: string): Promise<TokenSet> {
    const response = await fetch(`${this.issuer}/protocol/openid-connect/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: refreshToken,
        client_id: this.config.clientId,
        ...(this.config.clientSecret && { client_secret: this.config.clientSecret }),
      }),
    });

    if (!response.ok) {
      throw new Error('Token refresh failed');
    }

    return response.json();
  }

  async revokeToken(token: string): Promise<void> {
    await fetch(`${this.issuer}/protocol/openid-connect/revoke`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        token,
        client_id: this.config.clientId,
        ...(this.config.clientSecret && { client_secret: this.config.clientSecret }),
      }),
    });
  }

  async getUserInfo(accessToken: string): Promise<Record<string, unknown>> {
    const response = await fetch(`${this.issuer}/protocol/openid-connect/userinfo`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!response.ok) {
      throw new Error('Failed to fetch user info');
    }

    return response.json();
  }
}
```

---

## Step 3: Okta Provider

```typescript
// src/lib/identity/providers/okta.ts

import { IdentityProvider, AuthParams, TokenSet, Claims } from '../types';
import * as jose from 'jose';

export interface OktaConfig {
  orgUrl: string; // https://dev-12345.okta.com
  clientId: string;
  clientSecret?: string;
  authorizationServerId?: string; // 'default' or custom
}

export class OktaProvider implements IdentityProvider {
  readonly name = 'okta';
  readonly type = 'okta';

  private config: OktaConfig;
  private issuer: string;

  constructor(config: OktaConfig) {
    this.config = config;
    const authServer = config.authorizationServerId || 'default';
    this.issuer = `${config.orgUrl}/oauth2/${authServer}`;
  }

  buildAuthorizationUrl(params: AuthParams): string {
    const url = new URL(`${this.issuer}/v1/authorize`);

    url.searchParams.set('client_id', this.config.clientId);
    url.searchParams.set('response_type', 'code');
    url.searchParams.set('redirect_uri', params.redirectUri);
    url.searchParams.set(
      'scope',
      (params.scopes || ['openid', 'profile', 'email', 'groups']).join(' ')
    );
    url.searchParams.set('state', params.state);
    url.searchParams.set('nonce', params.nonce);

    if (params.codeChallenge) {
      url.searchParams.set('code_challenge', params.codeChallenge);
      url.searchParams.set('code_challenge_method', 'S256');
    }

    return url.toString();
  }

  async exchangeCode(code: string, codeVerifier?: string): Promise<TokenSet> {
    const response = await fetch(`${this.issuer}/v1/token`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        ...(this.config.clientSecret && {
          Authorization: `Basic ${Buffer.from(`${this.config.clientId}:${this.config.clientSecret}`).toString('base64')}`,
        }),
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        client_id: this.config.clientId,
        redirect_uri: params.redirectUri, // Must match authorization request
        ...(codeVerifier && { code_verifier: codeVerifier }),
      }),
    });

    if (!response.ok) {
      throw new Error(`Token exchange failed: ${await response.text()}`);
    }

    return response.json();
  }

  async verifyToken(token: string): Promise<Claims> {
    const JWKS = jose.createRemoteJWKSet(new URL(`${this.issuer}/v1/keys`));

    const { payload } = await jose.jwtVerify(token, JWKS, {
      issuer: this.issuer,
      audience: 'api://default', // Okta default audience
    });

    return payload as Claims;
  }

  async refreshToken(refreshToken: string): Promise<TokenSet> {
    const response = await fetch(`${this.issuer}/v1/token`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        ...(this.config.clientSecret && {
          Authorization: `Basic ${Buffer.from(`${this.config.clientId}:${this.config.clientSecret}`).toString('base64')}`,
        }),
      },
      body: new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: refreshToken,
        client_id: this.config.clientId,
        scope: 'openid profile email groups',
      }),
    });

    if (!response.ok) {
      throw new Error('Token refresh failed');
    }

    return response.json();
  }

  async revokeToken(token: string): Promise<void> {
    await fetch(`${this.issuer}/v1/revoke`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        ...(this.config.clientSecret && {
          Authorization: `Basic ${Buffer.from(`${this.config.clientId}:${this.config.clientSecret}`).toString('base64')}`,
        }),
      },
      body: new URLSearchParams({
        token,
        client_id: this.config.clientId,
        token_type_hint: 'access_token',
      }),
    });
  }
}
```

---

## Step 4: Login.gov Provider (Reuse Existing)

```typescript
// src/lib/identity/providers/login-gov.ts

import { IdentityProvider, AuthParams, TokenSet, Claims } from '../types';
import { buildAuthorizationUrl as buildLoginGovUrl, mapFederalClaims } from '../../auth-federal';

export class LoginGovProvider implements IdentityProvider {
  readonly name = 'login_gov';
  readonly type = 'federal';

  // Implementation using your existing auth-federal.ts
  // ... (adapt existing code to match interface)
}
```

---

## Step 5: Identity Service (NestJS)

```typescript
// src/identity/identity.service.ts

import { Injectable } from '@nestjs/common';
import { IdentityProviderRegistry } from './registry';
import { PrismaService } from '../prisma/prisma.service';
import type { MappedIdentity } from './types';

@Injectable()
export class IdentityService {
  constructor(
    private registry: IdentityProviderRegistry,
    private prisma: PrismaService
  ) {}

  /**
   * Exchange authorization code for tokens
   */
  async exchangeCode(providerName: string, code: string, codeVerifier?: string) {
    const provider = this.registry.get(providerName);
    const tokenSet = await provider.exchangeCode(code, codeVerifier);

    // Verify and decode ID token
    const claims = await provider.verifyToken(tokenSet.id_token || tokenSet.access_token);

    return { tokenSet, claims };
  }

  /**
   * Map provider claims to internal user
   */
  async mapToUser(providerName: string, claims: Record<string, unknown>) {
    const identity = this.mapClaims(providerName, claims);

    // Find or create user
    let user = await this.prisma.user.findUnique({
      where: { email: identity.email },
      include: { identities: true },
    });

    if (!user) {
      // Create new user
      user = await this.prisma.user.create({
        data: {
          email: identity.email,
          email_verified: identity.email_verified,
          display_name: identity.display_name,
          given_name: identity.given_name,
          family_name: identity.family_name,
          identities: {
            create: {
              provider: providerName,
              external_sub: identity.external_sub,
              email: identity.email,
              email_verified: identity.email_verified,
              ial: identity.ial,
              aal: identity.aal,
              metadata: identity.metadata,
              last_used_at: new Date(),
            },
          },
        },
        include: { identities: true },
      });
    } else {
      // Link identity if new
      const existingIdentity = user.identities.find(
        (i) => i.provider === providerName && i.external_sub === identity.external_sub
      );

      if (!existingIdentity) {
        await this.prisma.userIdentity.create({
          data: {
            user_id: user.id,
            provider: providerName,
            external_sub: identity.external_sub,
            email: identity.email,
            email_verified: identity.email_verified,
            ial: identity.ial,
            aal: identity.aal,
            metadata: identity.metadata,
            last_used_at: new Date(),
          },
        });
      } else {
        // Update last used
        await this.prisma.userIdentity.update({
          where: { id: existingIdentity.id },
          data: { last_used_at: new Date() },
        });
      }
    }

    return user;
  }

  private mapClaims(provider: string, claims: Record<string, unknown>): MappedIdentity {
    // Common mapping logic
    return {
      provider,
      external_sub: String(claims.sub),
      email: String(claims.email || ''),
      email_verified: Boolean(claims.email_verified),
      given_name: (claims.given_name as string) || null,
      family_name: (claims.family_name as string) || null,
      display_name: (claims.name as string) || null,
      ial: (claims.ial as any) || 'IAL1',
      aal: (claims.aal as any) || null,
      groups: Array.isArray(claims.groups) ? claims.groups.map(String) : [],
      metadata: claims,
    };
  }
}
```

---

## Step 6: Auth Module (NestJS)

```typescript
// src/auth/auth.module.ts

import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { IdentityModule } from '../identity/identity.module';
import { SessionService } from './session.service';

@Module({
  imports: [IdentityModule],
  controllers: [AuthController],
  providers: [AuthService, SessionService],
  exports: [AuthService],
})
export class AuthModule {}
```

```typescript
// src/auth/auth.controller.ts

import { Controller, Get, Query, Res, Req, Param } from '@nestjs/common';
import { Response, Request } from 'express';
import { AuthService } from './auth.service';
import { IdentityService } from '../identity/identity.service';

@Controller('auth')
export class AuthController {
  constructor(
    private authService: AuthService,
    private identityService: IdentityService
  ) {}

  /**
   * Initiate login with any provider
   * GET /api/auth/:provider/login
   */
  @Get(':provider/login')
  async login(@Param('provider') provider: string, @Res() res: Response, @Req() req: Request) {
    const { authUrl, state, codeVerifier } = await this.authService.initiateLogin(
      provider,
      `${req.protocol}://${req.get('host')}/api/auth/${provider}/callback`
    );

    // Store state and code_verifier in session
    req.session.oauth_state = state;
    req.session.code_verifier = codeVerifier;

    res.redirect(authUrl);
  }

  /**
   * OAuth callback
   * GET /api/auth/:provider/callback?code=...&state=...
   */
  @Get(':provider/callback')
  async callback(
    @Param('provider') provider: string,
    @Query('code') code: string,
    @Query('state') state: string,
    @Req() req: Request,
    @Res() res: Response
  ) {
    // Verify state
    if (state !== req.session.oauth_state) {
      throw new Error('Invalid state parameter');
    }

    // Exchange code
    const { tokenSet, claims } = await this.identityService.exchangeCode(
      provider,
      code,
      req.session.code_verifier
    );

    // Map to user
    const user = await this.identityService.mapToUser(provider, claims);

    // Create session
    const session = await this.authService.createSession(user.id, provider, {
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });

    // Set session cookie
    res.cookie('session_token', session.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 1000 * 60 * 60 * 24 * 7, // 7 days
    });

    // Clean up session
    delete req.session.oauth_state;
    delete req.session.code_verifier;

    res.redirect('/dashboard');
  }

  /**
   * Logout
   * POST /api/auth/logout
   */
  @Get('logout')
  async logout(@Req() req: Request, @Res() res: Response) {
    const token = req.cookies.session_token;

    if (token) {
      await this.authService.revokeSession(token);
    }

    res.clearCookie('session_token');
    res.redirect('/');
  }
}
```

---

## Step 7: Session Service

```typescript
// src/auth/session.service.ts

import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { randomBytes } from 'crypto';

@Injectable()
export class SessionService {
  constructor(private prisma: PrismaService) {}

  async create(userId: string, provider: string, metadata: Record<string, any>) {
    const token = randomBytes(32).toString('base64url');
    const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 7); // 7 days

    return this.prisma.session.create({
      data: {
        user_id: userId,
        token,
        provider,
        ip_address: metadata.ip,
        user_agent: metadata.userAgent,
        device_type: this.detectDeviceType(metadata.userAgent),
        expires_at: expiresAt,
      },
    });
  }

  async findByToken(token: string) {
    return this.prisma.session.findUnique({
      where: { token },
      include: {
        user: {
          include: {
            memberships: {
              include: {
                role: {
                  include: {
                    permissions: {
                      include: { permission: true },
                    },
                  },
                },
                organization: true,
              },
            },
          },
        },
      },
    });
  }

  async revoke(token: string) {
    await this.prisma.session.delete({
      where: { token },
    });
  }

  async revokeAllForUser(userId: string) {
    await this.prisma.session.deleteMany({
      where: { user_id: userId },
    });
  }

  async updateActivity(token: string) {
    await this.prisma.session.update({
      where: { token },
      data: { last_activity: new Date() },
    });
  }

  private detectDeviceType(userAgent: string): string {
    if (/mobile|android|iphone|ipad/i.test(userAgent)) return 'mobile';
    if (/tablet|ipad/i.test(userAgent)) return 'tablet';
    return 'desktop';
  }
}
```

---

## Step 8: Auth Guard

```typescript
// src/auth/guards/auth.guard.ts

import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { SessionService } from '../session.service';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private sessionService: SessionService) {}

  async canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const token = request.cookies.session_token;

    if (!token) {
      return false;
    }

    const session = await this.sessionService.findByToken(token);

    if (!session || session.expires_at < new Date()) {
      return false;
    }

    // Attach user to request
    request.user = session.user;
    request.session_id = session.id;

    // Update last activity (async, don't wait)
    this.sessionService.updateActivity(token).catch(() => {});

    return true;
  }
}
```

---

## Environment Configuration

```bash
# .env

# Keycloak (optional)
KEYCLOAK_URL=https://auth.osakaoaks.com
KEYCLOAK_REALM=osaka-oaks
KEYCLOAK_CLIENT_ID=veteransconnect
KEYCLOAK_CLIENT_SECRET=secret

# Okta (optional)
OKTA_ORG_URL=https://dev-12345.okta.com
OKTA_CLIENT_ID=0oa...
OKTA_CLIENT_SECRET=secret
OKTA_ISSUER=https://dev-12345.okta.com/oauth2/default

# Login.gov (existing)
LOGIN_GOV_CLIENT_ID=urn:gov:gsa:openidconnect:...
LOGIN_GOV_PRIVATE_KEY=-----BEGIN PRIVATE KEY-----...
LOGIN_GOV_ENV=sandbox

# ID.me (existing)
ID_ME_CLIENT_ID=...
ID_ME_CLIENT_SECRET=...

# Session
SESSION_SECRET=generate-a-strong-secret-here
```

---

## Testing

```typescript
// test/identity.e2e-spec.ts

describe('Identity System (e2e)', () => {
  it('should login with Keycloak', async () => {
    const { authUrl } = await authService.initiateLogin(
      'keycloak',
      'http://localhost:3000/callback'
    );
    expect(authUrl).toContain('keycloak');
  });

  it('should exchange code and create session', async () => {
    const code = 'mock_code';
    const user = await identityService.mapToUser('keycloak', mockClaims);
    expect(user.email).toBe('test@example.com');
  });

  it('should support multiple identities per user', async () => {
    const user = await prisma.user.findUnique({
      where: { email: 'test@example.com' },
      include: { identities: true },
    });

    expect(user.identities).toHaveLength(2); // Keycloak + Okta
  });
});
```

---

## Migration Guide

### From Current System

1. **Keep existing federal IdP support** — Login.gov and ID.me already work
2. **Add Keycloak as internal option** — For admin/staff users
3. **Map external_sub to person_id** — Use `user_identities` table as bridge
4. **Preserve audit logs** — Update to reference `user_id` instead of `person_id`

### Migration Script

```sql
-- Add identity mapping table
CREATE TABLE user_identities (/* see schema above */);

-- Migrate existing users
INSERT INTO users (id, email, display_name, created_at)
SELECT
  person_id::UUID,
  email,
  display_name,
  created_at
FROM app_membership;

-- Create identity records for existing veterans
INSERT INTO user_identities (user_id, provider, external_sub, email, ial)
SELECT
  person_id::UUID,
  'login_gov',  -- or 'id_me' based on your data
  person_id,    -- external_sub was person_id
  email,
  'IAL2'
FROM app_membership
WHERE email IS NOT NULL;
```

---

**Next Steps:**

1. Implement Keycloak provider
2. Test with existing Login.gov flow
3. Add Okta for internal users
4. Migrate audit logs to new schema

---

**Status:** ✅ Ready for implementation  
**Estimated effort:** 3-5 days for full identity layer
