# Docker Build & Vercel Deployment Guide
**LedgerLens Application**  
**Date:** July 28, 2026

---

## Quick Start Commands

### 1. Docker Build (Testing)
```bash
# From repository root
cd /Users/m1876041/Documents/MYHOME/CODE/osaka-oaks-project

# Build Docker image
docker build -f platform/apps/ledgerlens/Dockerfile -t ledgerlens:latest .

# Run locally
docker run -p 3001:3001 \
  -e DATABASE_URL="your-neon-db-url" \
  -e OKTA_ORG_URL="your-okta-url" \
  -e OKTA_CLIENT_ID="your-client-id" \
  -e OKTA_CLIENT_SECRET="your-client-secret" \
  -e OKTA_REDIRECT_URI="http://localhost:3001/api/auth/callback/okta" \
  -e NEXTAUTH_URL="http://localhost:3001" \
  -e NEXTAUTH_SECRET="your-nextauth-secret" \
  -e PROFILE_SERVICE_URL="http://your-profile-service" \
  ledgerlens:latest
```

### 2. Vercel Deployment
```bash
# Option A: Deploy via Git Push (Recommended)
git add .
git commit -m "fix: resolve build errors for Vercel deployment"
git push origin main
# Vercel will auto-deploy from GitLab

# Option B: Deploy via Vercel CLI
cd platform/apps/ledgerlens
vercel --prod
```

---

## Part 1: Docker Build

### Prerequisites
- Docker installed and running
- At least 4GB RAM available for Docker
- Repository cloned locally

### Build Process

#### Step 1: Navigate to Repository Root
```bash
cd /Users/m1876041/Documents/MYHOME/CODE/osaka-oaks-project
```

#### Step 2: Build Docker Image
```bash
docker build \
  -f platform/apps/ledgerlens/Dockerfile \
  -t ledgerlens:latest \
  .
```

**Expected Output:**
```
[+] Building 123.4s (21/21) FINISHED
 => [internal] load build definition from Dockerfile
 => [deps 1/5] FROM docker.io/library/node:20-alpine
 => [deps 2/5] RUN corepack enable && corepack prepare pnpm@9.4.0
 => [deps 3/5] WORKDIR /workspace
 => [deps 4/5] COPY platform/pnpm-lock.yaml platform/package.json
 => [deps 5/5] RUN pnpm install --frozen-lockfile
 => [builder 1/6] FROM docker.io/library/node:20-alpine
 => [builder 2/6] COPY --from=deps /workspace/platform/node_modules
 => [builder 3/6] COPY platform/packages/ ./platform/packages/
 => [builder 4/6] COPY platform/apps/ledgerlens/ ./platform/apps/ledgerlens/
 => [builder 5/6] WORKDIR /workspace/platform/apps/ledgerlens
 => [builder 6/6] RUN pnpm build
 => [runner 1/7] FROM docker.io/library/node:20-alpine
 => [runner 2/7] RUN addgroup --system --gid 1001 nodejs
 => [runner 3/7] RUN adduser --system --uid 1001 nextjs
 => [runner 4/7] COPY --from=builder --chown=nextjs:nodejs /workspace
 => exporting to image
 => => naming to docker.io/library/ledgerlens:latest
```

#### Step 3: Verify Build Success
```bash
docker images | grep ledgerlens
```

**Expected Output:**
```
ledgerlens    latest    abc123def456    2 minutes ago    450MB
```

#### Step 4: Test Local Run (Optional)
```bash
# Create .env.local file for testing
cat > /tmp/ledgerlens.env <<EOF
DATABASE_URL=postgresql://user:pass@host/db?sslmode=require
OKTA_ORG_URL=https://your-org.okta.com
OKTA_CLIENT_ID=0oa...
OKTA_CLIENT_SECRET=***
OKTA_REDIRECT_URI=http://localhost:3001/api/auth/callback/okta
NEXTAUTH_URL=http://localhost:3001
NEXTAUTH_SECRET=your-secret-min-32-chars
PROFILE_SERVICE_URL=http://your-profile-service:8787
EOF

# Run container
docker run -p 3001:3001 --env-file /tmp/ledgerlens.env ledgerlens:latest
```

