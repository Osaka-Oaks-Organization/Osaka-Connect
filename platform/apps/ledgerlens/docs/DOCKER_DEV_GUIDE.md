# 🐳 Docker Development Setup - Live Reload

Complete guide to running LedgerLens in Docker with hot module replacement (HMR) and live reload.

---

## Quick Start

### 1. Create Environment File

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/osaka-oaks-project/platform/apps/ledgerlens

# Copy example env or create new one
cp .env.example .env.local

# Or create manually with your actual values:
cat > .env.local << 'EOF'
# Database
DATABASE_URL=postgresql://user:password@host:5432/ledgerlens

# NextAuth
NEXTAUTH_URL=http://localhost:3001
NEXTAUTH_SECRET=your-secret-min-32-characters-long

# Okta
OKTA_ORG_URL=https://your-org.okta.com
OKTA_CLIENT_ID=your_client_id
OKTA_CLIENT_SECRET=your_client_secret
OKTA_REDIRECT_URI=http://localhost:3001/api/auth/callback/okta
OKTA_SCOPES=openid profile email groups

# Profile Service
PROFILE_SERVICE_URL=http://localhost:8787
PROFILE_SERVICE_TOKEN=your_token
EOF
```

### 2. Start Docker Dev Container

```bash
# From the ledgerlens directory
docker-compose -f docker-compose.dev.yml up

# Or with rebuild (if you changed dependencies):
docker-compose -f docker-compose.dev.yml up --build

# Run in background:
docker-compose -f docker-compose.dev.yml up -d
```

### 3. Access the Application

**Open in browser:** http://localhost:3001

The app will automatically reload when you make changes to:
- `.ts` / `.tsx` files
- `.css` files
- Components
- Pages
- API routes

---

## How It Works

### Volume Mounts (Live Reload)

The `docker-compose.dev.yml` mounts your local code into the container:

```yaml
volumes:
  - ../../..:/workspace:cached          # Mount entire monorepo
  - /workspace/platform/node_modules    # Exclude node_modules (use container's)
  - /workspace/platform/apps/ledgerlens/node_modules
  - /workspace/platform/apps/ledgerlens/.next  # Exclude .next (build cache)
```

**This means:**
- ✅ Edit files locally (VS Code, etc.)
- ✅ Changes appear instantly in container
- ✅ Next.js dev server detects changes
- ✅ Browser auto-refreshes (HMR)

### Dev Server

The container runs:
```bash
pnpm dev  # next dev -p 3001
```

This starts Next.js in development mode with:
- Fast Refresh (HMR)
- Source maps
- Detailed error messages
- TypeScript checking

---

## Common Commands

### Start/Stop

```bash
# Start containers
docker-compose -f docker-compose.dev.yml up

# Start in background
docker-compose -f docker-compose.dev.yml up -d

# Stop containers
docker-compose -f docker-compose.dev.yml down

# Stop and remove volumes
docker-compose -f docker-compose.dev.yml down -v
```

### View Logs

```bash
# Follow logs
docker-compose -f docker-compose.dev.yml logs -f

# View specific service logs
docker-compose -f docker-compose.dev.yml logs -f ledgerlens-dev
```

### Rebuild Container

```bash
# After changing package.json or dependencies
docker-compose -f docker-compose.dev.yml build --no-cache
docker-compose -f docker-compose.dev.yml up
```

### Execute Commands in Container

```bash
# Open shell in running container
docker-compose -f docker-compose.dev.yml exec ledgerlens-dev sh

# Run pnpm commands
docker-compose -f docker-compose.dev.yml exec ledgerlens-dev pnpm add <package>
docker-compose -f docker-compose.dev.yml exec ledgerlens-dev pnpm lint
docker-compose -f docker-compose.dev.yml exec ledgerlens-dev pnpm type-check
```

---

## Development Workflow

### 1. Start Container

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/osaka-oaks-project/platform/apps/ledgerlens
docker-compose -f docker-compose.dev.yml up
```

Wait for:
```
ledgerlens-dev  | ▲ Next.js 14.2.35
ledgerlens-dev  | - Local:        http://localhost:3001
ledgerlens-dev  | - Network:      http://0.0.0.0:3001
ledgerlens-dev  | 
ledgerlens-dev  | ✓ Ready in 2.5s
```

### 2. Edit Code Locally

Open your IDE and edit files:
```bash
# Edit any file in the monorepo
code src/app/page.tsx
```

### 3. See Changes Instantly

- Browser automatically reloads
- TypeScript errors show in terminal
- Console logs appear in docker logs

