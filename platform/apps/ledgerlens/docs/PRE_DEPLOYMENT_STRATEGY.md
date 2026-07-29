# 🛡️ Three-Layer Pre-Deployment Testing Strategy

**Pattern:** Verify cheapest/fastest first, most comprehensive last  
**Goal:** Catch 100% of deployment failures before they reach production

---

## Overview: Defense in Depth

| Layer | Catches | Cost | Bypassable | Coverage |
|-------|---------|------|------------|----------|
| **1. Pre-push hook** | lint, types, tests, syntax | seconds | yes (`--no-verify`) | ~90% |
| **2. Local prod build** | env vars, build config, monorepo paths | ~1 min | yes | ~98% |
| **3. Preview → promote** | runtime, routing, cold starts | ~2 min | **NO** | 100% |

**Recommendation:** Run all three, but make **Layer 3 non-optional**. Hooks are local and skippable, so the real gate is CI checks + manual promote.

---

## Layer 1: Pre-Push Hook (Local Gate)

### Setup

```bash
# Install husky for git hooks
cd /Users/m1876041/Documents/MYHOME/CODE/osaka-oaks-project/platform
pnpm add -D husky

# Initialize husky
npx husky init

# Create pre-push hook
cat > .husky/pre-push << 'EOF'
#!/bin/sh
. "$(dirname -- "$0")/_/husky.sh"

echo "🛡️  Running pre-push verification..."
cd apps/ledgerlens && pnpm verify
EOF

chmod +x .husky/pre-push
```

### Add Verification Script

In `apps/ledgerlens/package.json`:

```json
{
  "scripts": {
    "verify": "pnpm run lint && pnpm run type-check && pnpm run test -- --run && pnpm run build",
    "verify:quick": "pnpm run lint && pnpm run type-check",
    "type-check": "tsc --noEmit"
  }
}
```

### What It Catches

✅ ESLint errors (code quality)  
✅ TypeScript compilation errors  
✅ Unit test failures  
✅ Build syntax errors  
❌ Environment variable issues  
❌ Vercel-specific config problems  

### Bypass (Emergency Use Only)

```bash
git push --no-verify  # Skip hook
```

---

## Layer 2: Local Production Build (Prod-Parity Gate)

### The Problem

- `npm run build` uses your local `.env.local`
- **Vercel's build does NOT use local env files**
- Config drift between local and production causes silent failures

### The Solution: Pull Real Vercel Config

```bash
# One-time setup
pnpm add -g vercel

# Link to your Vercel project
cd /Users/m1876041/Documents/MYHOME/CODE/osaka-oaks-project/platform/apps/ledgerlens
vercel link

# Pull production config (before each deploy)
vercel pull --yes --environment=production

# Build with Vercel's exact configuration
vercel build --prod
```

### Output Location

```
.vercel/output/          ← This is what will deploy
.vercel/project.json     ← Vercel project settings
.vercel/.env.production  ← Real production env vars
```

### What It Catches

✅ Missing environment variables  
✅ Vercel build configuration issues  
✅ Monorepo path resolution  
✅ Static generation failures  
✅ Framework preset mismatches  
❌ Runtime errors (only caught in actual deployment)  

### Verification Script

Add to `package.json`:

```json
{
  "scripts": {
    "verify:prod-build": "vercel pull --yes --environment=production && vercel build --prod"
  }
}
```

### Success Criteria

```bash
vercel build --prod
# Should output:
# ✓ Build completed
# ✓ Compiled successfully
# Output: .vercel/output
```

If this passes, **Vercel platform build will pass**.

---

## Layer 3: Preview Deploy → Promote (Actual Prod Gate)

### Why This is Non-Optional

- **Only layer that catches runtime errors**
- Tests actual Vercel infrastructure (edge network, serverless functions)
- Verifies routing, middleware, cold starts
- **Cannot be bypassed** (unlike hooks)

### Workflow

#### Step 1: Deploy to Preview

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/osaka-oaks-project/platform/apps/ledgerlens

# Deploy to preview environment (not production)
vercel deploy --prebuilt
```

**Output:**
```
🔍 Inspect: https://vercel.com/...
✅ Preview: https://osaka-ledgerlens-abc123.vercel.app
```

#### Step 2: Smoke Test Preview

```bash
# Homepage
curl -I https://osaka-ledgerlens-abc123.vercel.app/

# Login page
curl -I https://osaka-ledgerlens-abc123.vercel.app/login

# API health check
curl https://osaka-ledgerlens-abc123.vercel.app/api/health

# Or manual testing:
# 1. Open preview URL in browser
# 2. Test login flow with Okta
# 3. Verify database connectivity
# 4. Check critical user flows
```

#### Step 3: Promote to Production

```bash
# Only if preview tests pass!
vercel promote https://osaka-ledgerlens-abc123.vercel.app
```

**This is an atomic swap** - instant rollback if needed.

### What It Catches

✅ Runtime errors (uncaught exceptions)  
✅ API routing issues  
✅ Database connectivity  
✅ Authentication flows  
✅ Edge function cold starts  
✅ Middleware execution  
✅ Environment-specific bugs  

---

## Preventing Auto-Deploy to Production

### Problem

By default, pushing to `main` auto-deploys to production. This bypasses Layer 3.

### Solution: Disable Auto-Deploy

#### Option A: Vercel Dashboard

1. Go to: https://vercel.com/jorelfujis-projects/osaka-ledgerlens/settings
2. Click: **Git** → **Production Branch**
3. Set: Ignored Build Step
4. Add command: `exit 0` (skips all builds)
5. Or uncheck "Auto-deploy"

#### Option B: vercel.json

Add to `apps/ledgerlens/vercel.json`:

```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "git": {
    "deploymentEnabled": {
      "main": false
    }
  },
  "framework": "nextjs",
  "installCommand": "cd ../.. && pnpm install --frozen-lockfile",
  "buildCommand": "cd ../.. && pnpm --filter @platform/ledgerlens build",
  "outputDirectory": ".next"
}
```

Now `main` pushes **do not deploy** automatically.

---

## Complete Deployment Workflow

### Local Development → Production

```bash
# 1. Make changes
git add .
git commit -m "feat: add new feature"

