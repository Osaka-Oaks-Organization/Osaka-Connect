#!/bin/bash

# Fix invalid_scope error by removing 'groups' scope
# The 'groups' scope is not enabled in the authorization server

set -e

echo "🔧 Fixing OAuth scopes..."
echo ""

# Backup
cp .env.local .env.local.backup-$(date +%Y%m%d-%H%M%S)
echo "✅ Backed up .env.local"

# Add OKTA_SCOPES without 'groups'
if grep -q "OKTA_SCOPES=" .env.local; then
    # Update existing
    sed -i.tmp "s|OKTA_SCOPES=.*|OKTA_SCOPES=openid profile email|" .env.local
else
    # Add after OKTA_ISSUER
    sed -i.tmp '/OKTA_ISSUER=/a\
OKTA_SCOPES=openid profile email
' .env.local
fi

# Clean up
rm -f .env.local.tmp

echo "✅ Updated OKTA_SCOPES (removed 'groups' scope)"
echo ""

# Show config
echo "📄 Updated Configuration:"
echo "─────────────────────────────────────────────"
cat .env.local | sed 's/\(NEXTAUTH_SECRET=\).*/\1[HIDDEN]/' | sed 's/\(OKTA_CLIENT_SECRET=\).*/\1[HIDDEN]/' | sed 's/\(DATABASE_URL=.*:\)\(.*\)\(@.*\)/\1[HIDDEN]\3/'
echo "─────────────────────────────────────────────"
echo ""

echo "ℹ️  What changed:"
echo "   Before: openid profile email groups (groups not enabled in Okta)"
echo "   After:  openid profile email (standard OIDC scopes) ✅"
echo ""
echo "📝 Note: If you need group information, you must:"
echo "   1. Go to Okta Admin Console"
echo "   2. Security → API → Authorization Servers → default"
echo "   3. Scopes tab → Add 'groups' scope"
echo "   4. Claims tab → Add 'groups' claim"
echo "   5. Then you can use 'groups' scope"
echo ""
echo "🚀 Next: Restart server and test login"
