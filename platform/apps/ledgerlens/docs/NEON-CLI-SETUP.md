# Neon CLI Setup Guide

Complete setup guide for using Neon CLI to automate environment configuration.

---

## 🎯 Why Use Neon CLI?

- **No manual copying**: Automatically fetch connection strings
- **Branch management**: Create/delete dev branches easily
- **Secure**: No passwords in chat or screenshots
- **Scriptable**: Automate environment setup

---

## 📦 Step 1: Install Neon CLI

### Option A: Homebrew (Recommended for macOS)

```bash
brew install neonctl
```

### Option B: Curl Installer

```bash
curl -fsSL https://neon.tech/install.sh | bash

# Add to PATH
echo 'export PATH="$HOME/.neon/bin:$PATH"' >> ~/.zshrc
source ~/.zshrc
```

### Verify Installation

```bash
neon --version
# Should show: neonctl version x.x.x
```

---

## 🔐 Step 2: Authenticate

```bash
neon auth
```

This will:
1. Open browser to Neon OAuth page
2. Ask you to authorize the CLI
3. Store credentials in `~/.neon/credentials.json`

**Alternative for CI/CD:**
```bash
export NEON_API_KEY="your-api-key"
# Get API key from: https://console.neon.tech → Account Settings → API Keys
```

---

## 📋 Step 3: Explore Your Project

```bash
# List all projects
neon projects list

# Set default project (optional)
neon set-context --project-id your-project-id

# List branches
neon branches list

# Create dev branch
neon branches create --name dev --parent main

# Delete a branch
neon branches delete dev
```

---

## 🔗 Step 4: Get Connection Strings

```bash
# Pooled connection (for app runtime)
neon cs dev --pooled

# Direct connection (for migrations)
neon cs dev

# As JSON (for scripting)
neon cs dev --pooled --output json | jq -r '.connection_string'
```

---

## 🤖 Automated Setup Script

Save this as `setup-env-with-neon-cli.sh`:

```bash
#!/usr/bin/env bash
set -euo pipefail

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${GREEN}  LedgerLens Environment Setup (Neon CLI)${NC}"
echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo

# Check prerequisites
echo -e "${YELLOW}Checking prerequisites...${NC}"
command -v neon >/dev/null 2>&1 || {
  echo -e "${RED}Error: neon CLI not found${NC}"
  echo "Install: curl -fsSL https://neon.tech/install.sh | bash"
  exit 1
}

command -v jq >/dev/null 2>&1 || {
  echo -e "${RED}Error: jq not found${NC}"
  echo "Install: brew install jq"
  exit 1
}

echo -e "${GREEN}✓ Prerequisites met${NC}"
echo

# Check authentication
echo -e "${YELLOW}Checking Neon authentication...${NC}"
if ! neon projects list >/dev/null 2>&1; then
  echo -e "${RED}Error: Not authenticated with Neon${NC}"
  echo "Run: neon auth"
  exit 1
fi
echo -e "${GREEN}✓ Authenticated${NC}"
echo

# Create dev branch if it doesn't exist
echo -e "${YELLOW}Setting up dev branch...${NC}"
if neon branches list 2>/dev/null | grep -q '^dev\s'; then
  echo -e "${GREEN}✓ Dev branch exists${NC}"
else
  echo "Creating dev branch..."
  neon branches create --name dev --parent main >/dev/null 2>&1 && \
    echo -e "${GREEN}✓ Dev branch created${NC}" || \
    echo -e "${YELLOW}⚠ Could not create dev branch (using default)${NC}"
fi
echo

# Get connection strings
echo -e "${YELLOW}Fetching database connection strings...${NC}"
DATABASE_URL=$(neon cs dev --pooled --output json 2>/dev/null | jq -r '.connection_string')
DATABASE_URL_UNPOOLED=$(neon cs dev --output json 2>/dev/null | jq -r '.connection_string')

if [ -z "$DATABASE_URL" ] || [ "$DATABASE_URL" = "null" ]; then
  echo -e "${RED}Error: Could not fetch connection strings${NC}"
  echo "Make sure you have access to the project and dev branch exists"
  exit 1
fi

echo -e "${GREEN}✓ Connection strings retrieved${NC}"
echo

# Get Okta issuer
echo -e "${YELLOW}Detecting Okta configuration...${NC}"
echo -e "Enter your Okta org URL (e.g., https://integrator-6797994.okta.com):"
read -r OKTA_ORG_URL
OKTA_ORG_URL="${OKTA_ORG_URL%/}"

OKTA_ISSUER=$(curl -s "${OKTA_ORG_URL}/oauth2/default/.well-known/openid-configuration" 2>/dev/null | jq -r '.issuer' 2>/dev/null)

if [ -z "$OKTA_ISSUER" ] || [ "$OKTA_ISSUER" = "null" ]; then
  echo -e "${YELLOW}⚠ Could not auto-detect issuer, using default format${NC}"
  OKTA_ISSUER="${OKTA_ORG_URL}/oauth2/default"
else
  echo -e "${GREEN}✓ Issuer detected: ${OKTA_ISSUER}${NC}"
fi
echo

# Get Okta credentials
echo -e "${YELLOW}Okta Application Credentials${NC}"
echo -e "Visit: ${OKTA_ORG_URL}/admin"
echo -e "Applications → LedgerLens → General Tab"
echo
echo -e "Enter Okta Client ID:"
read -r OKTA_CLIENT_ID

echo -e "Enter Okta Client Secret (input hidden):"
read -rs OKTA_CLIENT_SECRET
echo

# Generate secrets
echo -e "${YELLOW}Generating AUTH_SECRET...${NC}"
AUTH_SECRET=$(openssl rand -base64 32)
echo -e "${GREEN}✓ Generated${NC}"
echo

# Write .env.local
echo -e "${YELLOW}Writing .env.local...${NC}"

cat > .env.local << EOF
# =============================================================================
# NEON DATABASE (Auto-fetched via Neon CLI)
# =============================================================================

# Pooled connection - USE THIS for runtime queries
DATABASE_URL="${DATABASE_URL}"

# Direct connection - USE THIS for migrations only
DATABASE_URL_UNPOOLED="${DATABASE_URL_UNPOOLED}"

# =============================================================================
# AUTH.JS v5
# =============================================================================

# Session signing/encryption secret
AUTH_SECRET="${AUTH_SECRET}"

# Local dev URL (auto-inferred on Vercel)
AUTH_URL="http://localhost:3001"

# =============================================================================
# OKTA OIDC
# =============================================================================

# Client ID from Okta app
AUTH_OKTA_ID="${OKTA_CLIENT_ID}"

# Client secret from Okta app
AUTH_OKTA_SECRET="${OKTA_CLIENT_SECRET}"

# Issuer URL - Must include /oauth2/default
AUTH_OKTA_ISSUER="${OKTA_ISSUER}"

# =============================================================================
# PROFILE SERVICE (Optional)
# =============================================================================

PROFILE_SERVICE_URL="http://127.0.0.1:8787"
PROFILE_SERVICE_TOKEN=""
EOF

chmod 600 .env.local
echo -e "${GREEN}✓ .env.local created (mode 600)${NC}"
echo

# Update .gitignore
if ! grep -q '^\.env.*\.local' .gitignore 2>/dev/null; then
  echo '.env*.local' >> .gitignore
  echo -e "${GREEN}✓ Updated .gitignore${NC}"
fi

# Verify setup
echo -e "${YELLOW}Verifying setup...${NC}"

# Check Prisma
if [ -f "prisma/schema.prisma" ]; then
  echo -e "${GREEN}✓ Prisma schema exists${NC}"
else
  echo -e "${YELLOW}⚠ No Prisma schema found - run: pnpm prisma init${NC}"
fi

# Check dependencies
if [ -f "package.json" ]; then
  if grep -q "next-auth" package.json; then
    echo -e "${GREEN}✓ NextAuth installed${NC}"
  else
    echo -e "${YELLOW}⚠ NextAuth not found - run: pnpm add next-auth@beta${NC}"
  fi
fi

echo
echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${GREEN}✓ Setup Complete!${NC}"
echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo
echo -e "Configuration Summary:"
echo -e "  Database: ${GREEN}✓${NC} Connected to Neon (pooled + direct)"
echo -e "  Auth: ${GREEN}✓${NC} AUTH_SECRET generated"
echo -e "  Okta: ${GREEN}✓${NC} Configured with issuer ${OKTA_ISSUER}"
echo
echo -e "Next steps:"
echo -e "  1. ${YELLOW}pnpm install${NC}"
echo -e "  2. ${YELLOW}pnpm prisma db pull --url=\"\$DATABASE_URL\"${NC}"
echo -e "  3. ${YELLOW}pnpm prisma generate${NC}"
echo -e "  4. ${YELLOW}pnpm dev --port 3001${NC}"
echo -e "  5. Open ${YELLOW}http://localhost:3001/login${NC}"
echo
echo -e "Troubleshooting:"
echo -e "  - Check logs: ${YELLOW}pnpm dev${NC}"
echo -e "  - View DB: ${YELLOW}pnpm prisma studio${NC}"
echo -e "  - Test issuer: ${YELLOW}curl -s \$AUTH_OKTA_ISSUER/.well-known/openid-configuration${NC}"
echo
```

