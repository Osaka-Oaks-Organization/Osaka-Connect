#!/bin/bash
#
# Smoke-test a Firebase Hosting (or any HTTP) URL.
# Usage:
#   scripts/firebase-smoke.sh https://site.web.app/
#   scripts/firebase-smoke.sh --json https://host/api/smoke
#

set -euo pipefail

JSON=0
if [[ "${1:-}" == "--json" ]]; then
    JSON=1
    shift
fi

URL="${1:-}"
if [[ -z "${URL}" ]]; then
    echo "Usage: $0 [--json] <url>"
    exit 2
fi

if [[ "${URL}" == *"…"* ]] || [[ "${URL}" == *"<"* ]]; then
    echo "❌ Pass a real URL from the deploy output (not a placeholder)."
    exit 2
fi

if [[ "${JSON}" -eq 1 ]]; then
    echo "🔍 GET (json) ${URL}"
    BODY="$(curl -fsS "${URL}")"
    echo "${BODY}"
    if command -v jq &> /dev/null; then
        if echo "${BODY}" | jq -e 'type == "object" and has("ok")' >/dev/null 2>&1; then
            echo "${BODY}" | jq -e '.ok == true' >/dev/null
        fi
    fi
    echo "✓ JSON smoke OK"
    exit 0
fi

echo "🔍 GET ${URL}"
CODE="$(curl -fsS -o /dev/null -w "%{http_code}" "${URL}")"
echo "HTTP ${CODE}"
if [[ "${CODE}" =~ ^2 ]]; then
    echo "✓ Smoke OK"
    exit 0
fi
echo "❌ Smoke failed (expected 2xx)"
exit 1
