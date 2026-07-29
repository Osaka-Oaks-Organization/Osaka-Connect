# 🔐 Okta Developer Setup with CLI

Complete guide to setting up Okta authentication for LedgerLens using Okta CLI.

---

## 📋 Prerequisites

- Okta Developer Account (free)
- Terminal/Command line access
- LedgerLens project running locally

---

## 🚀 Quick Start with Okta CLI

### 1. Install Okta CLI

**macOS (Homebrew):**
```bash
brew install --cask oktadeveloper/tap/okta
```

**Linux:**
```bash
curl https://raw.githubusercontent.com/okta/okta-cli/master/cli/src/main/scripts/install.sh | bash
```

**Windows (Chocolatey):**
```bash
choco install okta
```

**Manual Download:**
- Visit: https://cli.okta.com
- Download for your OS
- Install and add to PATH

**Verify Installation:**
```bash
okta --version
```

---

## 🔑 Step-by-Step Setup

### Step 1: Create Okta Developer Account (If New)

```bash
# Sign up for Okta Developer (creates free account)
okta register
```

**Follow the prompts:**
- Enter your email
- Enter first name
- Enter last name
- Enter company name (can be "Personal" or "LedgerLens")
- Select region (US, EU, etc.)

**You'll receive:**
- Okta Org URL (e.g., `https://dev-123456.okta.com`)
- Admin email confirmation

**Activate your account:**
- Check your email
- Click activation link
- Set your password

---

### Step 2: Login to Okta CLI

```bash
# Login to your Okta org
okta login
```

**Enter:**
- **Your NATIVE Okta domain** (e.g., `integrator-6797994.okta.com`)
  - ⚠️ **IMPORTANT:** Use your native `*.okta.com` domain, NOT custom domains
  - Find it in your Admin Console URL: `https://YOUR-ORG-admin.okta.com`
  - Example: If admin URL is `https://integrator-6797994-admin.okta.com`, use `integrator-6797994.okta.com`
- Your email
- Your password

**CLI will save credentials to:** `~/.okta/okta.yaml`

**⚠️ Common Mistake:**
```bash
# ❌ WRONG - Custom domain
Okta Org URL: login.osakaoaks.org

# ✅ CORRECT - Native Okta domain
Okta Org URL: integrator-6797994.okta.com
```

---

### Step 3: Create OIDC Application

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/osaka-oaks-project/platform/apps/ledgerlens

# Create new OIDC app for LedgerLens
# ⚠️ Note: Use --app-name (not --name), no 'web' positional argument
okta apps create \
  --app-name "LedgerLens" \
  --redirect-uri "http://localhost:3001/api/auth/callback/okta" \
  --post-logout-redirect-uri "http://localhost:3001"
```

**✅ Correct flags:**
- Use `--app-name` instead of `--name`
- Remove `web` positional argument (not supported in current CLI version)

**This will:**
- ✅ Create a new OIDC Web Application
- ✅ Configure redirect URIs for local development
- ✅ Generate Client ID and Client Secret
- ✅ Output credentials to terminal

**Output will look like:**
```
Okta application configuration:
Client ID: 0oa1a2b3c4d5e6f7g8h9
Client Secret: Ab1Cd2Ef3Gh4Ij5Kl6Mn7Op8Qr9St0Uv1Wx2Yz3
Issuer: https://dev-123456.okta.com/oauth2/default

To set your environment variables, run:
export OKTA_CLIENT_ID=0oa1a2b3c4d5e6f7g8h9
export OKTA_CLIENT_SECRET=Ab1Cd2Ef3Gh4Ij5Kl6Mn7Op8Qr9St0Uv1Wx2Yz3
export OKTA_ISSUER=https://dev-123456.okta.com/oauth2/default
```

---

### Step 4: Configure Environment Variables

**Create/Update `.env.local` file:**

```bash
# Navigate to project directory
cd /Users/m1876041/Documents/MYHOME/CODE/osaka-oaks-project/platform/apps/ledgerlens

# Create .env.local file
cat > .env.local << 'EOF'
# NextAuth Configuration
NEXTAUTH_URL=http://localhost:3001
NEXTAUTH_SECRET=your-super-secret-key-change-this-in-production

# Okta Configuration
OKTA_ORG_URL=https://dev-123456.okta.com
OKTA_CLIENT_ID=0oa1a2b3c4d5e6f7g8h9
OKTA_CLIENT_SECRET=Ab1Cd2Ef3Gh4Ij5Kl6Mn7Op8Qr9St0Uv1Wx2Yz3
OKTA_ISSUER=https://dev-123456.okta.com/oauth2/default

# Database (if using)
DATABASE_URL=your_database_connection_string
EOF
```

**Replace with your actual values from Step 3!**

---

### Step 5: Generate NextAuth Secret

```bash
# Generate a secure random secret
openssl rand -base64 32
```

**Copy the output and add to `.env.local`:**
```bash
NEXTAUTH_SECRET=<paste_generated_secret_here>
```

**Or use this one-liner:**
```bash
echo "NEXTAUTH_SECRET=$(openssl rand -base64 32)" >> .env.local
```

---

### Step 6: Verify Configuration

```bash
# Check your .env.local file
cat .env.local

