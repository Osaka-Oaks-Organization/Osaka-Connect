#!/bin/bash
# Verify Production Build - Layer 2 of deployment strategy
# Pulls Vercel production config and builds with those exact settings

set -e

echo "🔍 Layer 2: Production Build Verification"
echo ""

# Step 1: Pull production environment variables
echo "📥 Pulling production configuration from Vercel..."
vercel pull --yes --environment=production

# Check if env file was created
if [ ! -f ".vercel/.env.production.local" ]; then
    echo "❌ Error: Failed to pull environment variables"
    exit 1
fi

echo "✓ Environment variables downloaded"
echo ""

# Step 2: Load environment variables
echo "🔧 Loading production environment variables..."
set -a  # Automatically export all variables
source .vercel/.env.production.local
set +a

echo "✓ Environment variables loaded:"
echo "  - OKTA_ORG_URL: ${OKTA_ORG_URL:0:30}..."
echo "  - DATABASE_URL: ${DATABASE_URL:0:30}..."
echo "  - NEXTAUTH_URL: ${NEXTAUTH_URL}"
echo ""

# Step 3: Build with Vercel configuration
echo "🏗️  Building with Vercel production configuration..."
echo ""
vercel build --prod

echo ""
echo "✅ Production build verification complete!"
echo ""
echo "Output: .vercel/output (ready for deployment)"
echo ""
echo "Next step:"
echo "  pnpm deploy:preview"
