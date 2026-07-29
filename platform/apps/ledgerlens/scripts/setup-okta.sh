#!/bin/bash

# LedgerLens Okta CLI Setup Script
# This script automates the Okta configuration for LedgerLens

set -e  # Exit on error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}╔════════════════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║   🔐 LedgerLens Okta CLI Setup                    ║${NC}"
echo -e "${BLUE}╚════════════════════════════════════════════════════╝${NC}"
echo ""

# Check if Okta CLI is installed
echo -e "${YELLOW}📦 Checking for Okta CLI...${NC}"
if ! command -v okta &> /dev/null; then
    echo -e "${RED}❌ Okta CLI not found.${NC}"
    echo -e "${YELLOW}Installing Okta CLI...${NC}"
    
    if [[ "$OSTYPE" == "darwin"* ]]; then
        # macOS
        brew install --cask oktadeveloper/tap/okta
    elif [[ "$OSTYPE" == "linux-gnu"* ]]; then
        # Linux
        curl https://raw.githubusercontent.com/okta/okta-cli/master/cli/src/main/scripts/install.sh | bash
    else
        echo -e "${RED}❌ Unsupported OS. Please install Okta CLI manually from https://cli.okta.com${NC}"
        exit 1
    fi
else
    echo -e "${GREEN}✅ Okta CLI found: $(okta --version)${NC}"
fi

echo ""

# Check if user is logged in
echo -e "${YELLOW}🔐 Checking Okta login status...${NC}"
if ! okta org get &> /dev/null; then
    echo -e "${YELLOW}⚠️  Not logged in to Okta.${NC}"
    echo -e "${BLUE}Please login to your Okta organization...${NC}"
    okta login
else
    echo -e "${GREEN}✅ Already logged in to Okta${NC}"
fi

echo ""

# Get current org info
echo -e "${BLUE}📋 Current Okta Organization${NC}"
CURRENT_ORG=$(okta org get 2>/dev/null | grep -o 'url: [^"]*' | cut -d' ' -f2 | sed 's|https://||' || echo "")
if [ -n "$CURRENT_ORG" ]; then
    echo -e "   ${GREEN}✓${NC} Logged into: ${BLUE}${CURRENT_ORG}${NC}"
    echo -e "   ${YELLOW}ℹ${NC}  Make sure this is your native *.okta.com domain (not a custom domain)"
else
    echo -e "   ${YELLOW}⚠${NC}  Could not detect org"
fi
echo ""

# Prompt for app details
echo -e "${BLUE}📝 Application Configuration${NC}"
echo ""
read -p "Application Name [LedgerLens]: " APP_NAME
APP_NAME=${APP_NAME:-LedgerLens}

read -p "Local Port [3001]: " LOCAL_PORT
LOCAL_PORT=${LOCAL_PORT:-3001}

LOCAL_URL="http://localhost:${LOCAL_PORT}"
REDIRECT_URI="${LOCAL_URL}/api/auth/callback/okta"
LOGOUT_URI="${LOCAL_URL}"

echo ""
echo -e "${YELLOW}📱 Creating OIDC Application...${NC}"
echo -e "   Name: ${APP_NAME}"
echo -e "   Redirect URI: ${REDIRECT_URI}"
echo -e "   Post-logout URI: ${LOGOUT_URI}"
echo ""
echo -e "${YELLOW}ℹ${NC}  Note: CLI may go interactive - if prompted:"
echo -e "   ${BLUE}Type of Application: 1${NC} (enter number 1, not 'Web')"
echo -e "   ${BLUE}Framework: 5${NC} (enter number 5 for 'Other')"
echo -e "   ${BLUE}Redirect URI: ${REDIRECT_URI}${NC}"
echo -e "   ${BLUE}Post Logout URI: ${LOGOUT_URI}${NC}"
echo -e "   ${BLUE}App name: ${APP_NAME}${NC}"
echo ""

# Create OIDC app (using correct flags: --app-name instead of --name)
# Note: CLI may still go interactive despite flags
APP_OUTPUT=$(okta apps create \
  --app-name "${APP_NAME}" \
  --redirect-uri "${REDIRECT_URI}" \
  --post-logout-redirect-uri "${LOGOUT_URI}" 2>&1 || true)

# Extract credentials from output
OKTA_CLIENT_ID=$(echo "$APP_OUTPUT" | grep -o 'Client ID: [^"]*' | cut -d' ' -f3)
OKTA_CLIENT_SECRET=$(echo "$APP_OUTPUT" | grep -o 'Client Secret: [^"]*' | cut -d' ' -f3)
OKTA_ISSUER=$(echo "$APP_OUTPUT" | grep -o 'Issuer: [^"]*' | cut -d' ' -f2)

# Get org URL (remove /oauth2/default from issuer)
OKTA_ORG_URL=$(echo "$OKTA_ISSUER" | sed 's|/oauth2/default||')