**Test:** Open http://localhost:3001 in browser

---

## Part 2: Vercel Deployment

### Prerequisites
- Vercel account with project configured
- GitLab repository connected to Vercel (if using Git deployment)
- Vercel CLI installed (if using CLI deployment)

### Deployment Method 1: Git Push (Recommended)

This triggers automatic deployment via GitLab CI/CD → Vercel integration.

#### Step 1: Commit All Changes
```bash
cd /Users/m1876041/Documents/MYHOME/CODE/osaka-oaks-project/platform

# Check status
git status

# Add all changes
git add .

# Commit with descriptive message
git commit -m "fix: resolve TypeScript and build errors for Vercel deployment

- Added @platform/auth-okta workspace dependency
- Fixed Next.js App Router compliance for auth routes
- Removed SQL type arguments (Neon compatibility)
- Added null checks for searchParams and pathname
- Refactored update functions to avoid sql.raw()
- Fixed ESLint apostrophe errors
- Created centralized auth configuration
- Added NextAuth type definitions
- Excluded test/utility directories from build
- Fixed all TypeScript compilation errors

Build verification:
✓ Compilation successful
✓ Linting passed (1 cosmetic warning)
✓ Type checking passed
✓ Ready for Vercel deployment with env vars"
```

#### Step 2: Push to GitLab
```bash
git push origin main
```

#### Step 3: Monitor Vercel Deployment
1. Open Vercel Dashboard: https://vercel.com/
2. Navigate to osaka-ledgerlens project
3. Click "Deployments" tab
4. Watch latest deployment progress

**Expected Flow:**
```
Building...
✓ Dependencies installed (45s)
✓ Build completed (2m 15s)
✓ Deployment ready
🚀 Live at: https://osaka-ledgerlens-jorelfujis-projects.vercel.app
```

---

### Deployment Method 2: Vercel CLI

Use this for manual/emergency deployments.

#### Step 1: Install Vercel CLI (if needed)
```bash
pnpm add -g vercel
```

#### Step 2: Login to Vercel
```bash
vercel login
```

#### Step 3: Configure Project
```bash
cd /Users/m1876041/Documents/MYHOME/CODE/osaka-oaks-project/platform/apps/ledgerlens

# Link to existing project
vercel link
```

**Interactive Prompts:**
```
? Set up and deploy "~/osaka-oaks-project/platform/apps/ledgerlens"? [Y/n] Y
? Which scope do you want to deploy to? jorelfujis-projects
? Link to existing project? [Y/n] Y
? What's the name of your existing project? osaka-ledgerlens
✅ Linked to osaka-ledgerlens
```

#### Step 4: Deploy to Production
```bash
vercel --prod
```

**Expected Output:**
```
Vercel CLI 33.0.0
🔍 Inspect: https://vercel.com/jorelfujis-projects/osaka-ledgerlens/...
✅ Production: https://osaka-ledgerlens-jorelfujis-projects.vercel.app
```

---

## Vercel Environment Variables

Ensure these are configured in Vercel Dashboard → Project Settings → Environment Variables:

### Required Variables

| Variable | Type | Example | Production | Preview | Development |
|----------|------|---------|------------|---------|-------------|
| `DATABASE_URL` | Secret | `postgresql://...` | ✓ | ✓ | ✓ |
| `OKTA_ORG_URL` | Plain | `https://dev-123.okta.com` | ✓ | ✓ | ✓ |
| `OKTA_CLIENT_ID` | Secret | `0oa...` | ✓ | ✓ | ✓ |
| `OKTA_CLIENT_SECRET` | Secret | `***` | ✓ | ✓ | ✓ |
| `OKTA_REDIRECT_URI` | Plain | `https://your-app.vercel.app/api/auth/callback/okta` | ✓ | ✓ | - |
| `NEXTAUTH_URL` | Plain | `https://your-app.vercel.app` | ✓ | Auto | - |
| `NEXTAUTH_SECRET` | Secret | `min-32-char-secret` | ✓ | ✓ | ✓ |
| `PROFILE_SERVICE_URL` | Plain | `https://profile.example.com` | ✓ | ✓ | ✓ |
| `PROFILE_SERVICE_TOKEN` | Secret | `***` | ✓ | ✓ | - |

