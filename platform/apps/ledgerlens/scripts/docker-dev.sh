#!/bin/bash
# Docker development helper script for LedgerLens

set -e

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
BLUE='\033[0;34m'
NC='\033[0m'

print_success() { echo -e "${GREEN}✓ $1${NC}"; }
print_warning() { echo -e "${YELLOW}⚠ $1${NC}"; }
print_error() { echo -e "${RED}✗ $1${NC}"; }
print_info() { echo -e "${BLUE}ℹ $1${NC}"; }

case "${1:-help}" in
  start)
    print_info "Starting LedgerLens dev container..."
    echo ""
    
    # Check if .env.local exists
    if [ ! -f ".env.local" ]; then
      print_warning "No .env.local file found!"
      echo ""
      echo "Create one with required environment variables:"
      echo "  cp .env.example .env.local"
      echo "  # Then edit .env.local with your values"
      echo ""
      read -p "Continue anyway? (y/n) " -n 1 -r
      echo ""
      if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        exit 1
      fi
    fi
    
    docker-compose -f docker-compose.dev.yml up
    ;;
  
  start-bg|up)
    print_info "Starting LedgerLens dev container (background)..."
    docker-compose -f docker-compose.dev.yml up -d
    echo ""
    print_success "Container started!"
    echo ""
    print_info "View logs: ./docker-dev.sh logs"
    print_info "Open browser: http://localhost:3001"
    echo ""
    sleep 2
    docker-compose -f docker-compose.dev.yml logs -f
    ;;
  
  stop|down)
    print_info "Stopping LedgerLens dev container..."
    docker-compose -f docker-compose.dev.yml down
    print_success "Container stopped"
    ;;
  
  restart)
    print_info "Restarting LedgerLens dev container..."
    docker-compose -f docker-compose.dev.yml restart
    print_success "Container restarted"
    ;;
  
  rebuild)
    print_warning "Rebuilding LedgerLens dev container from scratch..."
    echo ""
    read -p "This will delete volumes and rebuild. Continue? (y/n) " -n 1 -r
    echo ""
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
      exit 0
    fi
    
    docker-compose -f docker-compose.dev.yml down -v
    docker-compose -f docker-compose.dev.yml build --no-cache
    docker-compose -f docker-compose.dev.yml up
    ;;
  
  logs)
    docker-compose -f docker-compose.dev.yml logs -f
    ;;
  
  shell|bash|sh)
    print_info "Opening shell in container..."
    docker-compose -f docker-compose.dev.yml exec ledgerlens-dev sh
    ;;
  
  exec)
    shift
    docker-compose -f docker-compose.dev.yml exec ledgerlens-dev "$@"
    ;;
  
  lint)
    print_info "Running ESLint..."
    docker-compose -f docker-compose.dev.yml exec ledgerlens-dev pnpm lint
    ;;
  
  test)
    print_info "Running tests..."
    docker-compose -f docker-compose.dev.yml exec ledgerlens-dev pnpm test
    ;;
  
  test:watch)
    print_info "Running tests in watch mode..."
    docker-compose -f docker-compose.dev.yml exec ledgerlens-dev pnpm test:watch
    ;;
  
  type-check)
    print_info "Running TypeScript type checking..."
    docker-compose -f docker-compose.dev.yml exec ledgerlens-dev pnpm type-check
    ;;
  
  verify)
    print_info "Running full verification (lint + types + tests)..."
    docker-compose -f docker-compose.dev.yml exec ledgerlens-dev pnpm verify:quick
    ;;
  
  clean)
    print_warning "Cleaning up containers and build caches..."
    echo ""
    read -p "This will stop containers and remove volumes. Continue? (y/n) " -n 1 -r
    echo ""
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
      exit 0
    fi
    
    docker-compose -f docker-compose.dev.yml down -v
    docker-compose -f docker-compose.dev.yml exec ledgerlens-dev rm -rf .next .turbo || true
    print_success "Cleanup complete"
    ;;
  
  status)
    print_info "Container status:"
    docker-compose -f docker-compose.dev.yml ps
    ;;
  
  open)
    print_info "Opening browser..."
    if command -v open &> /dev/null; then
      open http://localhost:3001
    elif command -v xdg-open &> /dev/null; then
      xdg-open http://localhost:3001
    else
      print_warning "Could not open browser automatically"
      print_info "Visit: http://localhost:3001"
    fi
    ;;
  
  *)
    echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
    echo "🐳 LedgerLens Docker Development Helper"
    echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
    echo ""
    echo "Usage: ./docker-dev.sh <command>"
    echo ""
    echo "Container Management:"
    echo "  start       - Start dev container (foreground with logs)"
    echo "  start-bg    - Start dev container (background)"
    echo "  stop        - Stop dev container"
    echo "  restart     - Restart dev container"
    echo "  rebuild     - Rebuild container from scratch"
    echo "  status      - Show container status"
    echo "  logs        - View container logs (follow)"
    echo "  clean       - Clean up containers and caches"
    echo ""
    echo "Development:"
    echo "  shell       - Open shell in container"
    echo "  exec <cmd>  - Execute command in container"
    echo "  lint        - Run ESLint"
    echo "  test        - Run tests"
    echo "  test:watch  - Run tests in watch mode"
    echo "  type-check  - Run TypeScript type checking"
    echo "  verify      - Run lint + type-check"
    echo "  open        - Open app in browser"
    echo ""
    echo "Examples:"
    echo "  ./docker-dev.sh start-bg    # Start in background"
    echo "  ./docker-dev.sh logs        # View logs"
    echo "  ./docker-dev.sh shell       # Open shell"
    echo "  ./docker-dev.sh exec pnpm add lodash  # Install package"
    echo ""
    echo "Quick Start:"
    echo "  1. Ensure .env.local exists"
    echo "  2. ./docker-dev.sh start-bg"
    echo "  3. ./docker-dev.sh open"
    echo "  4. Edit code - changes auto-reload!"
    echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
    ;;
esac