### 4. Debug

**Browser DevTools:**
- Open Chrome/Firefox DevTools
- Source maps work (see original TypeScript)
- Set breakpoints

**Server-side logs:**
```bash
docker-compose -f docker-compose.dev.yml logs -f
```

---

## Environment Variables

### Loading Order

1. `.env.local` (loaded by docker-compose)
2. `.env` (fallback)
3. `environment:` section in docker-compose.dev.yml

### Required Variables

**Database:**
```bash
DATABASE_URL=postgresql://user:pass@host:5432/dbname
```

**Authentication:**
```bash
NEXTAUTH_URL=http://localhost:3001
NEXTAUTH_SECRET=min-32-chars-long-secret
OKTA_ORG_URL=https://your-org.okta.com
OKTA_CLIENT_ID=your_client_id
OKTA_CLIENT_SECRET=your_client_secret
OKTA_REDIRECT_URI=http://localhost:3001/api/auth/callback/okta
```

**Services:**
```bash
PROFILE_SERVICE_URL=http://localhost:8787
PROFILE_SERVICE_TOKEN=your_token
```

### Update Environment Variables

```bash
# 1. Edit .env.local
nano .env.local

# 2. Restart container
docker-compose -f docker-compose.dev.yml restart
```

---

## Troubleshooting

### Port Already in Use

**Error:** `Bind for 0.0.0.0:3001 failed: port is already allocated`

**Fix:**
```bash
# Find what's using port 3001
lsof -ti:3001 | xargs kill

# Or change port in docker-compose.dev.yml
ports:
  - "3002:3001"  # Map host 3002 to container 3001
```

### Changes Not Reflecting

**Issue:** Edit files but browser doesn't update

**Fixes:**

1. **Check file watcher limits (Linux):**
```bash
# Increase max watchers
echo fs.inotify.max_user_watches=524288 | sudo tee -a /etc/sysctl.conf
sudo sysctl -p
```

2. **Restart container:**
```bash
docker-compose -f docker-compose.dev.yml restart
```

3. **Clear Next.js cache:**
```bash
docker-compose -f docker-compose.dev.yml exec ledgerlens-dev rm -rf .next
docker-compose -f docker-compose.dev.yml restart
```

### Module Not Found

**Error:** `Module not found: Can't resolve '@platform/...`'

**Fix:**
```bash
# Rebuild with fresh node_modules
docker-compose -f docker-compose.dev.yml down -v
docker-compose -f docker-compose.dev.yml build --no-cache
docker-compose -f docker-compose.dev.yml up
```

### Container Exits Immediately

**Check logs:**
```bash
docker-compose -f docker-compose.dev.yml logs ledgerlens-dev
```

**Common causes:**
- Missing environment variables
- Syntax errors in code
- Port conflict

**Fix:**
```bash
# Validate .env.local exists
ls -la .env.local

# Check for syntax errors
docker-compose -f docker-compose.dev.yml exec ledgerlens-dev pnpm lint
```

---

## Performance Optimization

### For Mac/Windows (Improve File Sync Speed)

The `:cached` flag is already set for volumes:
```yaml
- ../../..:/workspace:cached
```

**Additional tips:**

1. **Use Docker Desktop performance settings:**
   - Docker Desktop → Preferences → Resources
   - Increase CPUs (4+) and Memory (8GB+)

2. **Exclude directories:**
```yaml
volumes:
  - ../../..:/workspace:cached
  - /workspace/platform/node_modules  # Don't sync
  - /workspace/platform/apps/ledgerlens/.next  # Don't sync
  - /workspace/platform/apps/ledgerlens/.turbo  # Don't sync
```

3. **Use local node_modules (alternative approach):**
```bash
# Install dependencies locally (not in container)
pnpm install

# Remove node_modules volume exclusions from docker-compose.dev.yml
# This uses your local node_modules instead of container's
```

---

## VS Code Integration

### 1. Install Docker Extension

Install "Docker" extension by Microsoft

### 2. Attach to Container

1. Open Command Palette (`Cmd+Shift+P`)
2. Select "Dev Containers: Attach to Running Container"
3. Choose `ledgerlens-dev`
4. VS Code opens inside container

**Benefits:**
- IntelliSense works with container's dependencies
- Terminal runs inside container
- Extensions run in container context

### 3. Debug Configuration

