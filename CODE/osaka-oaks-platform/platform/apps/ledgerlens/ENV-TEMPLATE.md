# Environment Variables Template

Copy this to `.env.local` in your ledgerlens app root and fill in the values marked with `<...>`.

---

## 🔐 Security First

**Before you start:**
```bash
# Verify .env.local is git-ignored
grep -q '^\.env.*\.local' .gitignore || echo '.env*.local' >> .gitignore

# Set restrictive permissions
touch .env.local
chmod 600 .env.local
```

⚠️ **NEVER commit `.env.local` or paste credentials in chat/public places!**

---

## 📋 Template for Auth.js v5 (Recommended)

If you're using Auth.js v5 (`next-auth@5` or `@auth/core`), use this template:

```bash
# =============================================================================
# NEON DATABASE (Vercel Integration Auto-Populates These)
# =============================================================================

# Pooled connection - USE THIS for all runtime queries
DATABASE_URL="<GET FROM NEON: pooled connection string>"

# Direct connection - USE THIS for migrations only (Prisma, schema changes)
DATABASE_URL_UNPOOLED="<GET FROM NEON: direct connection string>"

# Alternative names (Vercel Neon integration also sets these)
POSTGRES_URL="${DATABASE_URL}"
POSTGRES_PRISMA_URL="${DATABASE_URL_UNPOOLED}"
POSTGRES_URL_NON_POOLING="${DATABASE_URL_UNPOOLED}"

# =============================================================================
# AUTH.JS v5 - Session & Security
# =============================================================================

# Generate with: openssl rand -base64 32
# CRITICAL: Use different secrets for dev and production!
AUTH_SECRET="<GENERATE: openssl rand -base64 32>"

# Local dev (auto-inferred on Vercel, set explicitly for local)
AUTH_URL="http://localhost:3001"

# =============================================================================
# OKTA OIDC (Auth.js v5 Convention)
# =============================================================================

# Client ID from Okta app
AUTH_OKTA_ID="<OKTA APP: Client ID (starts with 0oa...)>"

# Client secret from Okta app (click eye icon to reveal)
AUTH_OKTA_SECRET="<OKTA APP: Client Secret>"

# Issuer URL - MUST include /oauth2/default (or your custom auth server)
# Get from: Security → API → Authorization Servers → default → Issuer URI
# Example: https://integrator-6797994.okta.com/oauth2/default
AUTH_OKTA_ISSUER="<OKTA: https://your-org.okta.com/oauth2/default>"

# =============================================================================
# PROFILE SERVICE (Optional - If Using Centralized Identity)
# =============================================================================

PROFILE_SERVICE_URL="http://127.0.0.1:8787"
PROFILE_SERVICE_TOKEN="<YOUR_PROFILE_SERVICE_TOKEN>"

# =============================================================================
# PRODUCTION OVERRIDES (For Vercel Deployment)
# =============================================================================
# When deploying to Vercel, override these values:
# - AUTH_URL="https://osaka-ledgerlens.vercel.app"
# - AUTH_SECRET="<NEW SECRET FOR PRODUCTION>"
# - Update Okta redirect URIs to include production callback URL
```

---

## 📋 Template for NextAuth v4 (If You're Using Older Version)

If you're using NextAuth v4 (`next-auth@4`), use this template instead:

```bash
# =============================================================================
# NEON DATABASE
# =============================================================================

DATABASE_URL="<GET FROM NEON: pooled connection string>"
DATABASE_URL_UNPOOLED="<GET FROM NEON: direct connection string>"

# =============================================================================
# NEXTAUTH v4
# =============================================================================

# Generate with: openssl rand -base64 32
NEXTAUTH_SECRET="<GENERATE: openssl rand -base64 32>"

# Local dev URL
NEXTAUTH_URL="http://localhost:3001"

# =============================================================================
# OKTA OIDC (NextAuth v4 - Custom Names)
# =============================================================================

OKTA_CLIENT_ID="<OKTA APP: Client ID>"
OKTA_CLIENT_SECRET="<OKTA APP: Client Secret>"
OKTA_ISSUER="<OKTA: https://your-org.okta.com/oauth2/default>"
OKTA_ORG_URL="<OKTA: https://your-org.okta.com>"
OKTA_REDIRECT_URI="http://localhost:3001/api/auth/callback/okta"
OKTA_SCOPES="openid profile email groups"

# =============================================================================
# PROFILE SERVICE
# =============================================================================

PROFILE_SERVICE_URL="http://127.0.0.1:8787"
PROFILE_SERVICE_TOKEN="<YOUR_PROFILE_SERVICE_TOKEN>"
```

---

## 🎯 How to Fill This Out

### Step 1: Get Neon Connection Strings

**Option A: Neon CLI (Fastest)**
```bash
# Install Neon CLI if needed
curl -fsSL https://neon.tech/install.sh | bash
neon auth

# Create dev branch (don't use production!)
neon branches create --name dev --parent production

# Get pooled URL (for DATABASE_URL)
neon cs dev --pooled --output json | jq -r '.connection_string'

# Get direct URL (for DATABASE_URL_UNPOOLED)
neon cs dev --output json | jq -r '.connection_string'
```

**Option B: Neon Console**
1. Go to https://neon.tech
2. Select your project → Select `dev` branch
3. Click **Connect** (top right)
4. Toggle **Connection pooling ON** → Copy → This is `DATABASE_URL`
5. Toggle **Connection pooling OFF** → Copy → This is `DATABASE_URL_UNPOOLED`

