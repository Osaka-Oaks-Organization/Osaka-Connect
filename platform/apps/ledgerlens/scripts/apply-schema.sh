#!/usr/bin/env bash
# Apply LedgerLens SQL files with psql using .env.local.
# Usage:
#   ./scripts/apply-schema.sh                              # schema/005_layer0.sql (subscriptions)
#   ./scripts/apply-schema.sh schema/005_books.sql          # journal + quota on this DB
#   ./scripts/apply-schema.sh schema/004_insights_goals.sql
# Company books in the statement engine: cd engine && alembic upgrade head
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

if [ ! -f .env.local ]; then
  echo "Missing .env.local. Copy .env.example and set DATABASE_URL."
  echo "Or sign in with Neon: neon auth && neon connection-string"
  exit 1
fi

set -a
# shellcheck disable=SC1091
source .env.local
set +a

URL="${DATABASE_URL_UNPOOLED:-${DATABASE_URL:-}}"
URL="${URL%\"}"
URL="${URL#\"}"
if [ -z "$URL" ]; then
  echo "DATABASE_URL is empty in .env.local"
  exit 1
fi

# Homebrew / Postgres.app on localhost usually has no SSL. Neon requires it.
if [[ "$URL" == *"localhost"* || "$URL" == *"127.0.0.1"* ]]; then
  if [[ "$URL" != *"sslmode="* ]]; then
    if [[ "$URL" == *"?"* ]]; then
      URL="${URL}&sslmode=disable"
    else
      URL="${URL}?sslmode=disable"
    fi
  fi
fi

FILE="${1:-schema/005_layer0.sql}"
if [ ! -f "$FILE" ]; then
  echo "Schema file not found: $FILE"
  exit 1
fi

echo "Applying $FILE …"
PGCONNECT_TIMEOUT=10 psql "$URL" -v ON_ERROR_STOP=1 -f "$FILE"
echo "Done."