if [ -z "$OKTA_CLIENT_ID" ] || [ -z "$OKTA_CLIENT_SECRET" ]; then
    echo -e "${RED}❌ Failed to create application. Please check the output above.${NC}"
    exit 1
fi

echo -e "${GREEN}✅ Application created successfully!${NC}"
echo ""
echo -e "${BLUE}Client ID:${NC} ${OKTA_CLIENT_ID}"
echo -e "${BLUE}Client Secret:${NC} ${OKTA_CLIENT_SECRET:0:10}..."
echo -e "${BLUE}Issuer:${NC} ${OKTA_ISSUER}"
echo ""

# Generate NextAuth secret
echo -e "${YELLOW}🔑 Generating NextAuth secret...${NC}"
NEXTAUTH_SECRET=$(openssl rand -base64 32)
echo -e "${GREEN}✅ NextAuth secret generated${NC}"
echo ""

# Create .env.local file
echo -e "${YELLOW}📄 Creating .env.local file...${NC}"

cat > .env.local << EOF
# NextAuth Configuration
NEXTAUTH_URL=${LOCAL_URL}
NEXTAUTH_SECRET=${NEXTAUTH_SECRET}

# Okta Configuration
OKTA_ORG_URL=${OKTA_ORG_URL}
OKTA_CLIENT_ID=${OKTA_CLIENT_ID}
OKTA_CLIENT_SECRET=${OKTA_CLIENT_SECRET}
OKTA_ISSUER=${OKTA_ISSUER}

# Database (Update with your connection string)
DATABASE_URL=postgresql://user:password@localhost:5432/ledgerlens
EOF

echo -e "${GREEN}✅ .env.local created successfully!${NC}"
echo ""

# Create admin group
echo -e "${YELLOW}👥 Creating admin group...${NC}"
read -p "Create 'admins' group for admin users? (y/n) [y]: " CREATE_GROUP
CREATE_GROUP=${CREATE_GROUP:-y}

if [[ "$CREATE_GROUP" == "y" || "$CREATE_GROUP" == "Y" ]]; then
    GROUP_OUTPUT=$(okta groups create --name "admins" --description "LedgerLens Administrators" 2>&1 || true)
    
    if echo "$GROUP_OUTPUT" | grep -q "Group created"; then
        echo -e "${GREEN}✅ Admin group created${NC}"
        
        # Ask if user wants to add themselves to admin group
        echo ""
        read -p "Add yourself to the admins group? (y/n) [y]: " ADD_SELF
        ADD_SELF=${ADD_SELF:-y}
        
        if [[ "$ADD_SELF" == "y" || "$ADD_SELF" == "Y" ]]; then
            # Get user ID
            CURRENT_USER=$(okta users list --limit 1 | grep -o 'id: [^,]*' | head -1 | cut -d' ' -f2 || true)
            GROUP_ID=$(echo "$GROUP_OUTPUT" | grep -o 'id: [^,]*' | cut -d' ' -f2 || true)
            
            if [ -n "$CURRENT_USER" ] && [ -n "$GROUP_ID" ]; then
                okta groups add-user "$GROUP_ID" "$CURRENT_USER" 2>&1 || true
                echo -e "${GREEN}✅ Added to admin group${NC}"
            else
                echo -e "${YELLOW}⚠️  Could not add user automatically. Add via Admin Console.${NC}"
            fi
        fi
    else
        echo -e "${YELLOW}⚠️  Group may already exist or creation failed${NC}"
    fi
fi

echo ""
echo -e "${BLUE}╔════════════════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║   ✅ Setup Complete!                               ║${NC}"
echo -e "${BLUE}╚════════════════════════════════════════════════════╝${NC}"
echo ""
echo -e "${GREEN}📝 Configuration saved to .env.local${NC}"
echo ""
echo -e "${YELLOW}Next Steps:${NC}"
echo -e "  1. Review .env.local and update DATABASE_URL if needed"
echo -e "  2. Start development server:${NC}"
echo -e "     ${BLUE}pnpm dev${NC}"
echo -e "  3. Visit ${BLUE}${LOCAL_URL}${NC}"
echo -e "  4. Click login and authenticate with Okta"
echo ""
echo -e "${YELLOW}📚 Documentation:${NC}"
echo -e "  • OKTA_CLI_SETUP.md - Complete Okta CLI guide"
echo -e "  • AUTH_SYSTEM_GUIDE.md - Authentication system docs"
echo -e "  • AUTH_TESTING_CHECKLIST.md - Testing guide"
echo ""
echo -e "${YELLOW}🔧 Manage your application:${NC}"
echo -e "  • Okta Admin Console: ${BLUE}${OKTA_ORG_URL}/admin${NC}"
echo -e "  • List apps: ${BLUE}okta apps list${NC}"
echo -e "  • View app: ${BLUE}okta apps get <app-id>${NC}"
echo ""
echo -e "${GREEN}🎉 Happy coding!${NC}"
