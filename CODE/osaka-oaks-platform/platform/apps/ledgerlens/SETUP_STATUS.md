# LedgerLens Setup Status

## ✅ Completed

### 1. Neon Database
- **Project**: `ledgerlens` (polished-truth-08130417)
- **Region**: AWS US West 2
- **Connection**: postgresql://neondb_owner:***@ep-dark-paper-a6k69j0t-pooler.us-west-2.aws.neon.tech/neondb
- **Tables Created**:
  - ✅ `person` (existing)
  - ✅ `profile` (existing)
  - ✅ `app_grant` (existing)
  - ✅ `identity_link` (existing)
  - ✅ `ledger_entries` (NEW - with RLS)
  - ✅ `ledger_activity` (NEW - with RLS)

### 2. Local Environment (.env.local)
```bash
DATABASE_URL=postgresql://neondb_owner:npg_UFQwzmPaf06M@ep-dark-paper-a6k69j0t-pooler.us-west-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require
DATABASE_URL_UNPOOLED=postgresql://neondb_owner:npg_UFQwzmPaf06M@ep-dark-paper-a6k69j0t.us-west-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require
OKTA_ORG_URL=https://integrator-6797994.okta.com
OKTA_CLIENT_ID=0oa15rb9jcpU6cAux698
OKTA_CLIENT_SECRET=V_jF8CUAzIFuGpmwO5vCqIjlVteLoP7nkmLDqNL9wR7TtoxcJZiVlArytcgxstG8
OKTA_ISSUER=https://integrator-6797994.okta.com/oauth2/default
OKTA_REDIRECT_URI=http://localhost:3001/api/auth/callback/okta
NEXTAUTH_SECRET=u8IVhIqupRPGswnE4UZTjAYm51LxYsjxoXr6WKfRjAw=
NEXTAUTH_URL=http://localhost:3001
AUTH_SECRET=u8IVhIqupRPGswnE4UZTjAYm51LxYsjxoXr6WKfRjAw=
```

### 3. Vercel Environment Variables (Production)
- ✅ `DATABASE_URL` (updated with fresh password)
- ✅ `DATABASE_URL_UNPOOLED`
- ✅ `OKTA_ORG_URL`
- ✅ `OKTA_CLIENT_ID`
- ✅ `OKTA_CLIENT_SECRET`
- ✅ `OKTA_ISSUER`
- ✅ `OKTA_REDIRECT_URI`
- ✅ `NEXTAUTH_SECRET`
- ✅ `AUTH_SECRET`
- ✅ `AUTH_URL` (existing)

### 4. Code Configuration
- ✅ Dependencies installed (`pnpm install`)
- ✅ Database client configured (`src/lib/db.ts`)
- ✅ Auth configured (`src/auth.ts`)
- ✅ Migration scripts created

## ⚠️ Pending Actions

### 1. Okta Configuration (MANUAL REQUIRED)
**Go to**: https://integrator-6797994.okta.com/admin/apps

**Update "LedgerLens Web" app**:
- **Sign-in redirect URIs**:
  ```
  http://localhost:3001/api/auth/callback/okta
  https://osakaoaks.org/api/auth/callback/okta
  https://osaka-ledgerlens.vercel.app/api/auth/callback/okta
  ```
- **Sign-out redirect URIs**:
  ```
  http://localhost:3001
  https://osakaoaks.org
  https://osaka-ledgerlens.vercel.app
  ```
- **Assignments**: Add users who can sign in

### 2. Rotate Secrets (SECURITY)
Both the Neon password and Okta client secret have been exposed in chat logs:
- [ ] Rotate Okta client secret in Okta console
- [ ] Password was already auto-rotated by Neon
- [ ] Update Vercel environment variables with new secrets

### 3. Profile Service URL
The `.env.local` has a placeholder. Update if you have a real profile service:
```bash
PROFILE_SERVICE_URL=https://your-actual-profile-service-url
```

### 4. Test Locally
```bash
cd CODE/osaka-oaks-platform/platform/apps/ledgerlens
pnpm dev
```
Then visit: http://localhost:3001

### 5. Deploy to Vercel
```bash
vercel --prod
```

## 🔍 Verification Commands

### Test Database Connection
```bash
cd CODE/osaka-oaks-platform/platform/apps/ledgerlens
export DATABASE_URL="postgresql://neondb_owner:npg_UFQwzmPaf06M@ep-dark-paper-a6k69j0t-pooler.us-west-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require"
node scripts/test-db.js
```

### Check Schema
```bash
node scripts/check-schema.js
```

### List Vercel Environment Variables
```bash
vercel env ls
```

## 📊 Database Schema

### person
- person_id (UUID, PK)
- status (text)
- created_at, updated_at

### profile
- person_id (UUID, FK → person)
- display_name, given_name, family_name
- locale, timezone, avatar_uri
- prefs (jsonb)

### app_grant
- grant_id (UUID, PK)
- person_id (UUID, FK → person)
- app_id (text)
- roles (text[])
- org_id (UUID, nullable)

### ledger_entries ⭐ NEW
- id (UUID, PK)
- person_id (UUID, FK → person)
- flow (income|expense|debt)
- label, category
- amount (DECIMAL)
- date, source
- metadata (jsonb)
- RLS enabled

### ledger_activity ⭐ NEW
- id (UUID, PK)
- person_id (UUID, FK → person)
- kind, summary
- metadata (jsonb)
- RLS enabled

## 🎯 Next Steps

1. **Complete Okta setup** (add redirect URIs and user assignments)
2. **Test local dev server**: `pnpm dev`
3. **Verify auth flow**: Sign in → callback → session
4. **Deploy to production**: `vercel --prod`
5. **Rotate secrets** for security

## 📝 Notes

- Production domain: `osakaoaks.org`
- Vercel alias: `osaka-ledgerlens.vercel.app`
- Database region: US West 2 (matches app)
- Auth library: NextAuth.js
- ORM: Direct Neon serverless driver (no Drizzle/Prisma)
