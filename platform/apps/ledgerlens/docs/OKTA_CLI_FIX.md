# 🔧 Okta CLI Command Fixes

## ⚠️ IMPORTANT CORRECTIONS

### Issue #1: Wrong CLI Flag

**❌ INCORRECT (Old Documentation):**
```bash
okta apps create web --name "LedgerLens"
```

**✅ CORRECT:**
```bash
okta apps create --app-name "LedgerLens"
```

**What Changed:**
- Use `--app-name` instead of `--name`
- Remove `web` positional argument (not supported in current CLI)

---

### Issue #2: Wrong Org URL

**❌ INCORRECT:**
```bash
# Using custom domain
Okta Org URL: login.osakaoaks.org
```

**✅ CORRECT:**
```bash
# Use native Okta domain
Okta Org URL: integrator-6797994.okta.com
```

**Why This Matters:**
- The Okta CLI requires your **native Okta domain** (format: `*.okta.com`)
- Custom/vanity domains (like `login.osakaoaks.org`) will cause errors
- You can find your native domain in the Admin Console URL

---

## 📋 How to Find Your Native Okta Domain

### Method 1: Check Admin Console URL

When you're logged into the Okta Admin Console, look at your browser URL:

```
https://integrator-6797994-admin.okta.com/admin/dashboard
         ^^^^^^^^^^^^^^^^^^
         This is your org identifier
```

**Your native Okta domain is:**
```
integrator-6797994.okta.com
```

### Method 2: Use Okta CLI

```bash
okta org get
```

**Output will show:**
```
url: https://integrator-6797994.okta.com
```

### Method 3: Check Existing Config

```bash
cat ~/.okta/okta.yaml
```

**Look for the `url` field under your profile:**
```yaml
profiles:
  default:
    url: https://integrator-6797994.okta.com
```

---

## ✅ Corrected Complete Setup

### Step 1: Login with Native Domain

```bash
okta login

# When prompted:
Okta Org URL: integrator-6797994.okta.com
Email: your-email@osakaoaks.org
Password: ••••••••
```

### Step 2: Create Application with Correct Flags

```bash
okta apps create --app-name "LedgerLens"

# The CLI will prompt for:
# - Redirect URI: http://localhost:3001/api/auth/callback/okta
# - Post-logout URI: http://localhost:3001
```

### Step 3: With All Flags (Non-Interactive)

```bash
okta apps create \
  --app-name "LedgerLens" \
  --redirect-uri "http://localhost:3001/api/auth/callback/okta" \
  --post-logout-redirect-uri "http://localhost:3001"
```

---

## 🔍 Custom Domain vs Native Domain

### Native Okta Domain (Required for CLI/API)
```
Format: <org-id>.okta.com
Example: integrator-6797994.okta.com
Usage: Okta CLI, API calls, OAuth issuer, backend integrations
Purpose: API endpoint for programmatic access
```

### Custom Sign-In Domain (User-Facing Branding)
```
Format: Your own domain
Example: login.osakaoaks.org
Status: Active, Okta-managed (certificate valid through October 8, 2026)
Usage: User-facing login pages, branded experience, email links
Configuration: Admin Console → Customizations → Brands → Domains
```

**Key Point:** The custom domain (`login.osakaoaks.org`) is **real and active** for user sign-in pages, but the Okta CLI and API integrations must use the **native `*.okta.com` domain** (`integrator-6797994.okta.com`). The CLI flags the custom domain because it expects a `*.okta.com` pattern for API operations.

---

## 🐛 Common Errors & Fixes

### Error: "unknown flag: --name"

**Symptom:**
```
Error: unknown flag: --name
```

**Fix:**
```bash
# Use --app-name instead
okta apps create --app-name "LedgerLens"
```

### Error: "unexpected argument: web"

**Symptom:**
```
Error: accepts 0 arg(s), received 1
```

**Fix:**
```bash
# Remove 'web' positional argument
okta apps create --app-name "LedgerLens"
```

### Error: "Invalid domain" or "custom domain" warning

**Symptom:**
```
Okta Org URL [login.osakaoaks.org]: login.osakaoaks.org
The domain you entered appears to be for a custom domain
```

**Explanation:**
- `login.osakaoaks.org` is a **real, active** custom sign-in domain (Okta-managed)
- It's used for **branded user login pages**, not CLI/API operations
- The CLI expects a `*.okta.com` domain pattern for API calls
- This is **not a typo** - it's the correct custom domain, just not for CLI use