# Should see:
# NEXTAUTH_URL=http://localhost:3001
# NEXTAUTH_SECRET=<long_random_string>
# OKTA_ORG_URL=https://dev-123456.okta.com
# OKTA_CLIENT_ID=0oa...
# OKTA_CLIENT_SECRET=Ab1...
# OKTA_ISSUER=https://dev-123456.okta.com/oauth2/default
```

---

## 🎯 Complete Setup Script

**Run this entire script to set up everything automatically:**

```bash
#!/bin/bash

cd /Users/m1876041/Documents/MYHOME/CODE/osaka-oaks-project/platform/apps/ledgerlens

echo "🚀 Starting Okta CLI Setup for LedgerLens..."

# Check if Okta CLI is installed
if ! command -v okta &> /dev/null; then
    echo "❌ Okta CLI not found. Installing..."
    brew install --cask oktadeveloper/tap/okta
fi

echo "✅ Okta CLI found: $(okta --version)"

# Login to Okta (will prompt for credentials)
echo "🔐 Logging into Okta..."
okta login

# Create OIDC application
echo "📱 Creating OIDC Application..."
okta apps create \
  --app-name "LedgerLens" \
  --redirect-uri "http://localhost:3001/api/auth/callback/okta" \
  --post-logout-redirect-uri "http://localhost:3001"

# Generate NextAuth secret
echo "🔑 Generating NextAuth secret..."
NEXTAUTH_SECRET=$(openssl rand -base64 32)

# Prompt for Okta values (or extract from CLI output)
echo ""
echo "📝 Please enter your Okta configuration:"
read -p "Okta Org URL (e.g., https://dev-123456.okta.com): " OKTA_ORG_URL
read -p "Client ID: " OKTA_CLIENT_ID
read -p "Client Secret: " OKTA_CLIENT_SECRET

# Create .env.local
cat > .env.local << EOF
# NextAuth Configuration
NEXTAUTH_URL=http://localhost:3001
NEXTAUTH_SECRET=${NEXTAUTH_SECRET}

# Okta Configuration
OKTA_ORG_URL=${OKTA_ORG_URL}
OKTA_CLIENT_ID=${OKTA_CLIENT_ID}
OKTA_CLIENT_SECRET=${OKTA_CLIENT_SECRET}
OKTA_ISSUER=${OKTA_ORG_URL}/oauth2/default

# Database
DATABASE_URL=postgresql://user:password@localhost:5432/ledgerlens
EOF

echo "✅ .env.local created successfully!"
echo ""
echo "🎉 Setup complete! Start your dev server:"
echo "   pnpm dev"
echo ""
echo "🔗 Then visit: http://localhost:3001"
```

**Save this as `setup-okta.sh` and run:**
```bash
chmod +x setup-okta.sh
./setup-okta.sh
```

---

## 🔧 Additional Okta CLI Commands

### View Your Applications

```bash
# List all applications
okta apps list

# Get details of specific app
okta apps get <app-id>
```

### Update Application

```bash
# Add production redirect URI
okta apps update <app-id> \
  --redirect-uri "https://ledgerlens.vercel.app/api/auth/callback/okta"
```

### Manage Users

```bash
# List users
okta users list

# Create a user
okta users create

# Deactivate a user
okta users deactivate <user-id>
```

### Create Groups

```bash
# Create admin group
okta groups create --name "admins" --description "LedgerLens Administrators"

# Add user to group
okta groups add-user <group-id> <user-id>
```

### View Current Configuration

```bash
# Show current org info
okta org get

# Show stored credentials
cat ~/.okta/okta.yaml
```

---

## 🎨 Okta Admin Console (Web UI)

**Access your Okta dashboard:**
```bash
# Open Okta admin console in browser
open https://dev-123456.okta.com/admin/dashboard
```

**Or use CLI:**
```bash
okta admin
```

**In the Admin Console, you can:**
- View all applications
- Manage users and groups
- Configure authentication policies
- Set up MFA (Multi-Factor Authentication)
- Customize sign-in page
- View security logs

---

## 👥 Create Admin User

### Option 1: Via CLI

```bash
# Create admin group
okta groups create --name "admins" --description "System Administrators"

# Get the group ID from output
# Then add your user to the group
okta groups add-user <group-id> <your-user-id>
```

### Option 2: Via Admin Console

1. Login to https://dev-123456.okta.com/admin
2. Go to **Directory → Groups**
3. Click **Add Group**
4. Name: `admins`
5. Click **Save**
6. Click the group → **Assign people**
7. Add your user

---

## 🔐 Configure Group Claims

To pass group membership to your app:

### Via CLI

```bash
# Update authorization server to include groups claim
okta authz-servers update default \
  --group-claim-name groups \
  --group-claim-type "groups"