---

## 🚀 Usage

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform/apps/ledgerlens

# Make executable
chmod +x setup-env-with-neon-cli.sh

# Run it
./setup-env-with-neon-cli.sh
```

---

## 🔄 Rotating Database Password

If your password was exposed (e.g., in chat logs), rotate it:

### Method 1: Via Neon Console (Browser)
1. Go to https://console.neon.tech
2. Select your project
3. Click "Connect" → "Reset password"
4. Copy new connection strings
5. Update `.env.local`

### Method 2: Via Neon CLI
```bash
# Get current connection info
neon cs dev --pooled

# After password reset in console, fetch new strings
neon cs dev --pooled > /tmp/new-db-url.txt
neon cs dev > /tmp/new-db-url-direct.txt

# Update .env.local manually or re-run setup script
```

---

## 🛡️ Security Best Practices

1. **Never commit `.env.local`**
   ```bash
   git check-ignore -v .env.local
   # Should show: .gitignore matches
   ```

2. **Use different secrets per environment**
   ```bash
   # Dev
   AUTH_SECRET="dev-secret-here"
   
   # Production (in Vercel)
   AUTH_SECRET="prod-secret-here"  # Different!
   ```

3. **Rotate credentials if exposed**
   - Database password exposed → Reset in Neon console
   - Okta secret exposed → Regenerate in Okta app settings
   - AUTH_SECRET exposed → Generate new with `openssl rand -base64 32`

4. **Use branch-specific connections**
   ```bash
   # Dev branch (local)
   neon cs dev --pooled
   
   # Production branch (Vercel)
   neon cs production --pooled
   ```

---

## 📊 Useful Neon CLI Commands

```bash
# List all branches
neon branches list

# Create branch
neon branches create --name staging --parent main

# Delete branch
neon branches delete staging

# Get branch details
neon branches get dev

# Connection string shortcuts
neon cs dev --pooled              # Pooled
neon cs dev                       # Direct
neon cs dev --database postgres   # Different database

# Database operations
neon sql dev "SELECT version();"
neon sql dev --file schema.sql

# Project management
neon projects list
neon projects get
neon set-context --project-id abc123
```

---

## 🎯 Complete Workflow

```bash
# 1. Install CLI
curl -fsSL https://neon.tech/install.sh | bash

# 2. Authenticate
neon auth

# 3. Create dev branch
neon branches create --name dev --parent main

# 4. Run setup script
./setup-env-with-neon-cli.sh

# 5. Install dependencies
pnpm install

# 6. Setup Prisma
pnpm prisma db pull --url="$(neon cs dev --pooled --output json | jq -r '.connection_string')"
pnpm prisma generate

# 7. Start dev server
pnpm dev --port 3001

# 8. Test
open http://localhost:3001/login
```

---

## 🆘 Troubleshooting

### "neon: command not found"
```bash
# Check installation
which neon

# Re-add to PATH
echo 'export PATH="$HOME/.neon/bin:$PATH"' >> ~/.zshrc
source ~/.zshrc
```

### "Not authenticated"
```bash
neon auth
# Follow browser prompts
```

### "Branch not found"
```bash
# List branches
neon branches list

# Use correct branch name
neon cs main --pooled  # Instead of "dev"
```

### "Connection string is null"
```bash
# Check project access
neon projects list

# Set default project
neon set-context --project-id your-project-id

# Try again
neon cs dev --pooled
```

---

## 📚 Related Documentation

- **ENV-TEMPLATE.md** - Manual .env.local setup
- **LOCAL-SETUP.md** - Complete local setup guide
- **OKTA-SETUP-GUIDE.md** - Okta configuration
- **DATABASE-SETUP.md** - Database schema

---

**Official Neon CLI Docs**: https://neon.tech/docs/reference/cli-reference
