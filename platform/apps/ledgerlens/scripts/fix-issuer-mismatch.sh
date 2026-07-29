#!/bin/bash

# Fix OKTA_ISSUER mismatch
# Use native domain for issuer (required for token validation)
# Custom domain still used for login UI

set -e

echo "🔧 Fixing OKTA_ISSUER mismatch..."
echo ""

# Backup
cp .env.local .env.local.backup-$(date +%Y%m%d-%H%M%S)
echo "✅ Backed up .env.local"

# Revert OKTA_ISSUER to native domain
sed -i.tmp "s|OKTA_ISSUER=https://login.osakaoaks.org/oauth2/default|OKTA_ISSUER=https://integrator-6797994.okta.com/oauth2/default|" .env.local

# Clean up
rm -f .env.local.tmp

echo "✅ Updated OKTA_ISSUER to native domain"
echo ""

# Show config
echo "📄 Fixed Configuration:"
echo "─────────────────────────────────────────────"
cat .env.local | sed 's/\(NEXTAUTH_SECRET=\).*/\1[HIDDEN]/' | sed 's/\(OKTA_CLIENT_SECRET=\).*/\1[HIDDEN]/' | sed 's/\(DATABASE_URL=.*:\)\(.*\)\(@.*\)/\1[HIDDEN]\3/'
echo "─────────────────────────────────────────────"
echo ""

echo "ℹ️  Why this is correct:"
echo "   - OKTA_ISSUER must match the token issuer (native domain)"
echo "   - Users still see login.osakaoaks.org for login UI"
echo "   - Okta automatically uses custom domain for branding"
echo "   - This is the standard Okta configuration"
echo ""
echo "🚀 Next: Restart server and test login"
