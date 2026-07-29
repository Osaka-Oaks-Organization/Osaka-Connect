#!/bin/bash

# Fix .env.local - Add missing OKTA_REDIRECT_URI
# This script will add the missing environment variable to your .env.local file

set -e

ENV_FILE=".env.local"

echo "🔧 Fixing .env.local..."
echo ""

# Check if .env.local exists
if [ ! -f "$ENV_FILE" ]; then
    echo "❌ Error: .env.local not found!"
    exit 1
fi

# Check if OKTA_REDIRECT_URI already exists
if grep -q "OKTA_REDIRECT_URI" "$ENV_FILE"; then
    echo "✅ OKTA_REDIRECT_URI already exists in .env.local"
else
    echo "➕ Adding OKTA_REDIRECT_URI to .env.local..."
    # Add after OKTA_ISSUER line
    if grep -q "OKTA_ISSUER" "$ENV_FILE"; then
        # Insert after OKTA_ISSUER
        sed -i.bak '/OKTA_ISSUER=/a\
OKTA_REDIRECT_URI=http://localhost:3001/api/auth/callback/okta
' "$ENV_FILE"
        echo "✅ Added OKTA_REDIRECT_URI"
    else
        # Just append at the end
        echo "OKTA_REDIRECT_URI=http://localhost:3001/api/auth/callback/okta" >> "$ENV_FILE"
        echo "✅ Added OKTA_REDIRECT_URI"
    fi
fi

echo ""
echo "📄 Current .env.local:"
echo "─────────────────────────────────────────────"
cat "$ENV_FILE"
echo "─────────────────────────────────────────────"
echo ""

# Check for placeholder client secret
if grep -q "PASTE_YOUR_CLIENT_SECRET_HERE" "$ENV_FILE"; then
    echo "⚠️  WARNING: You still have a placeholder client secret!"
    echo ""
    echo "🔑 To get your real client secret:"
    echo "   1. Open: https://integrator-6797994-admin.okta.com/admin/apps/active"
    echo "   2. Find app with Client ID: 0oa14t502f2DZLSuu698"
    echo "   3. Change app type to 'Web Application' if it's SPA"
    echo "   4. Go to 'Client Credentials' tab"
    echo "   5. Copy the Client Secret"
    echo "   6. Edit .env.local and replace PASTE_YOUR_CLIENT_SECRET_HERE"
    echo ""
fi

echo "✅ .env.local has been updated!"
echo ""
echo "🚀 Next steps:"
echo "   1. If you see the warning above, get real client secret from Okta"
echo "   2. Restart your dev server: pnpm dev"
echo "   3. Test: open http://localhost:3001/login"
