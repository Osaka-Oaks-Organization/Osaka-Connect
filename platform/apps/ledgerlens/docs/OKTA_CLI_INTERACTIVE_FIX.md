# 🔧 Okta CLI Interactive Mode Issues & Fixes

## 🚨 Problems Encountered

### 1. CLI Went Into Interactive Mode
When running `okta apps create --app-name "LedgerLens"`, the CLI ignored redirect URI flags and prompted for interactive input.

### 2. Wrong Redirect URIs Configured
- **Should be:** `http://localhost:3001/api/auth/callback/okta`
- **Actually entered:** `http://localhost:3000/login/oauth2/code/okta` (wrong port + path)
- **Post-logout:** `http://localhost:8080,` (wrong port + typo)

### 3. Your Created App Details
```
Client ID: 0oa14t502f2DZLSuu698
Status: Created but needs redirect URI fix
```

---

## ✅ Fix Your App Configuration

### Step 1: Update Redirect URIs

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/osaka-oaks-project/platform/apps/ledgerlens

# Update the app with correct URIs
okta apps update 0oa14t502f2DZLSuu698 \
  --redirect-uri "http://localhost:3001/api/auth/callback/okta" \
  --post-logout-redirect-uri "http://localhost:3001"
```

### Step 2: Get Your Client Secret

```bash
# View app details to get client secret
okta apps get 0oa14t502f2DZLSuu698
```

**Look for:**
- Client ID: `0oa14t502f2DZLSuu698`
- Client Secret: (will be shown in output)

---

## 📝 Create .env.local

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/osaka-oaks-project/platform/apps/ledgerlens

# Generate NextAuth secret
NEXTAUTH_SECRET=$(openssl rand -base64 32)

# Create .env.local with your values
cat > .env.local << 'EOF'
# NextAuth Configuration
NEXTAUTH_URL=http://localhost:3001
NEXTAUTH_SECRET=REPLACE_WITH_GENERATED_SECRET

# Okta Configuration (Osaka Oaks)
OKTA_ORG_URL=https://integrator-6797994.okta.com
OKTA_CLIENT_ID=0oa14t502f2DZLSuu698
OKTA_CLIENT_SECRET=REPLACE_WITH_YOUR_CLIENT_SECRET
OKTA_ISSUER=https://integrator-6797994.okta.com/oauth2/default

# Database
DATABASE_URL=postgresql://user:password@localhost:5432/ledgerlens
EOF

echo "Generated NextAuth Secret: $NEXTAUTH_SECRET"
echo ""
echo "Now edit .env.local and replace:"
echo "1. NEXTAUTH_SECRET with the secret shown above"
echo "2. OKTA_CLIENT_SECRET with secret from 'okta apps get' command"
```

---

## 🎯 Better Way: Use Admin Console

Since the CLI interactive mode is problematic, use the web console:

### Option 1: Fix Via Web Console

```bash
# Open admin console
open https://integrator-6797994-admin.okta.com/admin/apps/active
```

**Then:**
1. Find "LedgerLens" application (Client ID: 0oa14t502f2DZLSuu698)
2. Click on it
3. Go to **General Settings** → Edit
4. **Sign-in redirect URIs:**
   - Remove: `http://localhost:3000/login/oauth2/code/okta`
   - Remove: `http://localhost:8080,`
   - Add: `http://localhost:3001/api/auth/callback/okta`
5. **Sign-out redirect URIs:**
   - Add: `http://localhost:3001`
6. Click **Save**
7. Go to **Client Credentials** tab to get Client Secret

### Option 2: Delete and Recreate

```bash
# Delete the misconfigured app
okta apps delete 0oa14t502f2DZLSuu698

# Create new app using interactive mode correctly
okta apps create

# When prompted:
# Type of Application: 1 (Web)
# Framework: 5 (Other)
# Redirect URI: http://localhost:3001/api/auth/callback/okta
# Post Logout URI: http://localhost:3001
# App name: LedgerLens
```

---

## 🐛 Issues Explained

### Issue 1: Interactive Mode Confusion

**Problem:** CLI prompts for application type even with `--app-name` flag.

