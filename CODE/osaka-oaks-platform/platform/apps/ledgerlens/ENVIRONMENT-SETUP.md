# 🔐 Environment Variables Setup

**SECURITY NOTE:** Never commit `.env.local` or any file with real secrets to git!

---

## 📋 Required Environment Variables

### Local Development (`.env.local`)

Create this file in `/apps/ledgerlens/.env.local`:

```bash
# PostgreSQL Database (Neon or Supabase)
# Get from: https://neon.tech (FREE tier)
DATABASE_URL=postgresql://user:password@ep-xyz.us-east-2.aws.neon.tech/neondb?sslmode=require

# Profile Service Configuration
# Profile Service URL (local development)
PROFILE_SERVICE_URL=http://127.0.0.1:8787
# Generate token: node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
PROFILE_SERVICE_TOKEN=your-generated-token-here-change-this

# Okta OIDC Configuration
# Get from: https://developer.okta.com (FREE account)
OKTA_ORG_URL=https://dev-12345678.okta.com
OKTA_CLIENT_ID=0oa_your_client_id
OKTA_CLIENT_SECRET=your_client_secret_here
OKTA_REDIRECT_URI=http://localhost:3001/api/auth/callback/okta
OKTA_SCOPES=openid profile email groups

# NextAuth Configuration
# Generate secret: openssl rand -base64 32
NEXTAUTH_SECRET=your-nextauth-secret-here-change-this
NEXTAUTH_URL=http://localhost:3001

# Adobe PDF Services (already have these)
ADOBE_PDF_CLIENT_ID=your-adobe-client-id
ADOBE_PDF_CLIENT_SECRET=your-adobe-client-secret
```

---

## 🚀 Production Environment Variables (Vercel)

Add these in **Vercel Dashboard → Settings → Environment Variables**:

```bash
# Database (use production Neon database)
DATABASE_URL=postgresql://user:password@ep-xyz.region.aws.neon.tech/neondb?sslmode=require

# Profile Service (production URL)
PROFILE_SERVICE_URL=https://profile-service.yourdomain.com
PROFILE_SERVICE_TOKEN=different-production-token-here

# Okta (production app)
OKTA_ORG_URL=https://dev-12345678.okta.com
OKTA_CLIENT_ID=0oa_your_client_id
OKTA_CLIENT_SECRET=your_client_secret_here
OKTA_REDIRECT_URI=https://osaka-ledgerlens.vercel.app/api/auth/callback/okta
OKTA_SCOPES=openid profile email groups

# NextAuth (production)
NEXTAUTH_SECRET=different-production-secret-here
NEXTAUTH_URL=https://osaka-ledgerlens.vercel.app

# Adobe PDF Services
ADOBE_PDF_CLIENT_ID=your-adobe-client-id
ADOBE_PDF_CLIENT_SECRET=your-adobe-client-secret
```

---

## 🔒 Security Best Practices

### ✅ DO:
- ✅ Use different secrets for dev/production
- ✅ Rotate tokens regularly
- ✅ Use strong random secrets (32+ bytes)
- ✅ Keep `.env.local` in `.gitignore`
- ✅ Store production secrets only in Vercel dashboard
- ✅ Use environment-specific database URLs

### ❌ DON'T:
- ❌ Commit `.env` files to git
- ❌ Share secrets in Slack/email
- ❌ Use same secrets across environments
- ❌ Hardcode secrets in code
- ❌ Use weak/predictable secrets

---

## 🛠️ Quick Setup Commands

### 1. Generate Secrets

```bash
# Generate NEXTAUTH_SECRET
openssl rand -base64 32

# Generate PROFILE_SERVICE_TOKEN
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"

# Or use Node REPL:
node
> require('crypto').randomBytes(32).toString('base64')
```

### 2. Create `.env.local`

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform/apps/ledgerlens

# Create file
touch .env.local

# Open in editor
code .env.local

# Paste template above and fill in values
```

### 3. Verify Variables Loaded

```bash
# In your Next.js app, create a test API route:
# /api/test-env/route.ts

export async function GET() {
  return Response.json({
    hasDatabase: !!process.env.DATABASE_URL,
    hasProfileService: !!process.env.PROFILE_SERVICE_URL,
    hasOkta: !!process.env.OKTA_CLIENT_ID,
    hasNextAuth: !!process.env.NEXTAUTH_SECRET,
  });
}

# Then visit: http://localhost:3001/api/test-env
# Should show all true
```

---

## 📊 Multi-App Configuration

For **shared secrets** across apps (Profile Service token, database URL):

### Option A: Monorepo Root `.env` (Recommended)

```bash
# /platform/.env (root)
DATABASE_URL=postgresql://...
PROFILE_SERVICE_TOKEN=shared-token

# Each app inherits these
# Add app-specific vars in app's .env.local
```

### Option B: Per-App Configuration

```bash
# Each app has its own .env.local
# Copy shared secrets to each app
# Pro: Isolation
# Con: Duplication
```

### Option C: Turbo Environment Variables

```bash
# In turbo.json:
{
  "globalEnv": [
    "DATABASE_URL",
    "PROFILE_SERVICE_URL",
    "PROFILE_SERVICE_TOKEN"
  ]
}

# Define once, available everywhere
```

---

## 🔍 Troubleshooting

### "Environment variable not defined"

```bash
# Check file exists:
ls -la .env.local

# Check Next.js can read it:
# Restart dev server:
pnpm dev
```

### "Invalid connection string"

```bash
# Test database URL:
node -e "console.log(new URL(process.env.DATABASE_URL || 'postgresql://test'))"

# Should show: postgresql://user:pass@host:5432/db
```

### "Unauthorized" in Profile Service calls

```bash
# Check tokens match:
echo $PROFILE_SERVICE_TOKEN

# In Profile Service .env:
cd ../../../services/profile
grep PROFILE_SERVICE_TOKEN .env

# Must be identical
```

---

## 📦 Template for New Team Members

Share this with your team (replace with real values privately):

```bash
# Copy this to .env.local and get real values from team lead

DATABASE_URL=postgresql://[ASK_TEAM_LEAD]
PROFILE_SERVICE_URL=http://127.0.0.1:8787
PROFILE_SERVICE_TOKEN=[ASK_TEAM_LEAD]
OKTA_ORG_URL=[ASK_TEAM_LEAD]
OKTA_CLIENT_ID=[ASK_TEAM_LEAD]
OKTA_CLIENT_SECRET=[ASK_TEAM_LEAD]
OKTA_REDIRECT_URI=http://localhost:3001/api/auth/callback/okta
NEXTAUTH_SECRET=[GENERATE_YOUR_OWN]
NEXTAUTH_URL=http://localhost:3001
```

---

## ✅ Checklist

Before running the app:

- [ ] Created `.env.local` file
- [ ] Generated all secrets with strong randomness
- [ ] Set up Neon PostgreSQL account
- [ ] Created Okta Developer application
- [ ] Started Profile Service locally (with same token)
- [ ] Verified all variables with `/api/test-env`
- [ ] Tested database connection
- [ ] Never committed `.env.local` to git

---

**Security Reminder:** This file (`ENVIRONMENT-SETUP.md`) is safe to commit. It contains NO secrets, only templates.
