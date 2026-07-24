# Local Development Setup Guide

Automated setup for LedgerLens local environment with Neon PostgreSQL and Okta authentication.

---

## 🚀 Quick Start (Automated)

Copy this script to `setup-local-env.sh` and run it:

```bash
#!/usr/bin/env bash
set -euo pipefail

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${GREEN}  LedgerLens Local Environment Setup${NC}"
echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo

# Check prerequisites
command -v neon >/dev/null 2>&1 || { echo -e "${RED}Error: neon CLI not found. Install: https://neon.tech/docs/reference/cli-install${NC}"; exit 1; }
command -v pnpm >/dev/null 2>&1 || { echo -e "${RED}Error: pnpm not found. Install: npm install -g pnpm${NC}"; exit 1; }
command -v jq >/dev/null 2>&1 || { echo -e "${RED}Error: jq not found. Install: brew install jq${NC}"; exit 1; }

# Detect Auth.js version
echo -e "${YELLOW}Step 1/7: Detecting Auth.js version...${NC}"
if [ ! -f package.json ]; then
  echo -e "${RED}Error: package.json not found. Run this script from the app root.${NC}"
  exit 1
fi

AUTH_VERSION=$(node -pe "
  const pkg = require('./package.json');
  const deps = { ...pkg.dependencies, ...pkg.devDependencies };
  const version = deps['next-auth'] || '';
  // Parse major version correctly - extract numeric major before checking for beta
  const numericMatch = version.match(/\^?(\d+)/);
  const major = numericMatch ? parseInt(numericMatch[1]) : 0;
  // Check if it's beta/rc AFTER getting the numeric major
  const isBeta = version.includes('beta') || version.includes('rc');
  (major >= 5 || isBeta) ? 'v5' : 'v4';
")

echo -e "${GREEN}✓ Detected next-auth ${AUTH_VERSION}${NC}"

# Create dev branch
echo -e "${YELLOW}Step 2/7: Creating Neon dev branch...${NC}"
if neon branches list 2>/dev/null | grep -q '^dev\s'; then
  echo -e "${GREEN}✓ Dev branch already exists${NC}"
else
  neon branches create --name dev --parent production >/dev/null 2>&1 || {
    echo -e "${YELLOW}Warning: Could not create dev branch. Using production branch.${NC}"
  }
fi

# Get connection strings
echo -e "${YELLOW}Step 3/7: Fetching database connection strings...${NC}"
DATABASE_URL=$(neon cs dev --pooled --output json 2>/dev/null | jq -r '.connection_string' || neon cs --pooled --output json 2>/dev/null | jq -r '.connection_string')
DIRECT_URL=$(neon cs dev --output json 2>/dev/null | jq -r '.connection_string' || neon cs --output json 2>/dev/null | jq -r '.connection_string')

if [ -z "$DATABASE_URL" ] || [ "$DATABASE_URL" = "null" ]; then
  echo -e "${RED}Error: Could not fetch DATABASE_URL. Run 'neon auth' first.${NC}"
  exit 1
fi

echo -e "${GREEN}✓ Connection strings retrieved${NC}"

# Resolve Okta issuer
echo -e "${YELLOW}Step 4/7: Detecting Okta issuer...${NC}"
echo -e "Enter your Okta org URL (e.g., https://dev-12345678.okta.com):"
read -r OKTA_ORG_URL

# Remove trailing slash
OKTA_ORG_URL="${OKTA_ORG_URL%/}"

# Try to resolve issuer from discovery endpoint
OKTA_ISSUER=$(curl -s "${OKTA_ORG_URL}/oauth2/default/.well-known/openid-configuration" 2>/dev/null | jq -r '.issuer' 2>/dev/null || echo "")

if [ -z "$OKTA_ISSUER" ] || [ "$OKTA_ISSUER" = "null" ]; then
  echo -e "${YELLOW}Warning: Could not auto-detect issuer. Using default format.${NC}"
  OKTA_ISSUER="${OKTA_ORG_URL}/oauth2/default"
else
  echo -e "${GREEN}✓ Issuer auto-detected: ${OKTA_ISSUER}${NC}"
fi

# Get Okta credentials
echo -e "${YELLOW}Step 5/7: Enter Okta credentials${NC}"
echo -e "Visit: ${OKTA_ORG_URL}/admin"
echo -e "Applications → LedgerLens → General Tab"
echo
echo -e "Enter Okta Client ID:"
read -r OKTA_CLIENT_ID

echo -e "Enter Okta Client Secret (hidden):"
read -rs OKTA_CLIENT_SECRET
echo

# Generate secrets
echo -e "${YELLOW}Step 6/7: Generating secrets...${NC}"
AUTH_SECRET=$(openssl rand -base64 32)
echo -e "${GREEN}✓ AUTH_SECRET generated${NC}"

# Write .env.local
echo -e "${YELLOW}Step 7/7: Writing .env.local...${NC}"

if [ "$AUTH_VERSION" = "v5" ]; then
  cat > .env.local <<EOF
# Database (Neon)
DATABASE_URL="${DATABASE_URL}"
DIRECT_URL="${DIRECT_URL}"

# Auth.js v5
AUTH_SECRET="${AUTH_SECRET}"
AUTH_URL="http://localhost:3001"

# Okta
AUTH_OKTA_ID="${OKTA_CLIENT_ID}"
AUTH_OKTA_SECRET="${OKTA_CLIENT_SECRET}"
AUTH_OKTA_ISSUER="${OKTA_ISSUER}"

# Profile Service (optional)
PROFILE_SERVICE_URL="http://127.0.0.1:8787"
PROFILE_SERVICE_TOKEN=""
EOF
else
  cat > .env.local <<EOF
# Database (Neon)
DATABASE_URL="${DATABASE_URL}"
DIRECT_URL="${DIRECT_URL}"

# NextAuth v4
NEXTAUTH_SECRET="${AUTH_SECRET}"
NEXTAUTH_URL="http://localhost:3001"

# Okta
OKTA_CLIENT_ID="${OKTA_CLIENT_ID}"
OKTA_CLIENT_SECRET="${OKTA_CLIENT_SECRET}"
OKTA_ISSUER="${OKTA_ISSUER}"
OKTA_ORG_URL="${OKTA_ORG_URL}"
OKTA_REDIRECT_URI="http://localhost:3001/api/auth/callback/okta"
OKTA_SCOPES="openid profile email groups"

# Profile Service (optional)
PROFILE_SERVICE_URL="http://127.0.0.1:8787"
PROFILE_SERVICE_TOKEN=""
EOF
fi

chmod 600 .env.local
echo -e "${GREEN}✓ .env.local created (mode 0600)${NC}"

# Update .gitignore
if ! grep -q '^\.env\*\.local' .gitignore 2>/dev/null; then
  echo '.env*.local' >> .gitignore
  echo -e "${GREEN}✓ Updated .gitignore${NC}"
fi

# Install dependencies
echo -e "${YELLOW}Installing dependencies...${NC}"
pnpm install --silent || echo -e "${YELLOW}Warning: pnpm install had issues${NC}"

# Verify database connection
echo -e "${YELLOW}Verifying database connection...${NC}"
if command -v prisma >/dev/null 2>&1; then
  pnpm prisma db pull --silent 2>/dev/null && echo -e "${GREEN}✓ Database connection verified${NC}" || echo -e "${YELLOW}Warning: Could not verify database${NC}"
else
  echo -e "${YELLOW}Warning: Prisma not found, skipping DB verification${NC}"
fi

echo
echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${GREEN}✓ Setup complete!${NC}"
echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo
echo -e "Next steps:"
echo -e "  1. ${YELLOW}pnpm dev${NC} - Start dev server on port 3001"
echo -e "  2. Open ${YELLOW}http://localhost:3001/login${NC}"
echo -e "  3. Test Okta sign-in"
echo
echo -e "Troubleshooting:"
echo -e "  - Check Okta redirect URI includes: http://localhost:3001/api/auth/callback/okta"
echo -e "  - Verify issuer: curl -s ${OKTA_ISSUER}/.well-known/openid-configuration"
echo -e "  - Review: LOCAL-SETUP.md for manual setup"
echo
```