**`.vscode/launch.json`:**
```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "name": "Next.js: Docker Debug",
      "type": "node",
      "request": "attach",
      "port": 9229,
      "address": "localhost",
      "localRoot": "${workspaceFolder}",
      "remoteRoot": "/workspace/platform/apps/ledgerlens",
      "protocol": "inspector",
      "restart": true,
      "sourceMaps": true
    }
  ]
}
```

**Enable debugging in docker-compose.dev.yml:**
```yaml
services:
  ledgerlens-dev:
    command: pnpm dev --inspect=0.0.0.0:9229
    ports:
      - "3001:3001"
      - "9229:9229"  # Debug port
```

---

## Production Build in Docker

To test production build locally:

```bash
# Use production Dockerfile
docker-compose -f docker-compose.yml up --build

# Or manually:
cd /Users/m1876041/Documents/MYHOME/CODE/osaka-oaks-project
docker build -f platform/apps/ledgerlens/Dockerfile -t ledgerlens:prod .
docker run -p 3001:3001 --env-file platform/apps/ledgerlens/.env.local ledgerlens:prod
```

---

## Useful Scripts

### Create Helper Script

**File:** `docker-dev.sh`

```bash
#!/bin/bash
# Docker development helper script

set -e

case "${1:-help}" in
  start)
    echo "🚀 Starting LedgerLens dev container..."
    docker-compose -f docker-compose.dev.yml up
    ;;
  
  start-bg)
    echo "🚀 Starting LedgerLens dev container (background)..."
    docker-compose -f docker-compose.dev.yml up -d
    docker-compose -f docker-compose.dev.yml logs -f
    ;;
  
  stop)
    echo "🛑 Stopping LedgerLens dev container..."
    docker-compose -f docker-compose.dev.yml down
    ;;
  
  restart)
    echo "🔄 Restarting LedgerLens dev container..."
    docker-compose -f docker-compose.dev.yml restart
    ;;
  
  rebuild)
    echo "🔨 Rebuilding LedgerLens dev container..."
    docker-compose -f docker-compose.dev.yml down -v
    docker-compose -f docker-compose.dev.yml build --no-cache
    docker-compose -f docker-compose.dev.yml up
    ;;
  
  logs)
    docker-compose -f docker-compose.dev.yml logs -f
    ;;
  
  shell)
    docker-compose -f docker-compose.dev.yml exec ledgerlens-dev sh
    ;;
  
  lint)
    docker-compose -f docker-compose.dev.yml exec ledgerlens-dev pnpm lint
    ;;
  
  test)
    docker-compose -f docker-compose.dev.yml exec ledgerlens-dev pnpm test
    ;;
  
  clean)
    echo "🧹 Cleaning up..."
    docker-compose -f docker-compose.dev.yml down -v
    docker-compose -f docker-compose.dev.yml exec ledgerlens-dev rm -rf .next .turbo || true
    ;;
  
  *)
    echo "LedgerLens Docker Development Helper"
    echo ""
    echo "Usage: ./docker-dev.sh <command>"
    echo ""
    echo "Commands:"
    echo "  start     - Start dev container (foreground)"
    echo "  start-bg  - Start dev container (background)"
    echo "  stop      - Stop dev container"
    echo "  restart   - Restart dev container"
    echo "  rebuild   - Rebuild container from scratch"
    echo "  logs      - View container logs"
    echo "  shell     - Open shell in container"
    echo "  lint      - Run ESLint"
    echo "  test      - Run tests"
    echo "  clean     - Clean up containers and caches"
    ;;
esac
```

**Make executable:**
```bash
chmod +x docker-dev.sh
```

**Usage:**
```bash
./docker-dev.sh start      # Start dev server
./docker-dev.sh logs       # View logs
./docker-dev.sh shell      # Open shell
./docker-dev.sh rebuild    # Rebuild from scratch
```

---

## Summary

### To Run Live Development in Docker:

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/osaka-oaks-project/platform/apps/ledgerlens

# 1. Ensure .env.local exists with all required variables
ls .env.local

# 2. Start dev container
docker-compose -f docker-compose.dev.yml up

# 3. Open http://localhost:3001

# 4. Edit code - changes auto-reload!
```

### Key Features:

- ✅ **Hot Module Replacement** - Changes appear instantly
- ✅ **Volume Mounts** - Edit locally, run in container
- ✅ **Full TypeScript Support** - Type checking in real-time
- ✅ **Source Maps** - Debug original TypeScript code
- ✅ **Environment Variables** - Loaded from `.env.local`
- ✅ **Port Mapping** - Access at `localhost:3001`
- ✅ **Monorepo Support** - All workspace packages available

**The container watches your local files and reloads automatically when you save changes!**