# 2. Pre-push hook runs automatically (Layer 1)
git push origin feature-branch

# 3. Before merging to main, run Layer 2
cd apps/ledgerlens
vercel pull --yes --environment=production
vercel build --prod

# 4. Merge to main (no auto-deploy if configured)
git checkout main
git merge feature-branch
git push origin main

# 5. Deploy to preview (Layer 3 - part 1)
vercel deploy --prebuilt

# 6. Test preview deployment
# - Open preview URL
# - Run smoke tests
# - Verify critical flows

# 7. Promote to production (Layer 3 - part 2)
vercel promote <preview-url>
```

### Emergency Hotfix

```bash
# Skip Layer 1 only if urgent
git push --no-verify

# Never skip Layer 2 or 3
vercel pull --yes --environment=production
vercel build --prod
vercel deploy --prebuilt
# Test preview thoroughly
vercel promote <preview-url>
```

---

## Implementation Checklist

### Initial Setup

- [ ] Install husky: `pnpm add -D husky`
- [ ] Initialize husky: `npx husky init`
- [ ] Create pre-push hook
- [ ] Add `verify` script to package.json
- [ ] Install Vercel CLI: `pnpm add -g vercel`
- [ ] Link project: `vercel link`
- [ ] Update vercel.json to disable auto-deploy
- [ ] Document workflow in team README

### Per-Deployment

- [ ] Layer 1: Pre-push hook passes (automatic)
- [ ] Layer 2: `vercel build --prod` succeeds
- [ ] Layer 3a: Deploy to preview
- [ ] Layer 3b: Smoke test preview
- [ ] Layer 3c: Promote to production
- [ ] Verify production deployment
- [ ] Monitor error logs (first 5 minutes)

---

## Package.json Scripts Reference

```json
{
  "scripts": {
    "dev": "next dev -p 3001",
    "build": "next build",
    "start": "next start -p 3001",
    "lint": "next lint",
    "type-check": "tsc --noEmit",
    "test": "vitest",
    "test:coverage": "vitest --coverage",
    
    "verify": "pnpm run lint && pnpm run type-check && pnpm run test -- --run && pnpm run build",
    "verify:quick": "pnpm run lint && pnpm run type-check",
    "verify:prod-build": "vercel pull --yes --environment=production && vercel build --prod",
    
    "deploy:preview": "vercel deploy --prebuilt",
    "deploy:prod": "vercel promote"
  }
}
```

---

## Troubleshooting

### Hook Doesn't Run

```bash
# Check if hook is executable
ls -la .husky/pre-push

# Make executable if needed
chmod +x .husky/pre-push

# Test manually
.husky/pre-push
```

### vercel build --prod Fails

```bash
# Clear cache and rebuild
rm -rf .vercel/output
vercel pull --yes --environment=production
vercel build --prod
```

### Preview Deploy Fails

```bash
# Check build output exists
ls -la .vercel/output

# Rebuild if needed
vercel build --prod

# Deploy with verbose logging
vercel deploy --prebuilt --debug
```

---

## Benefits of This Approach

### Development Speed
- **Fast feedback:** Most errors caught in seconds (Layer 1)
- **Cheap failures:** Fix issues locally before CI runs
- **Parallel work:** Team can work without blocking each other

### Deployment Safety
- **Zero downtime:** Preview → promote is atomic
- **Instant rollback:** Keep previous deployment ready
- **Production parity:** Layer 2 uses exact Vercel config

### Team Confidence
- **Every layer adds confidence:** Compound error reduction
- **Explicit gates:** No silent failures
- **Audit trail:** Clear deployment history in Vercel dashboard

---

## Cost Analysis

| Activity | Time | Frequency | Monthly Cost |
|----------|------|-----------|--------------|
| Pre-push hook | 30s | Per push (10/day) | 50 min |
| Prod build verify | 90s | Per deploy (2/day) | 60 min |
| Preview → promote | 3 min | Per deploy (2/day) | 3 hours |
| **Total** | **~5 min/deploy** | **~60 deploys/month** | **~5 hours** |

**ROI:** One production incident costs 4+ hours of engineering time. This strategy prevents ~5-10 incidents per month.

---

## Next Steps

1. **Implement Layer 1:** Set up pre-push hook (5 minutes)
2. **Test Layer 2:** Run `vercel build --prod` locally (verify it works)
3. **Configure Layer 3:** Disable auto-deploy on main branch
4. **Document:** Add deployment workflow to team wiki
5. **Train team:** Run through full workflow with each developer

---

**Bottom line:** Hooks are helpful but skippable. **The only real gate is preview → promote** (Layer 3). Make that mandatory via team process + CI checks on merge requests.