**Why:** The `--redirect-uri` and `--post-logout-redirect-uri` flags must be provided together with `--app-name` OR the CLI goes interactive.

**Correct Usage:**
```bash
# Provide ALL flags to avoid interactive mode
okta apps create \
  --app-name "LedgerLens" \
  --redirect-uri "http://localhost:3001/api/auth/callback/okta" \
  --post-logout-redirect-uri "http://localhost:3001"
```

### Issue 2: Wrong Port Numbers

**Problem:** NextAuth uses `/api/auth/callback/okta`, not Spring Boot paths.

**LedgerLens runs on:**
- Port: 3001 (not 3000, not 8080)
- Path: `/api/auth/callback/okta` (NextAuth standard)

### Issue 3: Menu Selection

**Problem:** Must enter number (1, 2, 3) not text (Web, web).

**Correct:**
- Type: `1` for Web
- Framework: `5` for Other
- Don't type "Web" or "web"

---

## ✅ Correct Command (Non-Interactive)

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/osaka-oaks-project/platform/apps/ledgerlens

# This should work without interactive prompts
okta apps create \
  --app-name "LedgerLens" \
  --redirect-uri "http://localhost:3001/api/auth/callback/okta" \
  --post-logout-redirect-uri "http://localhost:3001"
```

**If this still goes interactive, the CLI version may not support non-interactive app creation fully.**

---

## 🧪 Test Your Configuration

### 1. Verify .env.local

```bash
cat .env.local

# Should have:
# NEXTAUTH_URL=http://localhost:3001
# NEXTAUTH_SECRET=<32-char-secret>
# OKTA_CLIENT_ID=0oa14t502f2DZLSuu698
# OKTA_CLIENT_SECRET=<your-secret>
# OKTA_ISSUER=https://integrator-6797994.okta.com/oauth2/default
```

### 2. Check App Configuration

```bash
# View app details
okta apps get 0oa14t502f2DZLSuu698

# Verify redirect URIs:
# - Should have: http://localhost:3001/api/auth/callback/okta
# - Should NOT have: http://localhost:3000/... or http://localhost:8080...
```

### 3. Start Dev Server

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/osaka-oaks-project/platform/apps/ledgerlens

pnpm dev
```

### 4. Test Login

```bash
# Open in browser
open http://localhost:3001/login

# Click "Sign in with Okta"
# Should redirect to: https://login.osakaoaks.org
# After login, should redirect back to: http://localhost:3001
```

---

## 📋 Quick Fix Checklist

- [ ] Update app redirect URIs (use `okta apps update` or web console)
- [ ] Get client secret (`okta apps get 0oa14t502f2DZLSuu698`)
- [ ] Create `.env.local` with correct values
- [ ] Verify port 3001 (not 3000 or 8080)
- [ ] Verify path `/api/auth/callback/okta` (not Spring Boot path)
- [ ] Test login flow

---

## 🔑 Your App Credentials

```bash
# Application Details
Client ID: 0oa14t502f2DZLSuu698
Org URL: https://integrator-6797994.okta.com
Issuer: https://integrator-6797994.okta.com/oauth2/default

# Correct Redirect URIs
Sign-in: http://localhost:3001/api/auth/callback/okta
Sign-out: http://localhost:3001

# Get Client Secret
okta apps get 0oa14t502f2DZLSuu698
```

---

## 💡 Recommendation

**Use the web admin console for initial setup:**
1. More visual feedback
2. Less prone to typos
3. Can see all settings clearly
4. Easier to verify configuration

**Use CLI for:**
- Listing apps/users
- Bulk operations
- Automation scripts
- Quick checks

---

## 🚀 Next Steps

1. **Fix redirect URIs** (most important!)
2. **Get client secret**
3. **Create `.env.local`**
4. **Test login**

Run this now:
```bash
# Fix URIs
okta apps update 0oa14t502f2DZLSuu698 \
  --redirect-uri "http://localhost:3001/api/auth/callback/okta" \
  --post-logout-redirect-uri "http://localhost:3001"

# Get credentials
okta apps get 0oa14t502f2DZLSuu698
```

Then create your `.env.local` file! 🎉
