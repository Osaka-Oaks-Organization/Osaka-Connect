#!/bin/bash
#
# Clean up exposed secrets from git history
# Safe execution with backups
#
set -euo pipefail

echo "🔐 Git History Cleanup"
echo "====================="
echo ""
echo "This will remove from ALL git history:"
echo "  • .env.local.backup"
echo "  • .history/ directory (VS Code snapshots)"
echo "  • .key-backup/ directory (exposed private keys)"
echo "  • Any *.pem, *.key files"
echo ""
echo "⚠️  WARNING: This rewrites git history!"
echo "   • All commit SHAs will change"
echo "   • Anyone with a clone must re-clone"
echo "   • Push requires --force"
echo ""

# Check prerequisites
echo "📋 Prerequisites:"
echo ""
read -p "✅ Have you rotated Okta/Login.gov keypairs? (y/N) " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo "❌ Please rotate keypairs first!"
    exit 1
fi

read -p "✅ Have you uploaded new public certs to Okta/Login.gov? (y/N) " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo "❌ Please upload new certificates first!"
    exit 1
fi

echo ""
echo "🔍 Current status:"
git log --all --oneline --name-only | grep -E "(\.key-backup|\.env\.local\.backup|\.history/)" | head -10 || echo "(none found)"

echo ""
read -p "Continue with cleanup? (y/N) " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo "Aborted."
    exit 0
fi

# Create backup branch
echo ""
echo "💾 Creating backup branch..."
BACKUP_BRANCH="backup-before-cleanup-$(date +%Y%m%d-%H%M%S)"
git branch "$BACKUP_BRANCH"
echo "✅ Created: $BACKUP_BRANCH"

# Run git-filter-repo
echo ""
echo "🗑️  Removing secrets from git history..."
echo "   This may take a few minutes..."

git filter-repo \
  --invert-paths \
  --path .env.local.backup \
  --path-glob '.history/*' \
  --path-glob '.key-backup/*' \
  --path-glob '*.pem' \
  --path-glob '*.key' \
  --path-glob '*.p12' \
  --path-glob '*.pfx' \
  --force

echo ""
echo "✅ Cleanup complete!"
echo ""
echo "🔍 Verify removal:"
git log --all --oneline --name-only | grep -E "(\.key-backup|\.env\.local\.backup|\.history/)" || echo "✅ All secrets removed!"

echo ""
echo "📤 Next steps:"
echo ""
echo "1. Re-add your remotes (git-filter-repo removes them):"
echo "   git remote add origin git@gitlab.com:osakaoaks/osaka-oaks-project.git"
echo "   git remote add github git@github-osaka-connect:Osaka-Oaks-Organization/Osaka-Connect.git"
echo ""
echo "2. Force push to ALL remotes:"
echo "   git push origin --force --all"
echo "   git push origin --force --tags"
echo "   git push github --force --all"
echo "   git push github --force --tags"
echo ""
echo "3. Notify team members to re-clone:"
echo "   rm -rf /path/to/local/repo"
echo "   git clone <repo-url>"
echo ""
echo "4. Delete backup branch (after verification):"
echo "   git branch -D $BACKUP_BRANCH"
echo ""