### To use the automated script:

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform/apps/ledgerlens

# Copy the script above to a file
nano setup-local-env.sh
# Paste the script content, save with Ctrl+X, Y, Enter

# Make executable
chmod +x setup-local-env.sh

# Run it
./setup-local-env.sh
```

---

## 📋 Manual Setup (Step by Step)

If the automated script doesn't work or you prefer manual control:

### Step 0: Find Your Okta Org URL

Your Okta org URL is **not a secret** - it's publicly visible. Find it one of these ways:

1. **Email**: Search inbox for `noreply@okta.com` - signup email contains org URL
2. **Browser history**: Search for `okta.com` - look for `dev-XXXXXXXX.okta.com`
3. **Sign in**: Visit https://developer.okta.com → org URL shows in top-right corner
4. **Password manager**: Check saved Okta entry

**Verify it's correct:**
```bash
OKTA_ORG=https://dev-XXXXXXXX.okta.com
curl -s $OKTA_ORG/oauth2/default/.well-known/openid-configuration | jq -r '.issuer'
```

If that prints a URL, your org is live.

### Step 1: Create Neon Dev Branch

**Don't develop against production**. Create a dev branch:

```bash
# List current branches
neon branches list

# Create dev branch (copy-on-write, nearly free)
neon branches create --name dev --parent production