```

### Via Admin Console

1. Go to **Security → API → Authorization Servers**
2. Click **default**
3. Go to **Claims** tab
4. Click **Add Claim**
5. Configure:
   - Name: `groups`
   - Include in: ID Token, Always
   - Value type: Groups
   - Filter: Regex `.*` (all groups)
6. Click **Create**

---

## 🌐 Add Production URLs

When deploying to Vercel/production:

```bash
# Get your app ID
okta apps list

# Update redirect URIs to include production
okta apps update <app-id> \
  --redirect-uri "http://localhost:3001/api/auth/callback/okta" \
  --redirect-uri "https://ledgerlens.vercel.app/api/auth/callback/okta" \
  --post-logout-redirect-uri "http://localhost:3001" \
  --post-logout-redirect-uri "https://ledgerlens.vercel.app"
```

**Or manually in Admin Console:**
1. Go to **Applications → LedgerLens**
2. Edit **Sign-in redirect URIs**
3. Add production URL: `https://ledgerlens.vercel.app/api/auth/callback/okta`
4. Click **Save**

---

## 🧪 Test Authentication

### 1. Start Dev Server

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/osaka-oaks-project/platform/apps/ledgerlens
pnpm dev
```

### 2. Visit Login Page

```bash
open http://localhost:3001/login
```

### 3. Click "Sign in with Okta"

- Should redirect to Okta login page
- Enter your Okta credentials
- Should redirect back to app
- Should be logged in!

### 4. Verify Session

Visit: http://localhost:3001/profile

Should show:
- Your name and email
- User ID
- Roles
- Groups

---

## 🐛 Troubleshooting

### Error: "Okta CLI not found"

```bash
# Install Okta CLI
brew install --cask oktadeveloper/tap/okta

# Or download from https://cli.okta.com
```

### Error: "Invalid credentials"

```bash
# Re-login
okta login

# Or logout and login again
okta logout
okta login
```

### Error: "Redirect URI mismatch"

**Check that redirect URIs match exactly:**

**Expected:**
```
http://localhost:3001/api/auth/callback/okta
```

**Verify in Okta:**
```bash
okta apps get <app-id>
```

**Update if needed:**
```bash
okta apps update <app-id> \
  --redirect-uri "http://localhost:3001/api/auth/callback/okta"
```

### Error: "Session is null after login"

**Check environment variables:**
```bash
cat .env.local

# Must have:
# NEXTAUTH_URL=http://localhost:3001
# NEXTAUTH_SECRET=<secret>
# OKTA_CLIENT_ID=<id>
# OKTA_CLIENT_SECRET=<secret>
# OKTA_ISSUER=<issuer>
```

**Restart dev server:**
```bash
# Stop server (Ctrl+C)
pnpm dev
```

### Groups Not Showing

**Verify groups claim is configured:**

```bash
# Check authorization server settings
okta authz-servers get default
```

**Should include groups claim in token.**

---

## 📚 Environment Variables Reference

### Required Variables

```bash
# NextAuth
NEXTAUTH_URL=http://localhost:3001                    # Your app URL
NEXTAUTH_SECRET=<random_32_char_string>               # Generate with: openssl rand -base64 32

# Okta
OKTA_ORG_URL=https://dev-123456.okta.com              # Your Okta org URL
OKTA_CLIENT_ID=0oa1a2b3c4d5e6f7g8h9                   # From okta apps create
OKTA_CLIENT_SECRET=Ab1Cd2Ef3Gh4Ij5Kl6Mn7Op8Qr9St0     # From okta apps create
OKTA_ISSUER=https://dev-123456.okta.com/oauth2/default # Issuer URL
```

### Optional Variables

```bash
# Database (if using backend verification)
DATABASE_URL=postgresql://user:password@localhost:5432/ledgerlens

# Node Environment
NODE_ENV=development
```

---

## 🔗 Useful Links

- **Okta CLI Docs:** https://cli.okta.com
- **Okta Developer Console:** https://developer.okta.com
- **Okta Admin Console:** https://dev-YOUR-ORG.okta.com/admin
- **NextAuth Okta Provider:** https://next-auth.js.org/providers/okta

---

## ✅ Checklist

- [ ] Install Okta CLI (`brew install --cask oktadeveloper/tap/okta`)
- [ ] Create Okta Developer account (`okta register`)
- [ ] Login to Okta CLI (`okta login`)
- [ ] Create OIDC application (`okta apps create web`)
- [ ] Configure `.env.local` with credentials
- [ ] Generate NextAuth secret (`openssl rand -base64 32`)
- [ ] Create admin group (`okta groups create --name admins`)
- [ ] Add groups claim to authorization server
- [ ] Add production redirect URIs (when deploying)
- [ ] Test login flow
- [ ] Verify profile page shows correct data

---

## 🎉 You're Done!

Your Okta authentication is now set up!

**Start the dev server:**
```bash
cd /Users/m1876041/Documents/MYHOME/CODE/osaka-oaks-project/platform/apps/ledgerlens
pnpm dev
```

**Test login:**
```bash
open http://localhost:3001/login
```

**Happy authenticating!** 🚀
