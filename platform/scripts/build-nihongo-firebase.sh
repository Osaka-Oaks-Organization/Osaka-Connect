#!/usr/bin/env bash
# Build Nihongo for Firebase Hosting (static export → apps/nihongo/out).
# API route handlers are parked outside app/ for the build, then restored.
set -euo pipefail

PLATFORM="$(cd "$(dirname "$0")/.." && pwd)"
APP="${PLATFORM}/apps/nihongo"
API_DIR="${APP}/app/api"
# Must NOT live under app/ — Next still treats folders there as routes.
PARKED="${APP}/.firebase-parked-api"

cleanup() {
  if [[ -d "${PARKED}" ]]; then
    rm -rf "${API_DIR}"
    mv "${PARKED}" "${API_DIR}"
  fi
}
trap cleanup EXIT

if [[ -d "${API_DIR}" ]]; then
  rm -rf "${PARKED}"
  mv "${API_DIR}" "${PARKED}"
fi

cd "${PLATFORM}"
rm -rf "${APP}/out" "${APP}/.next"

pnpm --filter @platform/va-api build 2>/dev/null || true

DEPLOY_TARGET=firebase pnpm --filter @platform/nihongo exec next build

if [[ ! -d "${APP}/out" ]]; then
  echo "❌ Expected static export at apps/nihongo/out"
  exit 1
fi

echo "✓ Firebase static build ready: ${APP}/out"
