# Quick Start Implementation Guide

**Get Enhanced Architecture Running in 2 Hours**

---

## Prerequisites

```bash
# Verify you have
node --version    # v22+
npm --version     # v10+
psql --version    # PostgreSQL 17+
docker --version  # Latest
```

---

## Step 1: Database Setup (15 minutes)

### Option A: Docker (Recommended for Development)

```bash
# Create docker-compose.yml
cat > docker-compose.yml <<'EOF'
services:
  postgres:
    image: postgres:17
    environment:
      POSTGRES_DB: veteransconnect
      POSTGRES_USER: vc_user
      POSTGRES_PASSWORD: changeme_in_production
    ports:
      - "5432:5432"
    volumes:
      - pgdata:/var/lib/postgresql/data

  keycloak:
    image: quay.io/keycloak/keycloak:26.0
    command: start-dev
    environment:
      KC_BOOTSTRAP_ADMIN_USERNAME: admin
      KC_BOOTSTRAP_ADMIN_PASSWORD: changeme
      KC_DB: postgres
      KC_DB_URL: jdbc:postgresql://postgres:5432/keycloak
      KC_DB_USERNAME: vc_user
      KC_DB_PASSWORD: changeme_in_production
    ports:
      - "8080:8080"
    depends_on:
      - postgres

  valkey:
    image: valkey/valkey:8
    ports:
      - "6379:6379"

volumes:
  pgdata:
EOF

# Start services
docker-compose up -d

# Wait for services to be ready
sleep 10

# Verify
docker-compose ps
```

### Option B: Local PostgreSQL

```bash
# Create database
createdb veteransconnect

# Or with psql
psql -c "CREATE DATABASE veteransconnect;"
```

---

## Step 2: Run Database Migration (5 minutes)

```bash
# Set connection string
export DATABASE_URL="postgresql://vc_user:changeme_in_production@localhost:5432/veteransconnect"

# Run migration
psql $DATABASE_URL < prisma/migrations/001_enhanced_architecture.sql

# Verify tables
psql $DATABASE_URL -c "\dt"

# Should see:
# organizations, users, user_identities, teams, roles, permissions,
# role_permissions, memberships, team_members, user_profiles,
# user_preferences, sessions, audit_logs
```

---

## Step 3: Install Dependencies (2 minutes)

```bash
# Install new dependencies
npm install jose@latest nanoid@latest

# Verify
npm list | grep -E "jose|nanoid"
```

---

## Step 4: Environment Setup (5 minutes)

```bash
# Update .env
cat >> .env <<'EOF'

# ============================================
# Enhanced Architecture
# ============================================

# Database (already configured)
DATABASE_URL="postgresql://vc_user:changeme_in_production@localhost:5432/veteransconnect"

# Keycloak (if using)
KEYCLOAK_URL=http://localhost:8080
KEYCLOAK_REALM=osaka-oaks
KEYCLOAK_CLIENT_ID=veteransconnect
KEYCLOAK_CLIENT_SECRET=your-client-secret-here

# Okta (if using - optional)
# OKTA_ORG_URL=https://dev-12345.okta.com
# OKTA_CLIENT_ID=0oa...
# OKTA_CLIENT_SECRET=...

# Login.gov (existing - keep as-is)
LOGIN_GOV_CLIENT_ID=${LOGIN_GOV_CLIENT_ID}
LOGIN_GOV_PRIVATE_KEY=${LOGIN_GOV_PRIVATE_KEY}
LOGIN_GOV_ENV=sandbox

# Session
SESSION_SECRET=$(openssl rand -base64 32)
EOF

# Generate session secret if needed
if ! grep -q "SESSION_SECRET=" .env; then
  echo "SESSION_SECRET=$(openssl rand -base64 32)" >> .env
fi
```

---

## Step 5: Configure Keycloak (10 minutes)

### Open Keycloak Admin Console

```bash
# Open in browser
open http://localhost:8080

# Login with:
# Username: admin
# Password: changeme
```

### Create Realm

1. Click **"Create realm"**
2. Name: `osaka-oaks`
3. Click **"Create"**

### Create Client

1. Go to **Clients → Create client**
2. Client ID: `veteransconnect`
3. Click **"Next"**
4. Enable **"Client authentication"**
5. Enable **"Standard flow"**
6. Enable **"Direct access grants"**
7. Click **"Next"**
8. Valid redirect URIs: `http://localhost:3003/api/auth/keycloak/callback`
9. Web origins: `http://localhost:3003`
10. Click **"Save"**

### Get Client Secret

1. Go to **Clients → veteransconnect → Credentials**
2. Copy **"Client secret"**
3. Update `.env`:
   ```bash
   KEYCLOAK_CLIENT_SECRET=paste-secret-here
   ```

