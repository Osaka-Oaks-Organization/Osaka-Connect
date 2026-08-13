#!/usr/bin/env bash
# Live Docker smoke — assumes stack or veterans-dev is up on :3003
set -euo pipefail

APP_URL="${APP_URL:-http://localhost:3003}"
PROFILE_URL="${PROFILE_SERVICE_URL:-http://localhost:8787}"

echo "==> Live verify ${APP_URL}"

fail=0

check() {
  local name="$1" url="$2"
  if curl -sf --max-time 10 "$url" >/tmp/vc-ci-live.json 2>/dev/null; then
    echo "  ✓ ${name}"
  else
    echo "  ✗ ${name}  (${url})"
    fail=1
  fi
}

check "app /api/health" "${APP_URL}/api/health"
# smoke needs Profile Service
if curl -sf --max-time 5 "${PROFILE_URL}/health" >/dev/null 2>&1; then
  check "profile /health" "${PROFILE_URL}/health"
  check "app /api/smoke" "${APP_URL}/api/smoke"
else
  echo "  ⚠ Profile :8787 not up — skip /api/smoke (start: pnpm docker:stack or profile service)"
fi

if [[ "$fail" -ne 0 ]]; then
  echo ""
  echo "Start live stack first:"
  echo "  ./docker-dev.sh start-bg"
  echo "  # or: pnpm docker:stack"
  exit 1
fi

echo "✅ ci-live passed"
