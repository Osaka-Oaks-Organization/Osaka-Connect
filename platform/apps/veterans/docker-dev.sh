#!/usr/bin/env bash
# VeteransConnect — Docker Dev Helper
set -euo pipefail

CMD=${1:-help}

case "$CMD" in
  start-bg)
    echo "🚀 Starting veterans-dev in background..."
    docker compose -f docker-compose.dev.yml up -d --build
    echo "✅ Started — http://localhost:3003"
    echo "   Logs: ./docker-dev.sh logs"
    echo "   Live CI: pnpm ci:live"
    ;;
    
  stop)
    echo "🛑 Stopping veterans-dev..."
    docker compose -f docker-compose.dev.yml down
    ;;
    
  rebuild)
    echo "🔨 Rebuilding veterans-dev image..."
    docker compose -f docker-compose.dev.yml build --no-cache
    ;;
    
  logs)
    docker compose -f docker-compose.dev.yml logs -f
    ;;
    
  smoke)
    echo "💨 Running smoke test..."
    curl -sf http://localhost:3003/api/health && echo ""
    curl -sf http://localhost:3003/api/smoke || echo "❌ Smoke test failed (is Profile :8787 up?)"
    ;;
    
  prod)
    echo "🏭 Starting production container (detached)..."
    docker compose -f docker-compose.yml up --build -d --remove-orphans
    echo "⏳ Waiting for health..."
    for i in 1 2 3 4 5 6 7 8 9 10; do
      if curl -sf http://localhost:3003/api/health >/dev/null 2>&1; then
        echo "✅ Ready — http://localhost:3003"
        curl -s http://localhost:3003/api/health
        echo
        exit 0
      fi
      sleep 3
    done
    echo "⚠️ Container started but health not ready yet. Logs:"
    docker logs veterans-prod --tail 40
    ;;
    
  clean)
    echo "🧹 Cleaning containers and volumes..."
    docker compose -f docker-compose.dev.yml down -v
    docker compose -f docker-compose.yml down -v
    ;;
    
  start)
    echo "🚀 Starting veterans-dev with hot-reload..."
    docker compose -f docker-compose.dev.yml up --build
    ;;
    
  *)
    echo "Veterans Docker Dev Helper"
    echo ""
    echo "Usage: ./docker-dev.sh [command]"
    echo ""
    echo "Commands:"
    echo "  start       Start dev server (hot-reload)"
    echo "  start-bg    Start in background"
    echo "  stop        Stop dev server"
    echo "  rebuild     Rebuild image from scratch"
    echo "  logs        Show container logs"
    echo "  smoke       Test health endpoint"
    echo "  prod        Start production build"
    echo "  clean       Remove containers & volumes"
    ;;
esac