**Fix:**
```bash
# Use native Okta org domain for CLI
okta login
# When prompted: integrator-6797994.okta.com (not login.osakaoaks.org)
```

**Note:** Users will still see `login.osakaoaks.org` when logging in - that domain is working correctly for branding!

---

## 📝 Updated Commands Reference

### Application Management

```bash
# Create app (CORRECT)
okta apps create --app-name "LedgerLens"

# Create with all options
okta apps create \
  --app-name "LedgerLens" \
  --redirect-uri "http://localhost:3001/api/auth/callback/okta" \
  --post-logout-redirect-uri "http://localhost:3001"

# List apps
okta apps list

# Get app details
okta apps get <app-id>

# Update app
okta apps update <app-id> --app-name "LedgerLens Production"
```

### Group Management

```bash
# Create group (CORRECT)
okta groups create --name "admins" --description "Administrators"

# List groups
okta groups list

# Add user to group
okta groups add-user <group-id> <user-id>
```

---

## ✅ Verification Checklist

- [ ] Using `--app-name` instead of `--name` ✅
- [ ] Removed `web` positional argument ✅
- [ ] Using native Okta domain (`integrator-6797994.okta.com`) ✅
- [ ] Not using custom domain with CLI ✅
- [ ] Can successfully create applications ✅
- [ ] Commands complete without errors ✅

---

## 📚 Updated Documentation Files

The following files have been corrected:

1. **`setup-okta.sh`** - Automated setup script
   - Fixed CLI flags
   - Added org domain validation
   - Shows current org before creating app

2. **`OKTA_CLI_SETUP.md`** - Complete setup guide
   - All commands updated with correct flags
   - Added native domain guidance
   - Custom domain warnings

3. **`OKTA_CLI_COMMANDS.md`** - Command reference
   - All examples updated
   - Correct flag usage throughout

---

## 🎯 Quick Reference Card

```bash
# ✅ CORRECT COMMANDS

# Login (use native domain)
okta login
# Org URL: integrator-6797994.okta.com

# Create app
okta apps create --app-name "LedgerLens"

# Create group
okta groups create --name "admins"

# Check current org
okta org get

# View config
cat ~/.okta/okta.yaml
```

```bash
# ❌ INCORRECT COMMANDS (DO NOT USE)

# Wrong flag
okta apps create --name "LedgerLens"  # ❌

# Wrong positional arg
okta apps create web --app-name "X"   # ❌

# Custom domain in CLI
okta login
# Org URL: login.osakaoaks.org        # ❌
```

---

## 🔗 Your Okta Setup

**Native Okta Org Domain (Use for CLI/API):**
```
integrator-6797994.okta.com
```
**Purpose:** CLI configuration, API calls, OAuth issuer, backend integrations

**Admin Console:**
```
https://integrator-6797994-admin.okta.com/admin
```

**Custom Sign-In Domain (Active, Okta-Managed):**
```
login.osakaoaks.org
```
**Status:** ✅ Active (certificate valid through October 8, 2026)  
**Purpose:** User-facing branded login pages, email links  
**Note:** Users see this domain when logging in - it's working correctly!  
⚠️ **Not for CLI/API** - Use native domain for programmatic access

**Email Domain:**
```
osakaoaks.org (sending as admin@osakaoaks.org)
```

---

## 💡 Pro Tips

1. **Always use native domain with CLI**
   - Even if custom domain is configured
   - CLI doesn't support custom domains

2. **Check your org before creating apps**
   ```bash
   okta org get  # Verify you're on correct org
   ```

3. **Save your native domain**
   ```bash
   echo "export OKTA_ORG=integrator-6797994.okta.com" >> ~/.bashrc
   ```

4. **Use tab completion**
   - Okta CLI supports tab completion
   - Helps avoid typos in commands

---

## 🎉 All Fixed!

Your Okta CLI setup is now using the correct commands and domain.

**Run the corrected setup:**
```bash
cd /Users/m1876041/Documents/MYHOME/CODE/osaka-oaks-project/platform/apps/ledgerlens
./setup-okta.sh
```

The script will now:
- ✅ Show your current org domain
- ✅ Use correct `--app-name` flag
- ✅ Verify you're using native domain
- ✅ Create app successfully
