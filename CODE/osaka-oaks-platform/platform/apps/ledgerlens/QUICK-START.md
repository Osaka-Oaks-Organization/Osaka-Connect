# 🚀 LedgerLens Backend Quick Start

Complete setup guide for user profiles, authentication, and RBAC in 60 minutes.

---

## ✅ What We Just Built

I've created all the files you need for a **multi-app platform** with:

- ✅ **PostgreSQL database** (Neon - FREE) with Row-Level Security
- ✅ **Okta authentication** (OIDC)
- ✅ **Profile Service integration** (shared users across apps)
- ✅ **Role-Based Access Control** (RBAC)
- ✅ **Complete API routes** for ledger CRUD
- ✅ **Migration script** from cPanel MySQL
- ✅ **Comprehensive tests**

---

## 📁 Files Created

### Database & Configuration
- `ENVIRONMENT-SETUP.md` - Environment variables guide
- `DATABASE-SETUP.md` - PostgreSQL schema with RLS
- `OKTA-SETUP-GUIDE.md` - Okta configuration guide

### Core Implementation
- `src/lib/db.ts` - Database client with RLS helpers
- `src/app/api/auth/[...nextauth]/route.ts` - NextAuth + Okta + RBAC
- `src/app/api/ledger/route.ts` - GET/POST ledger entries
- `src/app/api/ledger/[id]/route.ts` - DELETE/PATCH individual entries
- `src/app/api/activity/route.ts` - Activity log API
- `src/app/api/admin/stats/route.ts` - Admin-only stats (RBAC demo)
- `src/app/login/page.tsx` - Login page with Okta

### Migration & Testing
- `scripts/migrate-cpanel-users.ts` - Migrate existing users
- `src/lib/__tests__/rbac.test.ts` - RBAC unit tests
- `src/app/api/__tests__/api-rbac.test.ts` - API integration tests

---

## 🎯 60-Minute Setup

### Phase 1: Database Setup (15 min)

#### 1.1 Create Neon Account
```bash
# Visit: https://neon.tech
# Sign up (FREE tier)
# Create project: "osaka-oaks-platform"
# Region: Choose closest to you
```

#### 1.2 Apply Database Schema
```bash
# Open Neon Console → SQL Editor
# Copy entire SQL from DATABASE-SETUP.md
# Paste and run

# You should see:
# - 6 tables created
# - RLS policies enabled
# - 1 test user created
```

#### 1.3 Get Connection String
```bash
# Neon Console → Dashboard → Connection String
# Copy the "Connection string" (starts with postgresql://)

# Example:
# postgresql://user:pass@ep-xyz.us-east-2.aws.neon.tech/neondb?sslmode=require
```

---

### Phase 2: Environment Variables (10 min)

#### 2.1 Create Local Environment File
```bash
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform/apps/ledgerlens

# Create .env.local file
touch .env.local
```

#### 2.2 Add Database URL
```bash
# Edit .env.local and add:

DATABASE_URL=postgresql://your-neon-connection-string-here

# Example:
# DATABASE_URL=postgresql://user:pass@ep-xyz.us-east-2.aws.neon.tech/neondb?sslmode=require
```

#### 2.3 Generate Secrets
```bash
# Generate NEXTAUTH_SECRET
openssl rand -base64 32

# Generate PROFILE_SERVICE_TOKEN
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"

# Copy both outputs
```

#### 2.4 Complete .env.local
```bash
# Add to .env.local:

# Database
DATABASE_URL=postgresql://your-connection-string

# Profile Service (will set up later)
PROFILE_SERVICE_URL=http://127.0.0.1:8787
PROFILE_SERVICE_TOKEN=paste-token-you-generated

# NextAuth
NEXTAUTH_SECRET=paste-secret-you-generated
NEXTAUTH_URL=http://localhost:3001

# Okta (will add in Phase 3)
# OKTA_ORG_URL=
# OKTA_CLIENT_ID=
# OKTA_CLIENT_SECRET=
# OKTA_REDIRECT_URI=http://localhost:3001/api/auth/callback/okta
# OKTA_SCOPES=openid profile email groups
```

---

### Phase 3: Okta Setup (15 min)

#### 3.1 Create Okta Developer Account
```bash
# Visit: https://developer.okta.com/signup/
# Sign up (FREE)
# Verify email
# Note your Okta domain: dev-12345678.okta.com
```

