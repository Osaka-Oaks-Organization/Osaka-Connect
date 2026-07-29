#!/bin/bash

# Update OKTA_ISSUER to use custom domain (login.osakaoaks.org)
# This makes users see the branded domain instead of integrator-6797994.okta.com

set -e

echo "🔧 Updating Okta configuration to use custom domain..."
echo ""

# Backup
cp .env.local .env.local.backup-$(date +%Y%m%d-%H%M%S)
echo "✅ Backed up .env.local"

# Update OKTA_ISSUER to use custom domain
sed -i.tmp "s|OKTA_ISSUER=https://integrator-6797994.okta.com/oauth2/default|OKTA_ISSUER=https://login.osakaoaks.org/oauth2/default|" .env.local

# Clean up temp file
rm -f .env.local.tmp

echo "✅ Updated OKTA_ISSUER to use custom domain"
echo ""

# Show current config
echo "📄 Updated Configuration:"
echo "─────────────────────────────────────────────"
cat .env.local | sed 's/\(NEXTAUTH_SECRET=\).*/\1[HIDDEN]/' | sed 's/\(OKTA_CLIENT_SECRET=\).*/\1[HIDDEN]/' | sed 's/\(DATABASE_URL=.*:\)\(.*\)\(@.*\)/\1[HIDDEN]\3/'
echo "─────────────────────────────────────────────"
echo ""

echo "✅ Configuration updated!"
echo ""
echo "📊 Domain usage:"
echo "   Login redirects to:  https://login.osakaoaks.org ✅ (Custom branded domain)"
echo "   Token issuer:        https://login.osakaoaks.org/oauth2/default ✅"
echo "   Org URL (internal):  https://integrator-6797994.okta.com (kept for API)"
echo ""
echo "🚀 Next steps:"
echo "   1. Restart server: Press Ctrl+C in terminal, then 'pnpm dev'"
echo "   2. Test login: open http://localhost:3001/login"
echo "   3. Should redirect to login.osakaoaks.org (branded domain)"
