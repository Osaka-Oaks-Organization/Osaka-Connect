#!/bin/bash
#
# List Firebase projects, active project, and hosting targets.
# Companion to docs/runbooks/FIREBASE_CLI_—_ADMIN_&_OWNER_RUNBOOK.md
#

set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PLATFORM="${ROOT}/platform"
LEDGER="${PLATFORM}/apps/ledgerlens"

echo "🔥 Firebase Projects & Targets"
echo "================================================================================"
echo ""

if ! command -v firebase &> /dev/null; then
    echo "❌ Firebase CLI not found"
    echo "💡 Install: npm install -g firebase-tools"
    exit 1
fi

echo "CLI version: $(firebase --version 2>/dev/null || echo unknown)"
echo ""

echo "Checking authentication..."
if ! firebase login:list &> /dev/null; then
    echo "❌ Not logged in to Firebase (or login:list failed)"
    echo "💡 Run: just firebase-reauth"
    exit 1
fi

echo "✓ Accounts:"
firebase login:list 2>/dev/null || true
echo ""

echo "================================================================================"
echo "📦 Firebase Projects"
echo "================================================================================"
echo ""
firebase projects:list 2>/dev/null || {
    echo "❌ Failed to list projects"
    echo "💡 Try: just firebase-reauth"
    exit 1
}

echo ""
echo "================================================================================"
echo "🎯 platform/ (Nihongo targets — project must be nihongo-quest-40b71)"
echo "================================================================================"
echo ""
(
  cd "${PLATFORM}"
  firebase use 2>/dev/null || true
  firebase target --project nihongo-quest-40b71 2>/dev/null || true
)

echo ""
echo "================================================================================"
echo "🎯 apps/ledgerlens/ (project osaka-oaks-ledgerlens)"
echo "================================================================================"
echo ""
(
  cd "${LEDGER}"
  firebase use 2>/dev/null || true
)

echo ""
echo "💡 LedgerLens only:"
echo "  just firebase-deploy-ledgerlens"
echo "💡 Nihongo only:"
echo "  just firebase-deploy-nihongo"
echo ""
echo "📖 docs/FIREBASE_QUICK_REFERENCE.md"
echo ""
