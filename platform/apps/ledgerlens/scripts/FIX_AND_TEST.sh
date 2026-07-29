#!/bin/bash

# Quick Fix & Test Script for LedgerLens Okta Setup
# Fixes the misconfigured app and tests the setup

set -e

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${BLUE}╔════════════════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║   🔧 Fix & Test LedgerLens Okta Setup             ║${NC}"
echo -e "${BLUE}╚════════════════════════════════════════════════════╝${NC}"
echo ""

# Your app details
APP_ID="0oa14t502f2DZLSuu698"
CORRECT_REDIRECT="http://localhost:3001/api/auth/callback/okta"
CORRECT_LOGOUT="http://localhost:3001"

echo -e "${YELLOW}📝 Step 1: Fix Redirect URIs${NC}"
echo -e "   Updating app ${APP_ID}..."
echo ""

# Update redirect URIs
okta apps update $APP_ID \
  --redirect-uri "$CORRECT_REDIRECT" \
  --post-logout-redirect-uri "$CORRECT_LOGOUT"

if [ $? -eq 0 ]; then
    echo -e "${GREEN}✅ Redirect URIs updated successfully!${NC}"
else
    echo -e "${RED}❌ Failed to update URIs. Try manually via web console.${NC}"
    echo -e "${BLUE}   https://integrator-6797994-admin.okta.com/admin/apps/active${NC}"
    exit 1
fi

echo ""
echo -e "${YELLOW}📋 Step 2: Get App Details${NC}"
echo ""

# Get app details
APP_DETAILS=$(okta apps get $APP_ID)

# Extract client secret
CLIENT_SECRET=$(echo "$APP_DETAILS" | grep -i "client.*secret" | head -1 | sed 's/.*: //' | tr -d ' ')

if [ -z "$CLIENT_SECRET" ]; then
    echo -e "${YELLOW}⚠️  Could not extract client secret from CLI output${NC}"
    echo -e "${YELLOW}   View app details manually:${NC}"
    echo -e "${BLUE}   okta apps get $APP_ID${NC}"
    echo ""
    read -p "Enter your Client Secret manually: " CLIENT_SECRET
fi

echo -e "${GREEN}✅ Got client credentials${NC}"
echo ""

echo -e "${YELLOW}🔑 Step 3: Create .env.local${NC}"
echo ""

# Generate NextAuth secret
NEXTAUTH_SECRET=$(openssl rand -base64 32)

# Create .env.local
cat > .env.local << EOF
# NextAuth Configuration
NEXTAUTH_URL=http://localhost:3001
NEXTAUTH_SECRET=${NEXTAUTH_SECRET}

# Okta Configuration (Osaka Oaks)
OKTA_ORG_URL=https://integrator-6797994.okta.com
OKTA_CLIENT_ID=${APP_ID}
OKTA_CLIENT_SECRET=${CLIENT_SECRET}
OKTA_ISSUER=https://integrator-6797994.okta.com/oauth2/default

# Database (Update with your connection string)
DATABASE_URL=postgresql://user:password@localhost:5432/ledgerlens
EOF

echo -e "${GREEN}✅ .env.local created${NC}"
echo ""

echo -e "${YELLOW}📄 Step 4: Verify Configuration${NC}"
echo ""
cat .env.local
echo ""

echo -e "${BLUE}╔════════════════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║   ✅ Setup Complete!                               ║${NC}"
echo -e "${BLUE}╚════════════════════════════════════════════════════╝${NC}"
echo ""

echo -e "${GREEN}🎉 Your Okta app is now correctly configured!${NC}"
echo ""
echo -e "${YELLOW}Next Steps:${NC}"
echo -e "  1. Review .env.local above"
echo -e "  2. Update DATABASE_URL if needed"
echo -e "  3. Start dev server: ${BLUE}pnpm dev${NC}"
echo -e "  4. Test login: ${BLUE}open http://localhost:3001/login${NC}"
echo ""
echo -e "${YELLOW}📋 App Details:${NC}"
echo -e "  Client ID: ${BLUE}${APP_ID}${NC}"
echo -e "  Redirect URI: ${BLUE}${CORRECT_REDIRECT}${NC}"
echo -e "  Org URL: ${BLUE}https://integrator-6797994.okta.com${NC}"
echo ""
echo -e "${YELLOW}🔗 Admin Console:${NC}"
echo -e "  ${BLUE}https://integrator-6797994-admin.okta.com/admin${NC}"
echo ""
echo -e "${GREEN}Ready to test!${NC}"