**What to look for:**
- ✅ Pooled: `...ep-xxx-pooler.us-east-2.aws.neon.tech...`
- ✅ Direct: `...ep-xxx.us-east-2.aws.neon.tech...` (no `-pooler`)

---

### Step 2: Generate AUTH_SECRET

```bash
openssl rand -base64 32
```

Copy the output → Paste into `AUTH_SECRET` (or `NEXTAUTH_SECRET` for v4)

⚠️ **Use different secrets for dev and production!**

---

### Step 3: Get Okta Credentials

**A. Find Your Okta Org URL**
- Check email for `noreply@okta.com`
- Sign in at https://developer.okta.com (shows in top-right)
- Format: `https://dev-XXXXXXXX.okta.com` or `https://integrator-XXXXXXX.okta.com`

**B. Create Okta Application**
1. Go to Okta Admin Console: `https://your-org.okta.com/admin`
2. Navigate: **Applications → Applications → Create App Integration**
3. Settings:
   - Sign-in method: **OIDC – OpenID Connect**
   - Application type: **Web Application**
   - Name: `LedgerLens (local dev)`
   - Grant type: ✅ **Authorization Code**, ✅ **Refresh Token**
   - **Sign-in redirect URI**: `http://localhost:3001/api/auth/callback/okta`
   - **Sign-out redirect URI**: `http://localhost:3001`
   - Controlled access: **Allow everyone in your organization**
4. Click **Save**

**C. Get Credentials**
- **Client ID**: General tab → copy (starts with `0oa...`)
- **Client Secret**: General tab → Client Credentials → click eye icon → copy
- **Issuer**: Navigate to **Security → API → Authorization Servers → default**
  - Copy **Issuer URI** (e.g., `https://your-org.okta.com/oauth2/default`)

**Verify Issuer:**
```bash
curl -s https://your-org.okta.com/oauth2/default/.well-known/openid-configuration | jq -r '.issuer'
```
Use whatever that command prints as your `AUTH_OKTA_ISSUER`.

---

### Step 4: Create Your .env.local

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform/apps/ledgerlens

# Copy the template
cp ENV-TEMPLATE.md .env.local

# Edit and fill in your values
nano .env.local
# or
code .env.local

# Set secure permissions
chmod 600 .env.local

# Verify it's ignored
git status .env.local
# Should say: "No commits yet" or file not listed
```

---

## ✅ Verification Checklist

After filling out `.env.local`:

```bash
# Check all required variables are set
grep -E '^[A-Z_]+=' .env.local | grep -v '^#'

# Verify DATABASE_URL has -pooler
grep DATABASE_URL= .env.local | grep pooler

# Verify DATABASE_URL_UNPOOLED does NOT have -pooler
grep DATABASE_URL_UNPOOLED= .env.local | grep -v pooler

# Test database connection
pnpm prisma db pull

# Check no placeholders remain
grep '<' .env.local
# Should return nothing (no < > brackets)

# Verify file permissions
ls -la .env.local
# Should show: -rw------- (only you can read/write)

# Verify it's git-ignored
git check-ignore -v .env.local
# Should show: .gitignore:X:.env*.local
```

---

## 🚨 Security Reminders

### DO ✅
- Generate unique `AUTH_SECRET` for each environment
- Use different secrets for dev vs production
- Keep `.env.local` out of git (verify with `git status`)
- Set file permissions: `chmod 600 .env.local`
- Use Neon dev branch for local development
- Store production secrets in Vercel dashboard

### DON'T ❌
- Commit `.env.local` to git
- Share credentials in chat/email
- Use the same `AUTH_SECRET` in multiple environments
- Develop against production database
- Paste secrets in public places
- Hardcode credentials in source code

---

## 🔄 For Production (Vercel)

When deploying to Vercel, add these as **Environment Variables** in Vercel dashboard:

```bash
# Database (Vercel Neon integration auto-fills these)
DATABASE_URL=<production pooled URL>
DATABASE_URL_UNPOOLED=<production direct URL>

# Auth (different from local!)
AUTH_SECRET=<NEW secret - different from dev!>
AUTH_URL=https://osaka-ledgerlens.vercel.app

# Okta (same credentials, different redirect URI)
AUTH_OKTA_ID=<same as local>
AUTH_OKTA_SECRET=<same as local>
AUTH_OKTA_ISSUER=<same as local>
```

**Update Okta App** to add production redirect URI:
- `https://osaka-ledgerlens.vercel.app/api/auth/callback/okta`

---

## 🆘 Common Issues

### "Can't find module 'next-auth'"
Your `package.json` needs Next.js and Auth.js dependencies. Run:
```bash
pnpm add next@latest react react-dom next-auth@beta
```

### "Invalid issuer"
- Must include `/oauth2/default` (or custom server name)
- Verify with: `curl -s $AUTH_OKTA_ISSUER/.well-known/openid-configuration`

### "redirect_uri_mismatch"
- Okta app redirect URI must exactly match your callback URL
- Check for: `http://localhost:3001/api/auth/callback/okta`

### "Database connection times out"
- Ensure using pooled URL (`-pooler`) for `DATABASE_URL`
- Direct URL should only be used for migrations

---

## 📚 Related Documentation

- **LOCAL-SETUP.md** - Automated setup script
- **OKTA-SETUP-GUIDE.md** - Detailed Okta configuration
- **DATABASE-SETUP.md** - Database schema
- **SETUP-COMPLETE.md** - Master index

---

**Ready?** Fill in your `.env.local` and test with `pnpm dev`! 🚀
