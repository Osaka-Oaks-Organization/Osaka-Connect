#!/usr/bin/env bash
# Production Docker helper for nihongo — always runs from this app folder.
set -euo pipefail

cd "$(dirname "$0")"

CMD="${1:-up}"
shift || true

case "$CMD" in
  up|start)
    docker compose up -d --build "$@"
    echo "Live at http://localhost:3000"
    ;;
  down|stop)
    docker compose down "$@"
    ;;
  logs)
    docker compose logs -f "$@"
    ;;
  rebuild)
    docker compose up -d --build --force-recreate "$@"
    echo "Live at http://localhost:3000"
    ;;
  *)
    echo "Usage: ./docker.sh [up|down|logs|rebuild]"
    echo "  Runs from: $(pwd)"
    exit 1
    ;;
esac
