# VeteransConnect Full Stack Setup

**Complete setup guide for the production-ready stack with Okta, Neon, Vercel, and modern UI.**

---

## Stack Overview

| Layer             | Technology                                     | Purpose              |
| ----------------- | ---------------------------------------------- | -------------------- |
| **UI**            | shadcn/ui + Tailwind CSS v4 + Radix UI         | Component system     |
| **Framework**     | Next.js 15 + TypeScript                        | React SSR/API routes |
| **Auth (IAM)**    | Okta (workforce) + Profile Service (canonical) | Multi-plane identity |
| **Database**      | Neon.tech (Postgres) + Prisma ORM              | Serverless Postgres  |
| **Authorization** | CASL (frontend) + RLS (database)               | RBAC enforcement     |
| **Deploy**        | Vercel (edge functions)                        | Zero-config deploy   |
| **Testing**       | Vitest + Playwright                            | Unit + E2E           |
| **CI/CD**         | GitLab CI + Husky hooks                        | Quality gates        |

---

## Prerequisites (All Installed ✅)

```bash
# Verify installations
okta --version        # Okta CLI for IAM
neonctl --version     # Neon.tech CLI for database
vercel --version      # Vercel CLI for deployment
node --version        # Node 20.x
```

---

## 1. Initialize Okta Workforce Plane

### Create Okta Developer Account

```bash
# Login or create account
okta login

# Register the veterans app
okta apps create

# Select:
# - Type: Web App
# - Framework: Next.js
# - Redirect URI: http://localhost:3003/api/auth/okta/callback
# - Post Logout URI: http://localhost:3003

# Save these values to .env.local:
# OKTA_ORG_URL=https://dev-xxxxx.okta.com
# OKTA_ISSUER=https://dev-xxxxx.okta.com/oauth2/default
# OKTA_CLIENT_ID=0oaxxxxx
# OKTA_CLIENT_SECRET=xxxxx
# OKTA_REDIRECT_URI=http://localhost:3003/api/auth/okta/callback
# (aliases OKTA_OAUTH2_* also work)
```

### Configure User Attributes & Groups

```bash
# Create groups for RBAC
okta groups create --name "veterans-users" --description "Regular veteran users"
okta groups create --name "veterans-staff" --description "VA staff members"
okta groups create --name "veterans-admin" --description "System administrators"

# Add custom profile attributes (via Admin Console)
# Navigate to: Directory → Profile Editor → User (default)
# Add custom attributes:
# - person_id (string, read-only) - links to Profile Service
# - assurance_level (string) - IAL2, IAL3
# - verified_email (string)
# - display_name (string)
```

---

## 2. Set Up Neon PostgreSQL

### Create Database

```bash
# Login to Neon
neonctl auth

# Create project
neonctl projects create --name veteransconnect --region us-east-2

# Save the connection string to .env.local:
# DATABASE_URL="postgresql://user:pass@ep-xxx.us-east-2.aws.neon.tech/neondb?sslmode=require"

# Create additional databases for development
neonctl branches create --name development --project-id <project-id>
neonctl branches create --name preview --project-id <project-id>
```

### Enable Extensions

```sql
-- Connect via psql or Neon SQL Editor
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";  -- For search
CREATE EXTENSION IF NOT EXISTS "pgcrypto";  -- For encryption
```

---

## 3. Install UI Dependencies

```bash
# Core Next.js + TypeScript already installed

# Add shadcn/ui (interactive setup)
npx shadcn@latest init

# Configuration:
# - TypeScript: Yes
# - Style: New York
# - Base color: Slate
# - CSS variables: Yes
# - Tailwind config: tailwind.config.js
# - Components: @/components
# - Utils: @/lib/utils
# - React Server Components: Yes
# - Icons: Lucide

# Install base components
npx shadcn@latest add button card form input label select textarea
npx shadcn@latest add table dialog dropdown-menu avatar badge tabs
npx shadcn@latest add alert toast navigation-menu separator skeleton

# Add data/state management
npm i @tanstack/react-query @tanstack/react-table
npm i react-hook-form @hookform/resolvers zod
npm i zustand  # Optional: client state

# Add RBAC frontend
npm i @casl/ability @casl/react

# Add Prisma ORM
npm i prisma @prisma/client
npm i -D prisma
```

