#!/bin/bash
# Simple script to remove private key from git history

set -euo pipefail

echo "🔍 Checking for git-filter-repo..."
if ! command -v git-filter-repo &> /dev/null; then
    echo "❌ git-filter-repo not found"
    echo ""
    echo "Install it:"
    echo "  brew install git-filter-repo"
    echo "OR"
    echo "  pip3 install git-filter-repo"
    exit 1
fi

echo "📋 Files currently tracked in git:"
git ls-files | grep -E "(\.pem|\.key|key-backup)" || echo "  (none found)"

echo ""
echo "⚠️  This will remove .key-backup/ from ALL git history"
echo "    Make sure you have:"
echo "    1. Rotated the Okta/Login.gov keypair"
echo "    2. Uploaded new public cert to Login.gov and Okta"
echo ""
read -p "Continue? (y/N) " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo "Aborted"
    exit 1
fi

echo "🗑️  Removing .key-backup/ from git history..."
git filter-repo --invert-paths --path-glob '.key-backup/*' --force

echo "✅ Done!"
echo ""
echo "Next steps:"
echo "  1. git remote add origin git@gitlab.com:osaka-oaks-team/osaka-oaks-platform.git"
echo "  2. git push origin --force --all"
echo "  3. Update .gitignore to prevent re-adding"
