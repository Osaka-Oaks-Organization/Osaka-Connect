#!/bin/bash

# Update .env.local with new "LedgerLens Web" app credentials

set -e

echo "🔄 Updating to new 'LedgerLens Web' app credentials..."
echo ""

# Backup current .env.local
cp .env.local .env.local.backup-$(date +%Y%m%d-%H%M%S)
echo "✅ Backed up .env.local"

# New credentials from Okta
NEW_CLIENT_ID="0oa15rb9jcpU6cAux698"
NEW_CLIENT_SECRET="V_jF8CUAzIFuGpmwO5vCqIjlVteLoP7nkmLDqNL9wR7TtoxcJZiVlArytcgxstG8"

# Update client ID
sed -i.tmp "s|OKTA_CLIENT_ID=.*|OKTA_CLIENT_ID=$NEW_CLIENT_ID|" .env.local

# Update client secret
sed -i.tmp "s|OKTA_CLIENT_SECRET=.*|OKTA_CLIENT_SECRET=$NEW_CLIENT_SECRET|" .env.local

# Clean up temp files
rm -f .env.local.tmp

echo "✅ Updated OKTA_CLIENT_ID to: $NEW_CLIENT_ID"
echo "✅ Updated OKTA_CLIENT_SECRET"
echo ""

# Show current config (hide secrets)
echo "📄 Updated .env.local:"
echo "─────────────────────────────────────────────"
cat .env.local | sed 's/\(NEXTAUTH_SECRET=\).*/\1[HIDDEN]/' | sed 's/\(OKTA_CLIENT_SECRET=\).*/\1[HIDDEN]/' | sed 's/\(DATABASE_URL=.*:\)\(.*\)\(@.*\)/\1[HIDDEN]\3/'
echo "─────────────────────────────────────────────"
echo ""

# Verify all required variables
echo "✅ Configuration Summary:"
echo "   App Name:          LedgerLens Web (NEW)"
echo "   Client ID:         $NEW_CLIENT_ID"
echo "   Org URL:           https://integrator-6797994.okta.com"
echo "   Issuer:            https://integrator-6797994.okta.com/oauth2/default"
echo "   Redirect URI:      http://localhost:3001/api/auth/callback/okta"
echo "   App Type:          Web Application ✅"
echo "   Authentication:    Client Secret ✅"
echo "   Grant Types:       Authorization Code + Refresh Token ✅"
echo ""

# Check for placeholders
if grep -q "user:password" .env.local; then
    echo "⚠️  DATABASE_URL still has placeholder (user:password)"
    echo "   Update with your real Postgres credentials if needed"
    echo ""
fi

echo "🎯 Next Steps:"
echo "   1. Assign yourself to the app in Okta:"
echo "      https://integrator-6797994-admin.okta.com/admin/app/oidc_client/instance/0oa15rb9jcpU6cAux698#tab-assignments"
echo ""
echo "   2. Restart dev server:"
echo "      pnpm dev"
echo ""
echo "   3. Test login:"
echo "      open http://localhost:3001/login"
echo ""
echo "✅ Setup complete! Ready to test."
