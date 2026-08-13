# VeteransConnect Docker Deployment

Complete guide for deploying VeteransConnect in production Docker containers.

---

## 🎯 Deployment Options

| Mode            | Command                | Use Case                        |
| --------------- | ---------------------- | ------------------------------- |
| **Production**  | `npm run docker:prod`  | Local production testing        |
| **Development** | `npm run docker:live`  | Hot-reload dev container        |
| **Stack**       | `npm run docker:stack` | Full stack (Profile + Veterans) |

---

## 🏭 Production Deployment

### Architecture

**Multi-stage Docker build:**

1. **deps** — Install pnpm workspace dependencies
2. **builder** — Build Next.js with `output: standalone`
3. **runner** — Minimal Node 20 Alpine runtime

**Port:** `3003`  
**User:** `nextjs` (non-root)  
**Build context:** Monorepo root (`../..`)

---

## ✅ Pre-deployment Checklist

### 1. Environment Variables

Verify all required vars are in `.env.local`:

```bash
# Check critical vars
cat .env.local | grep -E "^(DATABASE_URL|OKTA_CLIENT_ID|OKTA_CLIENT_SECRET|SESSION_SECRET|PROFILE_SERVICE_URL)"
```

**Required for production:**

```bash
# Database (Neon/Postgres)
DATABASE_URL=postgresql://user:pass@host/db?sslmode=require

# Okta (already configured)
OKTA_DOMAIN=integrator-6797994.okta.com
OKTA_ORG_URL=https://integrator-6797994.okta.com
OKTA_ISSUER=https://integrator-6797994.okta.com/oauth2/default
OKTA_CLIENT_ID=0oa161j3w34Vhe0Pw698
OKTA_CLIENT_SECRET=your_secret_here
OKTA_REDIRECT_URI=http://localhost:3003/api/auth/okta/callback

# Session
SESSION_SECRET=generate-a-strong-32-char-secret-here
SESSION_DURATION_SECONDS=3600

# Profile Service (if using)
PROFILE_SERVICE_URL=http://host.docker.internal:8787
PROFILE_SERVICE_TOKEN=optional_token

# App URL
NEXT_PUBLIC_APP_URL=http://localhost:3003

# Production mode
NODE_ENV=production
ALLOW_DEV_AUTH=false  # Disable dev bypass in production
```

**Generate strong session secret:**

```bash
openssl rand -base64 32
```

### 2. Database Setup

If using Neon or external Postgres:

```bash
# Test connection
psql "$DATABASE_URL" -c "SELECT version();"

# Run migrations
npm run db:push

# Seed initial data (optional)
npm run db:seed
```

### 3. Verify Monorepo Structure

```bash
# Must be in monorepo
ls -la ../../pnpm-workspace.yaml

# Expected structure:
# /platform/
# ├── pnpm-workspace.yaml
# ├── packages/
# └── apps/
#     └── veterans/
```

---

## 🚀 Deployment Commands

### Option 1: Production Build (Recommended)

**Single command:**

```bash
npm run docker:prod
```

**Manual:**

```bash
# Build and run
docker compose -f docker-compose.yml up --build

# Or detached
docker compose -f docker-compose.yml up -d --build

# View logs
docker compose -f docker-compose.yml logs -f

# Stop
docker compose -f docker-compose.yml down
```

### Option 2: Using Helper Script

```bash
# Production
./docker-dev.sh prod

# Stop
./docker-dev.sh stop

# Clean everything
./docker-dev.sh clean
```

### Option 3: Development with Hot-Reload

```bash
npm run docker:live
# or
./docker-dev.sh start
```

---

## 🐳 Docker Compose Configuration

### Production (`docker-compose.yml`)

```yaml
services:
  veterans:
    build:
      context: ../.. # Monorepo root
      dockerfile: apps/veterans/Dockerfile
      args:
        - DOCKER_BUILD=true # Enables standalone output
    container_name: veterans-prod
    ports:
      - '3003:3003'
    env_file:
      - .env.local # All env vars
    environment:
      - NODE_ENV=production
      - PROFILE_SERVICE_URL=http://host.docker.internal:8787
    extra_hosts:
      - 'host.docker.internal:host-gateway' # macOS/Linux Docker Desktop
    restart: unless-stopped
```

**Key features:**

- Reads `.env.local` for secrets
- Overrides `PROFILE_SERVICE_URL` to reach host
- `host.docker.internal` allows container → host communication
- Auto-restart on failure