# Get connection strings
neon cs dev --pooled --output json | jq -r '.connection_string'   # DATABASE_URL
neon cs dev --output json | jq -r '.connection_string'            # DIRECT_URL
```

**Alternative**: Use Neon Console Connect dialog:
- Select branch: `dev` (create it first if needed)
- Toggle **Connection pooling ON** → copy for `DATABASE_URL`
- Toggle **Connection pooling OFF** → copy for `DIRECT_URL`

### Step 2: Check Auth.js Version

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform/apps/ledgerlens
grep next-auth package.json
```

- If version starts with `5` or contains `beta` → use `AUTH_*` variable names
- If version starts with `4` → use `OKTA_CLIENT_*` and `NEXTAUTH_*` names

### Step 3: Create .env.local

**For Auth.js v5:**
```bash
cat > .env.local <<'EOF'
# Database (Neon)
DATABASE_URL="<paste pooled connection string>"
DIRECT_URL="<paste direct connection string>"

# Auth.js v5
AUTH_SECRET=""
AUTH_URL="http://localhost:3001"

# Okta
AUTH_OKTA_ID=""
AUTH_OKTA_SECRET=""
AUTH_OKTA_ISSUER=""

# Profile Service (optional)
PROFILE_SERVICE_URL="http://127.0.0.1:8787"
PROFILE_SERVICE_TOKEN=""
EOF
```

**For NextAuth v4:**
```bash
cat > .env.local <<'EOF'
# Database (Neon)
DATABASE_URL="<paste pooled connection string>"
DIRECT_URL="<paste direct connection string>"

# NextAuth v4
NEXTAUTH_SECRET=""
NEXTAUTH_URL="http://localhost:3001"

# Okta
OKTA_CLIENT_ID=""
OKTA_CLIENT_SECRET=""
OKTA_ISSUER=""
OKTA_ORG_URL=""
OKTA_REDIRECT_URI="http://localhost:3001/api/auth/callback/okta"
OKTA_SCOPES="openid profile email groups"

# Profile Service (optional)
PROFILE_SERVICE_URL="http://127.0.0.1:8787"
PROFILE_SERVICE_TOKEN=""
EOF
```

**Generate AUTH_SECRET / NEXTAUTH_SECRET:**
```bash
openssl rand -base64 32
```

**Set file permissions:**
```bash
chmod 600 .env.local
grep -q '^\.env\*\.local' .gitignore || echo '.env*.local' >> .gitignore
```

### Step 4: Create Okta Application