### Create Test User

1. Go to **Users → Add user**
2. Username: `testuser`
3. Email: `test@example.com`
4. Email verified: **ON**
5. Click **"Create"**
6. Go to **Credentials** tab
7. Click **"Set password"**
8. Password: `testpass123`
9. Temporary: **OFF**
10. Click **"Save"**

---

## Step 6: Create Identity Provider (20 minutes)

```typescript
// src/lib/identity/providers/keycloak.ts
import { IdentityProvider, AuthParams, TokenSet, Claims } from '../types';
import * as jose from 'jose';

export interface KeycloakConfig {
  url: string;
  realm: string;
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
    url.searchParams.set('scope', 'openid profile email');
    url.searchParams.set('state', params.state);
    url.searchParams.set('nonce', params.nonce);
    return url.toString();
  }

  async exchangeCode(code: string): Promise<TokenSet> {
    const response = await fetch(`${this.issuer}/protocol/openid-connect/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        client_id: this.config.clientId,
        client_secret: this.config.clientSecret!,
        redirect_uri: `${process.env.NEXT_PUBLIC_APP_URL}/api/auth/keycloak/callback`,
      }),
    });

    if (!response.ok) {
      throw new Error(`Token exchange failed: ${await response.text()}`);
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
        client_secret: this.config.clientSecret!,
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
        client_secret: this.config.clientSecret!,
      }),
    });
  }
}
```

---

## Step 7: Create Auth Route (15 minutes)

```typescript
// app/api/auth/keycloak/login/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { KeycloakProvider } from '@/lib/identity/providers/keycloak';
import { nanoid } from 'nanoid';

const provider = new KeycloakProvider({
  url: process.env.KEYCLOAK_URL!,
  realm: process.env.KEYCLOAK_REALM!,
  clientId: process.env.KEYCLOAK_CLIENT_ID!,
  clientSecret: process.env.KEYCLOAK_CLIENT_SECRET,
});

export async function GET(request: NextRequest) {
  const state = nanoid();
  const nonce = nanoid();

  const authUrl = provider.buildAuthorizationUrl({
    state,
    nonce,
    redirectUri: `${process.env.NEXT_PUBLIC_APP_URL}/api/auth/keycloak/callback`,
  });

  // Store state and nonce in session cookie
  const response = NextResponse.redirect(authUrl);
  response.cookies.set('oauth_state', state, { httpOnly: true, maxAge: 600 });
  response.cookies.set('oauth_nonce', nonce, { httpOnly: true, maxAge: 600 });

  return response;
}
```

```typescript
// app/api/auth/keycloak/callback/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { KeycloakProvider } from '@/lib/identity/providers/keycloak';
import { PrismaClient } from '@prisma/client';

const provider = new KeycloakProvider({
  url: process.env.KEYCLOAK_URL!,
  realm: process.env.KEYCLOAK_REALM!,
  clientId: process.env.KEYCLOAK_CLIENT_ID!,
  clientSecret: process.env.KEYCLOAK_CLIENT_SECRET,
});

const prisma = new PrismaClient();

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get('code');
  const state = searchParams.get('state');

  // Verify state
  const storedState = request.cookies.get('oauth_state')?.value;
  if (state !== storedState) {
    return new Response('Invalid state', { status: 400 });
  }

  // Exchange code for tokens
  const tokenSet = await provider.exchangeCode(code!);
  const claims = await provider.verifyToken(tokenSet.id_token!);

  // Find or create user
  let user = await prisma.user.findUnique({
    where: { email: claims.email! },
  });

  if (!user) {
    user = await prisma.user.create({
      data: {
        email: claims.email!,
        email_verified: claims.email_verified || false,
        display_name: claims.name,
        given_name: claims.given_name,
        family_name: claims.family_name,
      },
    });

    // Create identity link
    await prisma.userIdentity.create({
      data: {
        user_id: user.id,
        provider: 'keycloak',
        external_sub: claims.sub,
        email: claims.email!,
        email_verified: claims.email_verified || false,
        ial: 'IAL1',
        last_used_at: new Date(),
      },
    });
  }

  // Create session
  const session = await prisma.session.create({
    data: {
      user_id: user.id,
      token: nanoid(32),
      provider: 'keycloak',
      expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
    },
  });

  // Set session cookie
  const response = NextResponse.redirect(new URL('/dashboard', request.url));
  response.cookies.set('session_token', session.token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60,
  });

  return response;
}
```

---

## Step 8: Test the Flow (10 minutes)

```bash
# Start development server
npm run dev

# Open browser
open http://localhost:3003/api/auth/keycloak/login
```

**Expected flow:**

1. Redirects to Keycloak login page
2. Login with `testuser` / `testpass123`
3. Redirects back to your app at `/dashboard`
4. Session cookie is set
5. User record created in database

**Verify in database:**

```sql
-- Check user was created
SELECT * FROM users WHERE email = 'test@example.com';