---

## 4. Initialize Prisma with Neon

```bash
# Initialize Prisma
npx prisma init

# This creates:
# - prisma/schema.prisma
# - .env (if not exists)
```

### Update `prisma/schema.prisma`

```prisma
generator client {
  provider = "prisma-client-js"
  previewFeatures = ["driverAdapters"]
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
  directUrl = env("DIRECT_DATABASE_URL")  // For migrations
}

// Canonical user (links to Profile Service person_id)
model User {
  id            String   @id @default(uuid())
  personId      String   @unique @map("person_id")  // Profile Service FK
  oktaId        String?  @unique @map("okta_id")    // Workforce plane
  email         String   @unique
  displayName   String?  @map("display_name")
  role          Role     @default(USER)
  status        UserStatus @default(ACTIVE)
  createdAt     DateTime @default(now()) @map("created_at")
  updatedAt     DateTime @updatedAt @map("updated_at")

  // Relations
  cases         BenefitCase[]
  auditLogs     AuditLog[]

  @@map("users")
  @@index([personId])
  @@index([email])
  @@index([oktaId])
}

enum Role {
  USER
  STAFF
  ADMIN
}

enum UserStatus {
  ACTIVE
  SUSPENDED
  DELETED
}

// Benefit cases (domain data)
model BenefitCase {
  id            String   @id @default(uuid())
  userId        String   @map("user_id")
  user          User     @relation(fields: [userId], references: [id])
  caseNumber    String   @unique @map("case_number")
  caseType      String   @map("case_type")
  status        String
  filedAt       DateTime @map("filed_at")
  updatedAt     DateTime @updatedAt @map("updated_at")
  metadata      Json?

  @@map("benefit_cases")
  @@index([userId])
  @@index([caseNumber])
  @@index([status])
}

// Audit log for compliance
model AuditLog {
  id            String   @id @default(uuid())
  userId        String?  @map("user_id")
  user          User?    @relation(fields: [userId], references: [id])
  action        String
  resource      String
  resourceId    String?  @map("resource_id")
  ipAddress     String?  @map("ip_address")
  userAgent     String?  @map("user_agent")
  metadata      Json?
  createdAt     DateTime @default(now()) @map("created_at")

  @@map("audit_logs")
  @@index([userId])
  @@index([action])
  @@index([createdAt])
}
```

### Run Migrations

```bash
# Generate migration
npx prisma migrate dev --name init

# Generate Prisma Client
npx prisma generate

# Seed database (optional)
npx prisma db seed
```

---

## 5. Configure Environment Variables

### `.env.local` (never commit)

```bash
# Node
NODE_ENV=development
NEXT_PUBLIC_APP_URL=http://localhost:3003
PORT=3003

# Session
SESSION_SECRET=change-me-to-random-32-char-string-for-hmac-signing

# Neon PostgreSQL
DATABASE_URL="postgresql://user:pass@ep-xxx.us-east-2.aws.neon.tech/neondb?sslmode=require"
DIRECT_DATABASE_URL="postgresql://user:pass@ep-xxx.us-east-2.aws.neon.tech/neondb?sslmode=require"

# Profile Service (ADR-004 canonical identity)
PROFILE_SERVICE_URL=http://localhost:8787
PROFILE_SERVICE_API_KEY=dev-profile-api-key-change-me

# Okta (Workforce Plane)
OKTA_OAUTH2_ISSUER=https://dev-xxxxx.okta.com/oauth2/default
OKTA_OAUTH2_CLIENT_ID=0oaxxxxx
OKTA_OAUTH2_CLIENT_SECRET=xxxxx
OKTA_OAUTH2_REDIRECT_URI=http://localhost:3003/api/auth/callback/okta

# Login.gov (Citizen Plane - IAL2)
LOGINGOV_CLIENT_ID=urn:gov:gsa:openidconnect:profiles:sp:sso:veterans
LOGINGOV_ISSUER=https://idp.int.identitysandbox.gov
LOGINGOV_PRIVATE_KEY_PATH=./certs/logingov-sp.pem

# ID.me (Citizen Plane - IAL2)
IDME_CLIENT_ID=xxxxx
IDME_CLIENT_SECRET=xxxxx
IDME_ISSUER=https://api.idmelabs.com

# VA API Platform (Track B)
VA_API_URL=https://sandbox-api.va.gov
VA_API_KEY=xxxxx

# Vercel (deployment)
VERCEL_TOKEN=xxxxx
VERCEL_ORG_ID=team_xxxxx
VERCEL_PROJECT_ID=prj_xxxxx
```

