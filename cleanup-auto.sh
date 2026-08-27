#!/bin/bash
#
# Automated cleanup (assumes prerequisites are met)
#
set -euo pipefail

cd /Users/m1876041/Documents/MYHOME/CODE

echo "🔐 Git History Cleanup - AUTOMATED"
echo "===================================="
echo ""

# Create backup branch
BACKUP_BRANCH="backup-before-cleanup-$(date +%Y%m%d-%H%M%S)"
echo "💾 Creating backup: $BACKUP_BRANCH"
git branch "$BACKUP_BRANCH"

# Show what will be removed
echo ""
echo "🔍 Files in history to remove:"
git log --all --oneline --name-only | grep -E "(\.key-backup|\.env\.local\.backup|\.history/|private\.pem)" | sort -u | head -20

echo ""
echo "🗑️  Removing secrets from ALL git history..."
sleep 2

# Run cleanup
git filter-repo \
  --invert-paths \
  --path .env.local.backup \
  --path-glob '.history/*' \
  --path-glob '.key-backup/*' \
  --force

echo ""
echo "✅ CLEANUP COMPLETE!"
echo ""

# Verify
echo "🔍 Verification (should be empty):"
git log --all --oneline --name-only | grep -E "(\.key-backup|\.env\.local\.backup|\.history/)" || echo "✅ All secrets removed!"

echo ""
echo "📤 Next Steps:"
echo ""
echo "1. Re-add remotes:"
echo "   git remote add veterans git@gitlab.com:osakaoaks/osaka-oaks-project.git"
echo "   git remote add github git@github-osaka-connect:Osaka-Oaks-Organization/Osaka-Connect.git"
echo ""
echo "2. Force push:"
echo "   git push veterans --force --all"
echo "   git push veterans --force --tags"
echo "   git push github --force --all"
echo "   git push github --force --tags"
echo ""
echo "Backup branch: $BACKUP_BRANCH (delete after confirming push)"
