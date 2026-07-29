#!/usr/bin/env bash
# Build LedgerLens for Firebase Hosting (static export).
# Route handlers are incompatible with `output: 'export'`, so the API
# tree is parked outside src/app for the duration of the build, then restored.
set -euo pipefail

PLATFORM="$(cd "$(dirname "$0")/.." && pwd)"
APP="${PLATFORM}/apps/ledgerlens"
API_DIR="${APP}/src/app/api"
# Must NOT live under src/app — Next still treats dotted folders there as routes.
PARKED="${APP}/.firebase-parked-api"

cleanup() {
  if [[ -d "${PARKED}" ]]; then
    rm -rf "${API_DIR}"
    mv "${PARKED}" "${API_DIR}"
  fi
}
trap cleanup EXIT

# Clean any prior failed park under src/app
if [[ -d "${APP}/src/app/.api-firebase-parked" ]]; then
  rm -rf "${API_DIR}"
  mv "${APP}/src/app/.api-firebase-parked" "${API_DIR}"
fi

if [[ -d "${API_DIR}" ]]; then
  rm -rf "${PARKED}"
  mv "${API_DIR}" "${PARKED}"
fi

cd "${PLATFORM}"
rm -rf "${APP}/out" "${APP}/.next"

pnpm --filter @platform/va-api build

DEPLOY_TARGET=firebase pnpm --filter @platform/ledgerlens exec next build

if [[ ! -d "${APP}/out" ]]; then
  echo "❌ Expected static export at apps/ledgerlens/out"
  exit 1
fi

echo "✓ Firebase static build ready: ${APP}/out"