---

## 🔍 Verification

### 1. Health Checks

```bash
# Wait for container to start (30s)
sleep 30

# Health endpoint
curl http://localhost:3003/api/health

# Expected:
# {"ok":true,"status":"healthy","timestamp":"..."}

# Smoke test (requires Profile Service)
curl http://localhost:3003/api/smoke
```

### 2. Okta Authentication

```bash
# Auth route should redirect to Okta
curl -s -o /dev/null -w "%{http_code} -> %{redirect_url}\n" \
  http://localhost:3003/api/auth/okta

# Expected:
# 302 -> https://integrator-6797994.okta.com/oauth2/default/v1/authorize?client_id=0oa...
```

### 3. Browser Test

```bash
open http://localhost:3003
```

**Should see:**

1. Landing page with Osaka Oaks branding
2. Navigation to `/dashboard` prompts Okta login
3. After auth, session established

### 4. Container Logs

```bash
# Follow logs
docker logs -f veterans-prod

# Check for errors
docker logs veterans-prod 2>&1 | grep -i error

# Last 50 lines
docker logs --tail 50 veterans-prod
```

---

## 📦 Build Details

### Dockerfile Stages

**Stage 1: deps**

```dockerfile
FROM node:20-alpine AS deps
RUN corepack enable && corepack prepare pnpm@9.4.0 --activate
WORKDIR /workspace
COPY pnpm-workspace.yaml package.json pnpm-lock.yaml ./
COPY packages ./packages
COPY apps/veterans ./apps/veterans
RUN pnpm install --frozen-lockfile
```

**Stage 2: builder**

```dockerfile
FROM deps AS builder
ARG DOCKER_BUILD=true
ENV DOCKER_BUILD=${DOCKER_BUILD}
ENV NEXT_TELEMETRY_DISABLED=1
RUN pnpm --filter @platform/veterans build
```

**Stage 3: runner**

```dockerfile
FROM node:20-alpine AS runner
# Non-root user
RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nextjs

# Copy standalone build
COPY --from=builder --chown=nextjs:nodejs \
  /workspace/apps/veterans/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs \
  /workspace/apps/veterans/.next/static ./apps/veterans/.next/static
COPY --from=builder --chown=nextjs:nodejs \
  /workspace/apps/veterans/public ./apps/veterans/public

USER nextjs
EXPOSE 3003
CMD ["node", "apps/veterans/server.js"]
```

**Image size:** ~200MB (Alpine base)

---

## 🔧 Troubleshooting

### "Cannot find module 'next'"

**Cause:** Standalone output not enabled

**Fix:**

```javascript
// next.config.js
const isDocker = process.env.DOCKER_BUILD === 'true';
const nextConfig = {
  ...(isDocker ? { output: 'standalone' } : {}),
};
```

**Verify:**

```bash
docker compose -f docker-compose.yml build --no-cache
```

### "ECONNREFUSED localhost:8787" (Profile Service)

**Cause:** Container cannot reach host

**Fix:** Use `host.docker.internal`:

```bash
# In .env.local or docker-compose.yml
PROFILE_SERVICE_URL=http://host.docker.internal:8787
```

**If on Linux:**

```yaml
# docker-compose.yml
extra_hosts:
  - 'host.docker.internal:172.17.0.1' # Docker bridge IP
```

### "DATABASE_URL is not set"

**Cause:** Missing in `.env.local`

**Fix:**

```bash
# Add to .env.local
DATABASE_URL=postgresql://user:pass@host.neon.tech/dbname?sslmode=require

# Or use local Postgres
DATABASE_URL=postgresql://postgres:postgres@host.docker.internal:5432/veterans
```

### "Okta redirect fails"

**Cause:** Callback URI mismatch

**Fix:**

1. Check Okta app config has: `http://localhost:3003/api/auth/okta/callback`
2. Verify `.env.local`:
   ```bash
   OKTA_REDIRECT_URI=http://localhost:3003/api/auth/okta/callback
   ```
3. Restart container:
   ```bash
   docker compose -f docker-compose.yml restart
   ```

### "Build context error"

**Cause:** Running from wrong directory

**Fix:**

```bash
# Must be in apps/veterans directory
cd /Users/m1876041/Documents/MYHOME/CODE/platform/apps/veterans

# Build context is ../.. (monorepo root)
docker compose -f docker-compose.yml build
```