-- Check identity was linked
SELECT * FROM user_identities WHERE provider = 'keycloak';

-- Check session was created
SELECT * FROM sessions ORDER BY created_at DESC LIMIT 1;
```

---

## Step 9: Add Login Button (5 minutes)

```tsx
// app/page.tsx (add to your homepage)
export default function Home() {
  return (
    <div>
      <h1>Osaka Oaks Veterans Connect</h1>

      {/* Existing Login.gov button */}
      <a href="/api/auth/login-gov" className="btn btn-primary">
        Veteran Login (Login.gov)
      </a>

      {/* New Keycloak button */}
      <a href="/api/auth/keycloak/login" className="btn btn-secondary">
        Staff Login (Keycloak)
      </a>
    </div>
  );
}
```

---

## Step 10: Verify Everything Works (10 minutes)

### Checklist

- [ ] **Database migration** — All tables created
- [ ] **Seed data** — Permissions and roles exist
- [ ] **Keycloak** — Realm and client configured
- [ ] **Test user** — Created in Keycloak
- [ ] **Environment** — All variables set
- [ ] **Identity provider** — Keycloak provider file created
- [ ] **Auth routes** — Login and callback routes created
- [ ] **Login flow** — Can login with test user
- [ ] **User creation** — User record in database
- [ ] **Session** — Session cookie set and valid

### Verification SQL

```sql
-- Show all users
SELECT id, email, display_name, created_at FROM users;

-- Show identities per user
SELECT u.email, ui.provider, ui.external_sub, ui.last_used_at
FROM users u
JOIN user_identities ui ON ui.user_id = u.id
ORDER BY u.email;

-- Show active sessions
SELECT u.email, s.provider, s.created_at, s.expires_at
FROM sessions s
JOIN users u ON u.id = s.user_id
WHERE s.expires_at > NOW()
ORDER BY s.created_at DESC;

-- Show available roles
SELECT name, description FROM roles WHERE organization_id IS NULL;

-- Show permissions
SELECT resource, action, description FROM permissions
ORDER BY resource, action;
```

---

## Troubleshooting

### Database Connection Issues

```bash
# Test connection
psql $DATABASE_URL -c "SELECT version();"

# If connection refused, check:
docker-compose ps                    # Services running?
docker-compose logs postgres         # Any errors?
```

### Keycloak Not Accessible

```bash
# Check Keycloak logs
docker-compose logs keycloak

# Restart Keycloak
docker-compose restart keycloak

# Wait 30 seconds, then try again
sleep 30 && open http://localhost:8080
```

### Token Exchange Fails

```typescript
// Add detailed logging
console.log('Token request:', {
  url: `${this.issuer}/protocol/openid-connect/token`,
  body: { grant_type: 'authorization_code', code: code.substring(0, 10) + '...' },
});

const response = await fetch(/* ... */);
console.log('Token response status:', response.status);
const text = await response.text();
console.log('Token response:', text);
```

### User Not Created

```typescript
// Log claims
console.log('Received claims:', JSON.stringify(claims, null, 2));

// Check email
if (!claims.email) {
  throw new Error('No email in claims');
}
```

---

## Next Steps

After verifying the basic flow works:

1. **Add Okta** — Follow same pattern as Keycloak
2. **Implement RBAC** — Add permission guards
3. **Create admin UI** — Manage users, roles, permissions
4. **Add audit logging** — Intercept all mutations
5. **Profile management** — CRUD endpoints for profiles
6. **Team management** — Create/manage teams

See `FULL_STACK_ENHANCEMENT_DELIVERED.md` for complete roadmap.

---

## Quick Reference

### Common Commands

```bash
# Start services
docker-compose up -d

# Stop services
docker-compose down

# View logs
docker-compose logs -f

# Database shell
psql $DATABASE_URL

# Run migration
psql $DATABASE_URL < prisma/migrations/001_enhanced_architecture.sql

# Reset database (DANGER)
docker-compose down -v
docker-compose up -d
sleep 10
psql $DATABASE_URL < prisma/migrations/001_enhanced_architecture.sql
```

### Useful SQL

```sql
-- Count tables
SELECT COUNT(*) FROM information_schema.tables
WHERE table_schema = 'public';

-- Show table sizes
SELECT
  schemaname,
  tablename,
  pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename))
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;

-- Recent audit logs
SELECT action, resource_type, created_at
FROM audit_logs
ORDER BY created_at DESC
LIMIT 10;
```

---

**Total Time:** ~2 hours  
**Result:** Working authentication system with pluggable providers  
**Status:** ✅ Ready for production hardening