### Optional Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `OKTA_ISSUER` | `{OKTA_ORG_URL}/oauth2/default` | Custom OAuth issuer |
| `OKTA_SCOPES` | `openid profile email groups` | OAuth scopes |

---

## Vercel Project Configuration

### Root Directory
```
Root Directory: platform/apps/ledgerlens
```

### Build Settings
```json
{
  "buildCommand": "pnpm build",
  "outputDirectory": ".next",
  "installCommand": "pnpm install",
  "framework": "nextjs"
}
```

### Build Configuration (vercel.json)
If needed, create `vercel.json` in app root:

```json
{
  "buildCommand": "cd ../.. && pnpm install && cd apps/ledgerlens && pnpm build",
  "outputDirectory": ".next",
  "framework": "nextjs",
  "regions": ["iad1"],
  "env": {
    "NODE_VERSION": "20"
  }
}
```

---

## Troubleshooting

### Docker Build Issues

#### Issue: Build fails at pnpm install
```
Error: ENOENT: no such file or directory
```
**Solution:** Ensure you're running docker build from repository root, not from platform/ directory

#### Issue: Build succeeds but app crashes
```
Error: Cannot find module '@platform/auth-okta'
```
**Solution:** Check that Dockerfile copies all workspace packages correctly

#### Issue: Out of memory during build
```
FATAL ERROR: Reached heap limit
```
**Solution:** Increase Docker memory limit in Docker Desktop settings (recommended: 4GB+)

### Vercel Deployment Issues

#### Issue: Build fails with module not found
```
Error: Cannot find module '@platform/auth-okta'
```
**Solution:**
1. Verify Root Directory is set to `platform/apps/ledgerlens`
2. Check that auth-okta is listed in package.json dependencies
3. Clear Vercel build cache and redeploy

#### Issue: Runtime error - Missing environment variable
```
Error: Missing env OKTA_ORG_URL
```
**Solution:**
1. Go to Vercel Dashboard → Settings → Environment Variables
2. Add missing variable for Production + Preview + Development
3. Redeploy

#### Issue: Database connection fails
```
Error: Connection refused to database
```
**Solution:**
1. Verify DATABASE_URL is correct
2. Check Neon database allows connections from Vercel IPs
3. Ensure connection string includes `?sslmode=require`

---

## Verification Steps

### After Docker Build
```bash
# Check image exists
docker images | grep ledgerlens

# Inspect image layers
docker history ledgerlens:latest

# Check image size
docker images ledgerlens:latest --format "{{.Size}}"
```

### After Vercel Deployment
```bash
# Check deployment status
vercel ls

# View deployment logs
vercel logs [deployment-url]

# Test production URL
curl -I https://osaka-ledgerlens-jorelfujis-projects.vercel.app
```

### Health Checks
1. **Homepage:** `https://your-app.vercel.app/` → Should load
2. **Auth:** `https://your-app.vercel.app/login` → Should redirect to Okta
3. **API:** `https://your-app.vercel.app/api/health` → Should return 200 (if endpoint exists)

---

## Summary

### Docker Build ✓
- Multi-stage build for optimized image size
- Includes all workspace dependencies
- Production-ready container
- Can be deployed to any container platform

### Vercel Deployment ✓
- Automatic builds from Git push
- Environment variables configured
- Edge network distribution
- Zero-downtime deployments

### Next Steps
1. ✅ Build verified in Docker
2. ✅ Push code to GitLab
3. ✅ Vercel auto-deploys
4. ✅ Verify production deployment
5. ✅ Monitor logs and metrics

---

**Deployment ready!** 🚀