1. **Go to Okta Admin Console:**
   - Sign in at `https://dev-XXXXXXXX.okta.com` (use your actual org URL)
   - Or visit https://developer.okta.com and click into admin dashboard

2. **Create Application:**
   - Navigate: **Applications → Applications → Create App Integration**
   - **Sign-in method**: OIDC – OpenID Connect
   - **Application type**: Web Application
   - Click **Next**

3. **Configure Application:**
   - **App name**: `LedgerLens (local dev)`
   - **Grant type**: 
     - ✅ Authorization Code
     - ✅ Refresh Token (optional)
   - **Sign-in redirect URIs**:
     - `http://localhost:3001/api/auth/callback/okta`
   - **Sign-out redirect URIs**:
     - `http://localhost:3001`
   - **Controlled access**: 
     - Select "Allow everyone in your organization to access"
   - Click **Save**

4. **Get Credentials:**
   - **General tab** → **Client Credentials** section:
     - Copy **Client ID** → paste into `AUTH_OKTA_ID` or `OKTA_CLIENT_ID`
     - Click eye icon → Copy **Client secret** → paste into `AUTH_OKTA_SECRET` or `OKTA_CLIENT_SECRET`

5. **Get Issuer URL:**
   - Navigate: **Security → API → Authorization Servers**
   - Click **default** server
   - Copy **Issuer URI** → paste into `AUTH_OKTA_ISSUER` or `OKTA_ISSUER`
   - Usually: `https://dev-XXXXXXXX.okta.com/oauth2/default`

**Verify issuer:**
```bash
curl -s https://dev-XXXXXXXX.okta.com/oauth2/default/.well-known/openid-configuration | jq -r '.issuer'
```

### Step 5: Install & Verify

```bash
# Install dependencies
pnpm install

# Verify database connection
pnpm prisma db pull

# Expected output: Should show 6+ tables pulled
# ✓ Introspected 6 models and wrote them into prisma/schema.prisma
```

### Step 6: Test Locally

```bash
# Start dev server
pnpm dev --port 3001

# In another terminal, test
curl http://localhost:3001

# Open browser
open http://localhost:3001/login
```

**Test sign-in:**
1. Click "Sign in with Okta"
2. Enter your Okta credentials
3. Should redirect back to `/workspace`
4. Check browser DevTools → Application → Cookies → look for `next-auth.session-token`

---

## 🆘 Troubleshooting

### Error: `redirect_uri did not match`

**Cause**: Redirect URI mismatch between `.env.local` and Okta app settings.

**Fix:**
```bash
# Check your .env.local
grep REDIRECT_URI .env.local

# Must exactly match Okta app settings:
# Applications → LedgerLens → General → Sign-in redirect URIs
# Should include: http://localhost:3001/api/auth/callback/okta
```

### Error: `invalid issuer` or Discovery 404

**Cause**: Wrong `AUTH_OKTA_ISSUER` value.

**Fix:**
```bash
# Test discovery endpoint
curl -s https://dev-XXXXXXXX.okta.com/oauth2/default/.well-known/openid-configuration

# If 404, your issuer is wrong
# Common issues:
# ❌ https://dev-XXXXXXXX.okta.com (missing /oauth2/default)
# ❌ https://login.osakaoaks.org (custom domain not configured)
# ✅ https://dev-XXXXXXXX.okta.com/oauth2/default
```

### Error: `invalid client_secret`

**Cause**: Wrong client secret, or spaces/newlines in `.env.local`.

**Fix:**
```bash
# Re-copy client secret from Okta
# Applications → LedgerLens → General → Client Credentials → eye icon

# Check for extra spaces/newlines
cat -A .env.local | grep CLIENT_SECRET
# Should show: AUTH_OKTA_SECRET="your-secret-here"$
# No extra $ (newline) inside the quotes
```

### DB Connection Times Out Under Load

**Cause**: Using non-pooled URL as `DATABASE_URL`.

**Fix:**
```bash
# Check your connection string
echo $DATABASE_URL | grep pooler

# Should contain: -pooler.
# Example: ep-xxx-pooler.us-east-2.aws.neon.tech

# If missing, swap DATABASE_URL and DIRECT_URL
```