### `.env.example` (commit this)

```bash
# Copy from .env.local with placeholder values
NODE_ENV=development
DATABASE_URL="postgresql://..."
# ... etc
```

---

## 6. Set Up Vercel Project

```bash
# Login to Vercel
vercel login

# Link project (from veterans directory)
vercel link

# Select or create:
# - Scope: Personal or Team
# - Link to existing project: No
# - Project name: veteransconnect
# - Directory: ./

# Add environment variables
vercel env add SESSION_SECRET production
vercel env add DATABASE_URL production
vercel env add OKTA_OAUTH2_CLIENT_SECRET production
# ... (add all secrets)

# Pull environment to local
vercel env pull .env.vercel

# Deploy preview
vercel

# Deploy production
vercel --prod
```

### `vercel.json` Configuration

```json
{
  "buildCommand": "npm run build",
  "devCommand": "npm run dev",
  "installCommand": "npm install",
  "framework": "nextjs",
  "regions": ["iad1"],
  "env": {
    "DATABASE_URL": "@database-url",
    "SESSION_SECRET": "@session-secret"
  },
  "build": {
    "env": {
      "NEXT_PUBLIC_APP_URL": "https://veteransconnect.vercel.app"
    }
  }
}
```

---

## 7. Implement RBAC (Role-Based Access Control)

### Define Abilities (`src/lib/casl.ts`)

```ts
import { AbilityBuilder, createMongoAbility, MongoAbility } from '@casl/ability';

type Actions = 'read' | 'create' | 'update' | 'delete' | 'manage';
type Subjects = 'Case' | 'User' | 'AuditLog' | 'all';

export type AppAbility = MongoAbility<[Actions, Subjects]>;

export function defineAbilitiesFor(user: { role: string }) {
  const { can, cannot, build } = new AbilityBuilder<AppAbility>(createMongoAbility);

  if (user.role === 'ADMIN') {
    can('manage', 'all');
  } else if (user.role === 'STAFF') {
    can('read', 'Case');
    can('read', 'User');
    can('read', 'AuditLog');
    can('update', 'Case');
  } else {
    // USER role
    can('read', 'Case', { userId: user.id });
    can('create', 'Case');
    can('update', 'Case', { userId: user.id });
  }

  return build();
}
```

### Middleware with RLS (`middleware.ts`)

```ts
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getToken } from 'next-auth/jwt';

export async function middleware(req: NextRequest) {
  const token = await getToken({ req });

  if (!token) {
    return NextResponse.redirect(new URL('/api/auth/signin', req.url));
  }

  // Set RLS context for Postgres
  const requestHeaders = new Headers(req.headers);
  requestHeaders.set('x-user-id', token.sub!);
  requestHeaders.set('x-user-role', token.role as string);
  requestHeaders.set('x-person-id', token.personId as string);

  return NextResponse.next({
    request: { headers: requestHeaders },
  });
}

export const config = {
  matcher: ['/dashboard/:path*', '/cases/:path*', '/admin/:path*', '/api/cases/:path*'],
};
```

### Postgres RLS Policies

```sql
-- Enable RLS
ALTER TABLE benefit_cases ENABLE ROW LEVEL SECURITY;

-- Users can only see their own cases
CREATE POLICY user_own_cases ON benefit_cases
  FOR SELECT
  TO authenticated
  USING (user_id = current_setting('app.user_id')::text);

-- Staff can see all cases
CREATE POLICY staff_all_cases ON benefit_cases
  FOR SELECT
  TO authenticated
  USING (
    current_setting('app.user_role')::text IN ('STAFF', 'ADMIN')
  );

-- Users can create cases
CREATE POLICY user_create_case ON benefit_cases
  FOR INSERT
  TO authenticated
  WITH CHECK (user_id = current_setting('app.user_id')::text);
```

---

## 8. Development Workflow

