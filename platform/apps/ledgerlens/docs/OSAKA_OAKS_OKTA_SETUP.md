# 🏢 Osaka Oaks - Okta Setup Guide

Specific Okta configuration for **Osaka Oaks LLC** LedgerLens application.

---

## 🔑 Your Okta Organization Details

### Native Okta Domain (Use This!)
```
integrator-6797994.okta.com
```

### Admin Console URL
```
https://integrator-6797994-admin.okta.com/admin
```

### Custom Sign-In Domain (Branding/Hosted Sign-In)
```
login.osakaoaks.org
```
**Status:** ✅ Active (Okta-managed, certificate valid through October 8, 2026)  
**Purpose:** Custom branded sign-in page for end users  
**Usage:** User-facing login UI, email links, branded experience

⚠️ **IMPORTANT:** This is the domain **users see** when logging in, but **NOT** the domain used for:
- Okta CLI configuration (`--org-url`)
- API calls and integrations
- OAuth/OIDC issuer configuration

**For CLI/API, always use the native domain:** `integrator-6797994.okta.com`

---

## ✅ Correct Setup Commands

### 1. Login to Okta CLI

```bash
# Login with NATIVE domain
okta login

# When prompted:
Okta Org URL: integrator-6797994.okta.com
Email: your-email@osakaoaks.org
Password: ••••••••
```

**❌ WRONG:**
```bash
Okta Org URL: login.osakaoaks.org  # Custom domain - will fail
```

**✅ CORRECT:**
```bash
Okta Org URL: integrator-6797994.okta.com  # Native domain - works
```

---

### 2. Create LedgerLens Application

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/osaka-oaks-project/platform/apps/ledgerlens

# Create OIDC app with correct flags
okta apps create \
  --app-name "LedgerLens" \
  --redirect-uri "http://localhost:3001/api/auth/callback/okta" \
  --post-logout-redirect-uri "http://localhost:3001"
```

**Key Points:**
- ✅ Use `--app-name` (not `--name`)
- ✅ No `web` positional argument
- ✅ Already logged into native domain

---

### 3. Run Automated Setup

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/osaka-oaks-project/platform/apps/ledgerlens

# Run the corrected setup script
./setup-okta.sh

# Script will:
# 1. ✅ Show your current org (integrator-6797994.okta.com)
# 2. ✅ Verify you're using native domain
# 3. ✅ Create app with correct --app-name flag
# 4. ✅ Generate .env.local with credentials
# 5. ✅ Create admin group
# 6. ✅ Add you to admin group
```

---

## 📋 Your Configuration File

After running setup, your `.env.local` should look like:

```bash
# NextAuth Configuration
NEXTAUTH_URL=http://localhost:3001
NEXTAUTH_SECRET=<generated-secret-32-chars>

# Okta Configuration (Osaka Oaks)
OKTA_ORG_URL=https://integrator-6797994.okta.com
OKTA_CLIENT_ID=0oa... (from app creation)
OKTA_CLIENT_SECRET=Ab1... (from app creation)
OKTA_ISSUER=https://integrator-6797994.okta.com/oauth2/default

# Database
DATABASE_URL=postgresql://user:password@localhost:5432/ledgerlens
```

---

## 🔍 Verify Your Setup

### Check Current Org

```bash
okta org get

# Should output:
# url: https://integrator-6797994.okta.com
```

### Check Config File

```bash
cat ~/.okta/okta.yaml

# Should show:
# url: https://integrator-6797994.okta.com
```

### List Your Applications

```bash
okta apps list

# Should show LedgerLens app
```

---

## 🏢 Organization Structure

### Osaka Oaks Okta Setup

```
Organization: Osaka Oaks LLC
Native Org Domain: integrator-6797994.okta.com (for CLI/API)
Custom Sign-In Domain: login.osakaoaks.org (active, Okta-managed)
Email Domain: osakaoaks.org (sending as admin@osakaoaks.org)
Admin Console: integrator-6797994-admin.okta.com
Certificate Expiry: October 8, 2026
```

**Domain Usage:**
- **Native Domain (`integrator-6797994.okta.com`)**: CLI, API calls, OAuth issuer, backend integrations
- **Custom Domain (`login.osakaoaks.org`)**: User-facing login pages, branded experience, email links

### Applications

```
Application: LedgerLens
Type: Web (OIDC)
Redirect URI: http://localhost:3001/api/auth/callback/okta
             https://ledgerlens.vercel.app/api/auth/callback/okta
```

### Groups

```
admins - System administrators with full access
users - Regular users with standard access
readonly - Read-only users
```

---

## 👥 User Management

### Create Admin User

```bash
# Create user
okta users create \
  --email "user@osakaoaks.org" \
  --first-name "First" \
  --last-name "Last"

# Get user ID from output
USER_ID="<user-id>"

# Get admin group ID
ADMIN_GROUP=$(okta groups list | grep "admins" | grep -o 'id: [^,]*' | cut -d' ' -f2)

# Add to admin group
okta groups add-user $ADMIN_GROUP $USER_ID
```

### Via Admin Console

```bash
# Open admin console
open https://integrator-6797994-admin.okta.com/admin

# Then:
# 1. Directory → People → Add Person
# 2. Fill in details with @osakaoaks.org email
# 3. Directory → Groups → admins → Assign people
```

---

## 🌐 Production Deployment

### Add Production URLs

When deploying to Vercel:

```bash
# Get your app ID
APP_ID=$(okta apps list | grep "LedgerLens" | grep -o 'id: [^,]*' | cut -d' ' -f2)

# Add production redirect URIs
okta apps update $APP_ID \
  --redirect-uri "http://localhost:3001/api/auth/callback/okta" \
  --redirect-uri "https://ledgerlens.vercel.app/api/auth/callback/okta" \
  --post-logout-redirect-uri "http://localhost:3001" \
  --post-logout-redirect-uri "https://ledgerlens.vercel.app"
```

### Update Vercel Environment Variables

In Vercel dashboard, set:

```bash
NEXTAUTH_URL=https://ledgerlens.vercel.app
NEXTAUTH_SECRET=<same-secret-as-local>
OKTA_ORG_URL=https://integrator-6797994.okta.com
OKTA_CLIENT_ID=<your-client-id>
OKTA_CLIENT_SECRET=<your-client-secret>
OKTA_ISSUER=https://integrator-6797994.okta.com/oauth2/default
DATABASE_URL=<production-database-url>
```

---

## 🐛 Troubleshooting

### Error: "Invalid domain" or "custom domain" warning

**Problem:**
```
Okta Org URL [login.osakaoaks.org]: login.osakaoaks.org
The domain you entered appears to be for a custom domain
```

**Explanation:**
- `login.osakaoaks.org` is your **real, active custom sign-in domain** (Okta-managed, valid certificate)
- However, it's for **branding/user-facing login** only
- The Okta CLI requires your **native `*.okta.com` org domain** for API calls
- The CLI flagged it because it doesn't match the `*.okta.com` pattern it expects

**Solution:**
```bash
# Use native org domain for CLI
okta logout
okta login
# Enter: integrator-6797994.okta.com (not login.osakaoaks.org)
```

**Note:** Your users will still see `login.osakaoaks.org` when they log in - that's working correctly!

### Error: "unknown flag: --name"

**Problem:**
```bash
okta apps create --name "LedgerLens"
Error: unknown flag: --name
```

**Solution:**
```bash
# Use --app-name instead
okta apps create --app-name "LedgerLens"
```

### Error: "unexpected argument: web"

**Problem:**
```bash
okta apps create web --app-name "LedgerLens"
Error: accepts 0 arg(s), received 1
```

**Solution:**
```bash
# Remove 'web' positional argument
okta apps create --app-name "LedgerLens"
```

### Can't Find Config

**Check where CLI saved config:**
```bash
cat ~/.okta/okta.yaml

# Should show integrator-6797994.okta.com
```

### Wrong Org Configured

**Re-login with correct org:**
```bash
okta logout
okta login
# Org URL: integrator-6797994.okta.com
```

---

## ✅ Pre-Flight Checklist

Before running setup:

- [ ] Okta CLI installed (`brew install --cask oktadeveloper/tap/okta`)
- [ ] Logged into **native domain** (`integrator-6797994.okta.com`)
- [ ] Using **correct flags** (`--app-name`, not `--name`)
- [ ] In correct directory (`/Users/m1876041/Documents/MYHOME/CODE/osaka-oaks-project/platform/apps/ledgerlens`)
- [ ] Not using custom domain with CLI

---

## 🚀 Complete Setup Flow

```bash
# 1. Navigate to project
cd /Users/m1876041/Documents/MYHOME/CODE/osaka-oaks-project/platform/apps/ledgerlens

# 2. Ensure Okta CLI is installed
brew install --cask oktadeveloper/tap/okta

# 3. Login with native domain
okta login
# Org URL: integrator-6797994.okta.com

# 4. Verify you're on correct org
okta org get
# Should show: url: https://integrator-6797994.okta.com

# 5. Run automated setup
./setup-okta.sh

# 6. Verify .env.local created
cat .env.local

# 7. Start dev server
pnpm dev

# 8. Test login
open http://localhost:3001/login
```

---

## 📚 Documentation Index

All Okta setup documentation has been **corrected and updated**:

1. **`OKTA_CLI_FIX.md`** - Summary of fixes and corrections
2. **`OSAKA_OAKS_OKTA_SETUP.md`** (this file) - Osaka Oaks specific setup
3. **`setup-okta.sh`** - Automated setup script (corrected)
4. **`OKTA_CLI_SETUP.md`** - Complete CLI setup guide (corrected)
5. **`OKTA_CLI_COMMANDS.md`** - Command reference (corrected)
6. **`AUTH_SYSTEM_GUIDE.md`** - Authentication system documentation
7. **`AUTH_TESTING_CHECKLIST.md`** - Testing procedures

---

## 🔗 Quick Links

**Admin Console:**
- https://integrator-6797994-admin.okta.com/admin

**Applications:**
- https://integrator-6797994-admin.okta.com/admin/apps/active

**Users:**
- https://integrator-6797994-admin.okta.com/admin/users

**Groups:**
- https://integrator-6797994-admin.okta.com/admin/groups

**API (Authorization Servers):**
- https://integrator-6797994-admin.okta.com/admin/access/api/authorization-servers

---

## 🎯 Key Takeaways

1. **Always use native domain:** `integrator-6797994.okta.com`
2. **Never use custom domain with CLI:** `login.osakaoaks.org` is for end users only
3. **Use correct CLI flags:** `--app-name` (not `--name`)
4. **Remove positional arguments:** No `web` or `spa` before flags
5. **Verify org before creating apps:** Run `okta org get` first

---

## ✅ All Fixed!

Your Okta CLI documentation and scripts are now corrected for **Osaka Oaks LLC**.

**Ready to go?**
```bash
cd /Users/m1876041/Documents/MYHOME/CODE/osaka-oaks-project/platform/apps/ledgerlens
./setup-okta.sh
```

🎉 **Happy coding!**