### Port 3001 Already in Use

**Fix:**
```bash
# Find and kill process using port 3001
lsof -ti:3001 | xargs kill -9

# Or use a different port
pnpm dev --port 3002

# Update NEXTAUTH_URL and Okta redirect URI accordingly
```

### Session Not Persisting

**Cause**: Missing or invalid `AUTH_SECRET` / `NEXTAUTH_SECRET`.

**Fix:**
```bash
# Generate new secret
openssl rand -base64 32

# Add to .env.local
# AUTH_SECRET="<paste here>"

# Restart dev server
# Clear browser cookies
```

---

## 📊 Failure Mode Quick Reference

| Symptom | Most Likely Cause | Fix |
|---------|------------------|-----|
| `redirect_uri did not match` | Port mismatch or trailing slash | Check Okta app redirect URIs exactly match `.env.local` |
| `invalid issuer` / discovery 404 | Wrong `AUTH_OKTA_ISSUER` | Run `curl` discovery check, use printed issuer |
| Login works, session empty | `AUTH_SECRET` missing | Generate with `openssl rand -base64 32` |
| DB connects but times out | Using non-pooled URL as `DATABASE_URL` | Swap to URL containing `-pooler` |
| `ECONNREFUSED` to Profile Service | Profile Service not running | Start with `cd services/profile && pnpm dev` |
| SQL paste error in terminal | SQL pasted into shell, not SQL editor | Re-run with proper target (Neon SQL Editor or script) |

---

## 🎯 What Gets Set Up

After completing setup, you'll have:

✅ **Neon PostgreSQL database**
- Dev branch isolated from production
- 6 tables: `person`, `identity_link`, `profile`, `app_grant`, `ledger_entries`, `ledger_activity`
- Row-Level Security enabled
- Connection pooling configured

✅ **Okta OIDC application**
- Client ID and Secret
- Redirect URIs configured
- Correct issuer URL discovered

✅ **Environment configuration**
- `.env.local` with all required variables
- Correct variable names for your Auth.js version
- File permissions set to 0600
- Added to `.gitignore`

✅ **Dependencies installed**
- All npm packages
- Database connection verified

---

## 🚀 Next Steps

After local setup works:

1. **Test the full flow:**
   ```bash
   # Terminal 1: Start Profile Service (if using)
   cd services/profile
   pnpm dev
   
   # Terminal 2: Start LedgerLens
   cd apps/ledgerlens
   pnpm dev
   
   # Terminal 3: Test
   open http://localhost:3001/login
   ```

2. **Deploy to Vercel:**
   - See `VERCEL-ROUTING-SETUP.md`
   - Add environment variables in Vercel dashboard
   - Update Okta redirect URIs to include production URL

3. **Set up Profile Service:**
   - Deploy Profile Service to production
   - Update `PROFILE_SERVICE_URL` in Vercel

4. **Enable MFA (optional):**
   - Okta Admin → Security → Multifactor
   - Enable Okta Verify, Google Authenticator, etc.

---

## 📚 Additional Resources

- **OKTA-SETUP-GUIDE.md** - Complete Okta configuration guide
- **DATABASE-SETUP.md** - Database schema and SQL reference
- **VERCEL-ROUTING-SETUP.md** - Deployment and routing guide
- **ROUTING-COMPLETE.md** - Quick routing reference

---

## 📝 Notes on Custom Domain

If you have **login.osakaoaks.org** configured as an Okta custom domain:

- Once active, Okta mints tokens under that domain
- Tokens from one issuer won't validate against another
- For local dev, use whichever issuer the discovery endpoint returns:
  ```bash
  curl -s https://dev-XXXXXXXX.okta.com/oauth2/default/.well-known/openid-configuration | jq -r '.issuer'
  ```
- Don't guess - always ask the discovery endpoint
- If you flip custom domain on mid-build, update `AUTH_OKTA_ISSUER` and restart

---

**Questions?** See `OKTA-SETUP-GUIDE.md` for detailed troubleshooting or refer to the automated script output.
