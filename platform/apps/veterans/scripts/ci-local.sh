#!/usr/bin/env bash
# Mirror GitLab CI jobs locally. Same gates as .gitlab-ci.yml.
set -euo pipefail
cd "$(dirname "$0")/.."

echo "==> VeteransConnect local CI (matches GitLab)"
echo "    branch: $(git rev-parse --abbrev-ref HEAD 2>/dev/null || echo unknown)"
echo "    tip:    $(git rev-parse --short HEAD 2>/dev/null || echo unknown)"

if [[ "${1:-}" == "quick" ]]; then
  make ci-quick
  exit 0
fi

if [[ "${1:-}" == "docker" ]]; then
  make ci-docker
  exit 0
fi

if [[ "${1:-}" == "live" ]]; then
  make ci-live
  exit 0
fi

make ci