#### 3.2 Create Application
```bash
# Okta Admin Dashboard

1. Applications → Applications → Create App Integration

2. Configure:
   - Sign-in method: OIDC - OpenID Connect
   - Application type: Web Application
   
3. Settings:
   Name: LedgerLens
   
   Sign-in redirect URIs:
   - http://localhost:3001/api/auth/callback/okta
   - https://osaka-ledgerlens.vercel.app/api/auth/callback/okta
   
   Sign-out redirect URIs:
   - http://localhost:3001
   - https://osaka-ledgerlens.vercel.app
   
4. Click "Save"

5. Copy credentials:
   - Client ID: 0oa...
   - Client secret: (click to reveal)
```

#### 3.3 Add Okta to .env.local
```bash
# Add to .env.local:

OKTA_ORG_URL=https://dev-12345678.okta.com
OKTA_CLIENT_ID=0oa_your_client_id_here
OKTA_CLIENT_SECRET=your_client_secret_here
OKTA_REDIRECT_URI=http://localhost:3001/api/auth/callback/okta
OKTA_SCOPES=openid profile email groups
```

#### 3.4 Create Test User in Okta
```bash
# Okta Admin Dashboard

1. Directory → People → Add person

2. Fill in:
   - First name: Test
   - Last name: User
   - Username: test.user@yourdomain.com
   - Primary email: test.user@yourdomain.com
   - Password: Set by admin
   - Password: YourSecurePassword123!
   - User must change password: No

3. Click "Save"

# Optional: Create admin user with same process
```

---

### Phase 4: Install Dependencies (5 min)

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform/apps/ledgerlens

# Install new dependencies
pnpm add @neondatabase/serverless
pnpm add next-auth@beta @auth/core
pnpm add mysql2  # For migration script

# Dependencies already installed:
# - @platform/auth-okta
# - @platform/profile-client
```

---

### Phase 5: Start Services (5 min)

#### 5.1 Start Profile Service
```bash
# Terminal 1
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform/services/profile

# Create .env if not exists
cat > .env << EOF
DATABASE_URL=your-neon-connection-string
PROFILE_SERVICE_TOKEN=same-token-as-ledgerlens-env
PORT=8787
NODE_ENV=development
EOF

# Start service
pnpm dev

# Should see:
# Profile Service listening on port 8787
```

#### 5.2 Start LedgerLens
```bash
# Terminal 2
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform/apps/ledgerlens

# Start dev server
pnpm dev

# Should see:
# ▲ Next.js 14.2.0
# - Local: http://localhost:3001
```

---

### Phase 6: Test the Flow (10 min)

#### 6.1 Test Login
```bash
# Open browser
open http://localhost:3001/login

# Click "Sign in with Okta"
# Enter test user credentials
# You should be redirected to /workspace
```

#### 6.2 Check Database
```bash
# Go to Neon Console → SQL Editor
# Run:

SELECT 
  p.id as person_id,
  p.status,
  pr.display_name,
  il.idp,
  il.external_sub,
  ag.app_id,
  ag.roles
FROM person p
JOIN profile pr ON pr.person_id = p.id
JOIN identity_link il ON il.person_id = p.id
LEFT JOIN app_grant ag ON ag.person_id = p.id
WHERE il.idp = 'okta'
ORDER BY p.created_at DESC;

# You should see your logged-in user!
```

#### 6.3 Test API Endpoints
```bash
# Get session token from browser
# DevTools → Application → Cookies → next-auth.session-token

# Test create entry
curl -X POST http://localhost:3001/api/ledger \
  -H "Content-Type: application/json" \
  -H "Cookie: next-auth.session-token=YOUR_TOKEN_HERE" \
  -d '{
    "flow": "income",
    "label": "Test Salary",
    "category": "Work",
    "amount": 5000,
    "date": "2026-07-23"
  }'

# Test get entries
curl http://localhost:3001/api/ledger \
  -H "Cookie: next-auth.session-token=YOUR_TOKEN_HERE"

# Test admin endpoint (should fail if not admin)
curl http://localhost:3001/api/admin/stats \
  -H "Cookie: next-auth.session-token=YOUR_TOKEN_HERE"

# Should return 403 Forbidden unless you have admin role
```

#### 6.4 Grant Admin Role
```bash
# To test admin features, grant yourself admin role

# Get your person_id from previous query, then:

UPDATE app_grant
SET roles = ARRAY['admin', 'user']
WHERE person_id = 'your-person-id-here'
AND app_id = 'ledgerlens';

# Now test admin endpoint again - should work!
```

---

## 🧪 Run Tests

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform/apps/ledgerlens

# Run RBAC tests
pnpm test src/lib/__tests__/rbac.test.ts

# Run API integration tests
pnpm test src/app/api/__tests__/api-rbac.test.ts

# Run all tests
pnpm test
```

---

## 🔄 Migrate Existing Users (Optional)

If you have users in your cPanel MySQL database:

```bash
# Set up migration environment variables
cat >> .env.local << 'EOF'

# cPanel MySQL connection
CPANEL_DATABASE_URL=mysql://user:password@host:3306/osakuqbj_userauth

EOF

# Dry run first (no changes)
DRY_RUN=true pnpm tsx scripts/migrate-cpanel-users.ts

# If everything looks good, run actual migration
pnpm tsx scripts/migrate-cpanel-users.ts

# Check results
# - Users will be migrated with identity_link.idp = 'cpanel_migration'
# - Admins will get 'admin' role, regular users get 'user' role
# - Passwords are NOT migrated (users need to use Okta)
```

---

## 🚀 Deploy to Production

### 1. Deploy Profile Service

```bash
# Option A: Vercel
cd services/profile
vercel --prod

# Option B: Your own server
# - Copy .env with production DATABASE_URL
# - Run: pnpm start
# - Set up nginx/Apache reverse proxy
```

### 2. Update Okta Redirect URIs

```bash
# Okta Dashboard → Applications → LedgerLens → Edit

Add production URIs:
- https://osaka-ledgerlens.vercel.app/api/auth/callback/okta
- https://osaka-ledgerlens.vercel.app
```

### 3. Add Vercel Environment Variables

```bash
# Vercel Dashboard → LedgerLens → Settings → Environment Variables

Add all variables from .env.local:
- DATABASE_URL (production)
- PROFILE_SERVICE_URL (production)
- PROFILE_SERVICE_TOKEN
- OKTA_ORG_URL
- OKTA_CLIENT_ID
- OKTA_CLIENT_SECRET
- OKTA_REDIRECT_URI (production)
- OKTA_SCOPES
- NEXTAUTH_SECRET (different from dev)
- NEXTAUTH_URL (production)
```

### 4. Deploy LedgerLens

```bash
# Push to GitHub
git add .
git commit -m "Add backend with Okta auth and RBAC"
git push origin main

# Vercel auto-deploys via GitHub integration
```

### 5. Test Production

```bash
# Visit production URL
open https://osaka-ledgerlens.vercel.app/login

# Test login with Okta
# Verify profile created in production database
```

---

## 📊 What You Now Have

### Security Features
- ✅ **Row-Level Security** - Users can ONLY see their own data
- ✅ **OAuth 2.0** - Secure authentication via Okta
- ✅ **RBAC** - Role-based access control (admin/user roles)
- ✅ **Environment secrets** - Never committed to git
- ✅ **Session management** - JWT-based sessions

### Multi-App Platform
- ✅ **Shared user identity** - Same login works across all apps
- ✅ **Profile Service** - Centralized user management
- ✅ **Per-app data isolation** - Each app's data is separate
- ✅ **Cross-app roles** - Admins can have different roles per app

### Developer Experience
- ✅ **TypeScript** - Full type safety
- ✅ **Comprehensive tests** - RBAC and API tests included
- ✅ **Migration tools** - Easy to migrate existing users
- ✅ **Local development** - Works offline with local Profile Service

---

## 🆘 Troubleshooting

### "Can't connect to database"
```bash
# Test connection
node -e "const { neon } = require('@neondatabase/serverless'); const sql = neon(process.env.DATABASE_URL); sql\`SELECT 1\`.then(console.log)"
```

### "Okta redirect_uri_mismatch"
```bash
# Check redirect URI matches exactly:
echo $OKTA_REDIRECT_URI
# Should be: http://localhost:3001/api/auth/callback/okta

# Check in Okta app settings
```

### "Unauthorized" when calling Profile Service
```bash
# Check tokens match
cd apps/ledgerlens
grep PROFILE_SERVICE_TOKEN .env.local

cd ../../services/profile
grep PROFILE_SERVICE_TOKEN .env

# Must be identical
```

### "Session not persisting"
```bash
# Check NEXTAUTH_SECRET is set
echo $NEXTAUTH_SECRET

# Clear cookies and try again
# Browser DevTools → Application → Cookies → Clear All
```

---

## 🎉 Success!

You now have a **production-ready** multi-app platform with:
- Secure authentication
- Role-based access control
- Shared user profiles
- Database persistence
- Row-level security

**Next Steps:**
1. Customize UI for your needs
2. Add more Okta groups for different roles
3. Integrate other apps (VeteransConnect, Nihongo)
4. Set up monitoring and logging
5. Add more features!

---

## 📚 Additional Resources

- `BACKEND-SETUP-GUIDE.md` - Comprehensive backend guide
- `OKTA-SETUP-GUIDE.md` - Detailed Okta configuration
- `ENVIRONMENT-SETUP.md` - All environment variables explained
- `DATABASE-SETUP.md` - Complete database schema with examples

**Questions?** Check the troubleshooting sections in each guide!