```bash
# Start Profile Service (separate terminal)
cd ../../services/profile
npm run dev  # Port 8787

# Start VeteransConnect
cd ../../apps/veterans
npm run dev  # Port 3003

# Run migrations
npx prisma migrate dev

# Open Prisma Studio (DB GUI)
npx prisma studio  # Port 5555

# Run tests
npm test            # Unit tests
npm run test:smoke  # Smoke tests (needs app running)

# Lint and format
npm run lint
npm run format

# Build for production
npm run build

# Deploy preview
vercel

# Deploy production
vercel --prod
```

---

## 9. Key Files Structure

```
apps/veterans/
├── prisma/
│   ├── schema.prisma          # Database schema
│   ├── migrations/            # SQL migrations
│   └── seed.ts                # Seed data
├── src/
│   ├── app/                   # Next.js App Router
│   │   ├── (auth)/
│   │   │   └── signin/page.tsx
│   │   ├── dashboard/
│   │   │   └── page.tsx
│   │   ├── cases/
│   │   │   ├── page.tsx
│   │   │   └── [id]/page.tsx
│   │   └── api/
│   │       ├── auth/[...nextauth]/route.ts
│   │       ├── cases/route.ts
│   │       └── users/route.ts
│   ├── components/
│   │   ├── ui/                # shadcn/ui components
│   │   ├── case-list.tsx
│   │   ├── case-form.tsx
│   │   └── user-nav.tsx
│   ├── lib/
│   │   ├── prisma.ts          # Prisma client
│   │   ├── casl.ts            # RBAC abilities
│   │   ├── utils.ts           # shadcn utils
│   │   └── auth.ts            # NextAuth config
│   └── types/
│       ├── profile.ts         # Profile Service types
│       └── auth.ts            # Auth types
├── public/
├── .env.local                 # Secrets (never commit)
├── .env.example               # Template (commit)
├── components.json            # shadcn config
├── tailwind.config.js         # Tailwind config
├── next.config.js             # Next.js config
├── vercel.json                # Vercel config
└── package.json
```

---

## 10. Testing the Full Stack

### Unit Tests

```bash
npm test
```

### Smoke Tests (requires running app)

```bash
# Start app
npm run dev

# Or Docker
./docker-dev.sh start-bg

# Run smoke tests
npm run test:smoke
```

### E2E Tests (Playwright)

```bash
# Install Playwright
npm i -D @playwright/test
npx playwright install

# Run E2E
npx playwright test

# UI mode
npx playwright test --ui
```

---

## 11. Deployment Checklist

- [ ] All environment variables set in Vercel
- [ ] Neon database connection strings configured
- [ ] Okta OAuth client registered with production redirect URIs
- [ ] Profile Service deployed and accessible
- [ ] Prisma migrations run on production database
- [ ] RLS policies enabled on production tables
- [ ] SSL/TLS certificates valid
- [ ] CORS configured correctly
- [ ] Rate limiting enabled
- [ ] Error tracking configured (Sentry/GlitchTip)
- [ ] Monitoring configured (Vercel Analytics)

---

## Common Commands Cheatsheet

```bash
# CLIs
okta apps list
neonctl projects list
vercel ls

# Database
npx prisma migrate dev
npx prisma generate
npx prisma studio
npx prisma db push    # For prototyping (skip migrations)

# Testing
npm test              # Unit (Vitest)
npm run test:smoke    # Smoke (live app)
make ci-quick         # Pre-push gate

# Deploy
vercel                # Preview
vercel --prod         # Production
vercel logs           # View logs
vercel rollback       # Rollback last deploy

# Docker
./docker-dev.sh start      # Foreground
./docker-dev.sh start-bg   # Background
./docker-dev.sh stop       # Stop
./docker-dev.sh smoke      # Smoke test
```

---

## Next Steps

1. **Complete Okta setup** — Add custom attributes, configure groups
2. **Deploy Profile Service** — Cloudflare Workers or Vercel
3. **Set up CI/CD** — GitLab CI already configured
4. **Add E2E tests** — Playwright for auth flows
5. **Configure monitoring** — Vercel Analytics + error tracking
6. **Security audit** — npm audit, Snyk scan
7. **Load testing** — k6 or Artillery
8. **Documentation** — API docs with Scalar/Swagger

---

**Status:** ✅ Stack defined, CLIs ready  
**Next:** Execute setup commands above  
**Last Updated:** 2026-08-03