### "Module not found" during build

**Cause:** Workspace dependencies not copied

**Fix:** Verify Dockerfile copies entire workspace:

```dockerfile
COPY pnpm-workspace.yaml package.json pnpm-lock.yaml ./
COPY packages ./packages
COPY apps/veterans ./apps/veterans
```

---

## 🎛️ Environment Overrides

### Production with External Database

```bash
# Override DATABASE_URL without editing .env.local
DATABASE_URL="postgresql://prod:pass@neon.tech/db" \
  docker compose -f docker-compose.yml up
```

### Custom Port

```yaml
# docker-compose.yml
ports:
  - '8080:3003' # Host:Container
```

```bash
# Access on port 8080
open http://localhost:8080
```

### Multiple Environments

```bash
# Development
docker compose -f docker-compose.dev.yml up

# Staging
docker compose -f docker-compose.staging.yml up

# Production
docker compose -f docker-compose.yml up
```

---

## 📊 Monitoring

### Container Stats

```bash
# CPU, Memory, Network
docker stats veterans-prod

# Continuous
docker stats veterans-prod --no-stream
```

### Health Monitoring

```bash
# Endpoint check every 30s
watch -n 30 'curl -sf http://localhost:3003/api/health | jq'
```

### Log Aggregation

```bash
# Export logs
docker logs veterans-prod > /tmp/veterans-$(date +%Y%m%d).log

# With timestamps
docker logs --timestamps veterans-prod
```

---

## 🚢 Production Deployment (Cloud)

### Option 1: Docker Hub

```bash
# Build
docker build -t yourusername/veteransconnect:latest \
  -f apps/veterans/Dockerfile \
  --build-arg DOCKER_BUILD=true \
  ../..

# Push
docker push yourusername/veteransconnect:latest

# Pull & run on server
docker pull yourusername/veteransconnect:latest
docker run -d -p 3003:3003 --env-file .env.production \
  yourusername/veteransconnect:latest
```

### Option 2: Vercel (Recommended for Next.js)

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
cd apps/veterans
vercel --prod

# Set environment variables in Vercel dashboard
```

### Option 3: Fly.io

```bash
# Install flyctl
curl -L https://fly.io/install.sh | sh

# Create app
fly launch

# Set secrets
fly secrets set DATABASE_URL="..."
fly secrets set OKTA_CLIENT_SECRET="..."

# Deploy
fly deploy
```

---

## 🔒 Security Checklist

- [ ] `SESSION_SECRET` is strong random string (32+ chars)
- [ ] `OKTA_CLIENT_SECRET` never committed to git
- [ ] `DATABASE_URL` uses SSL (`sslmode=require`)
- [ ] `ALLOW_DEV_AUTH=false` in production
- [ ] `.env.local` in `.gitignore`
- [ ] Container runs as non-root user (`nextjs`)
- [ ] `NEXT_TELEMETRY_DISABLED=1`
- [ ] Firewall rules limit port 3003 access
- [ ] HTTPS termination via reverse proxy (nginx/Caddy)

---

## 📋 Quick Reference

| Task                 | Command                                                  |
| -------------------- | -------------------------------------------------------- |
| Build production     | `docker compose -f docker-compose.yml build`             |
| Start production     | `npm run docker:prod`                                    |
| Stop                 | `docker compose -f docker-compose.yml down`              |
| Logs                 | `docker logs -f veterans-prod`                           |
| Health check         | `curl http://localhost:3003/api/health`                  |
| Rebuild clean        | `docker compose -f docker-compose.yml build --no-cache`  |
| Shell into container | `docker exec -it veterans-prod sh`                       |
| Remove all           | `docker compose -f docker-compose.yml down -v --rmi all` |

---

## 🆘 Support

**Logs not showing?**

```bash
docker compose -f docker-compose.yml logs -f --tail 100
```

**Container exits immediately?**

```bash
# Check exit code
docker ps -a | grep veterans-prod

# Inspect
docker inspect veterans-prod | jq '.[0].State'

# View last output
docker logs veterans-prod --tail 50
```

**Build cache issues?**

```bash
# Nuclear option
docker system prune -a
docker compose -f docker-compose.yml build --no-cache
```

---

**Last Updated:** 2026-08-05  
**Status:** ✅ Production-ready Docker deployment  
**Next:** Deploy to cloud (Vercel/Fly.io) or run locally with `npm run docker:prod`
