#!/bin/bash

# Update OKTA_CLIENT_SECRET in .env.local
# Run this after getting the secret from Okta admin console

set -e

echo "🔑 Update Okta Client Secret"
echo ""

# Check if .env.local exists
if [ ! -f ".env.local" ]; then
    echo "❌ Error: .env.local not found!"
    exit 1
fi

echo "📋 Instructions:"
echo "   1. Open: https://integrator-6797994-admin.okta.com/admin/apps/active"
echo "   2. Click on 'LedgerLens' app"
echo "   3. Click 'General' tab"
echo "   4. Scroll to 'Client Credentials' section"
echo "   5. Click 'Show' or 'Reveal' to see the secret"
echo "   6. Copy the entire secret"
echo ""
echo "📝 Enter your Client Secret below:"
echo "   (Paste and press Enter)"
echo ""
read -p "OKTA_CLIENT_SECRET: " client_secret

# Check if input is not empty
if [ -z "$client_secret" ]; then
    echo "❌ Error: No secret provided!"
    exit 1
fi

# Check if it looks like a placeholder
if [[ "$client_secret" == *"PASTE"* ]] || [[ "$client_secret" == *"placeholder"* ]]; then
    echo "❌ Error: That looks like a placeholder, not a real secret!"
    exit 1
fi

# Backup current .env.local
cp .env.local .env.local.backup-$(date +%Y%m%d-%H%M%S)
echo "✅ Backed up .env.local"

# Update the client secret
sed -i.tmp "s|OKTA_CLIENT_SECRET=.*|OKTA_CLIENT_SECRET=$client_secret|" .env.local
rm -f .env.local.tmp

echo "✅ Updated OKTA_CLIENT_SECRET in .env.local"
echo ""

# Show current config (hide secret)
echo "📄 Current Okta Configuration:"
echo "─────────────────────────────────────────────"
grep "OKTA_" .env.local | sed 's/\(OKTA_CLIENT_SECRET=\).*/\1[HIDDEN]/'
echo "─────────────────────────────────────────────"
echo ""

# Verify all required vars are set
missing=()
if ! grep -q "OKTA_ORG_URL=https://" .env.local; then missing+=("OKTA_ORG_URL"); fi
if ! grep -q "OKTA_CLIENT_ID=0oa" .env.local; then missing+=("OKTA_CLIENT_ID"); fi
if ! grep -q "OKTA_ISSUER=https://" .env.local; then missing+=("OKTA_ISSUER"); fi
if ! grep -q "OKTA_REDIRECT_URI=http://" .env.local; then missing+=("OKTA_REDIRECT_URI"); fi

if [ ${#missing[@]} -gt 0 ]; then
    echo "⚠️  WARNING: Missing variables: ${missing[*]}"
    echo ""
else
    echo "✅ All required Okta variables are set!"
    echo ""
fi

echo "🚀 Next steps:"
echo "   1. Restart your dev server: pnpm dev"
echo "   2. Test login: open http://localhost:3001/login"
echo "   3. Click 'Sign in with Okta'"
echo "   4. Should redirect to login.osakaoaks.org"
echo "   5. After login, should redirect back to your app"
echo ""
echo "🐛 If login fails, check:"
echo "   - App type is 'Web Application' (not SPA)"
echo "   - Redirect URI in Okta: http://localhost:3001/api/auth/callback/okta"
echo "   - Client secret matches what's in Okta"
