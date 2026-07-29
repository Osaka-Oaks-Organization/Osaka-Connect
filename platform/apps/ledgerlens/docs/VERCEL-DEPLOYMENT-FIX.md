# Vercel Deployment Fix for Monorepo

## Problem Summary

Vercel CLI deployment fails with:
```
Error: No Next.js version detected. Make sure your package.json has "next" in either "dependencies" or "devDependencies". 
Also check your Root Directory setting matches the directory of your package.json file.
```

## Root Cause

**The CLI uploads ONLY the current directory** (`platform/apps/ledgerlens`), but the build needs access to:
- `platform/` (workspace root)
- `platform/packages/*` (workspace dependencies)
- `pnpm-lock.yaml` and `pnpm-workspace.yaml`

When `vercel.json` runs `cd ../.. && pnpm install`, those parent directories don't exist in the uploaded files!

## Solution: Git-Based Deployment

### Step 1: Connect to Git Repository

1. Go to https://vercel.com/jorelfujis-projects/osaka-ledgerlens/settings/git
2. Click "Connect Git Repository"
3. Select **GitLab**
4. Choose repository: `osaka-oaks-team/osaka-oaks-platform`
5. Branch: `main`

### Step 2: Configure Build Settings

In Vercel Dashboard → Settings → General:

**Root Directory:**
```
platform/apps/ledgerlens
```

**Build & Development Settings:**
```
Framework Preset: Next.js
Build Command: pnpm build
Output Directory: .next
Install Command: cd ../.. && pnpm install --frozen-lockfile
Node Version: 20.x
```

**Environment Variables:**
Make sure these are set:
- `DATABASE_URL` - Neon pooled connection
- `DATABASE_URL_UNPOOLED` - Neon direct connection
- `AUTH_SECRET`
- `AUTH_OKTA_ID`
- `AUTH_OKTA_SECRET`
- `AUTH_OKTA_ISSUER`

### Step 3: Deploy via Git Push

```bash
# From ledgerlens directory
git add .
git commit -m "fix: vercel configuration"
git push origin main

# Vercel will automatically deploy from Git
```

### Step 4: Verify Deployment

Watch the deployment at:
https://vercel.com/jorelfujis-projects/osaka-ledgerlens

The build should now:
✅ Find the workspace root
✅ Install all workspace dependencies
✅ Detect Next.js correctly
✅ Build successfully

## Why This Works

**Git-based deployment:**
1. Vercel clones the **ENTIRE repository**
2. Changes directory to `platform/apps/ledgerlens` (Root Directory setting)
3. Runs `cd ../.. && pnpm install` → Now parent directories exist!
4. Runs `pnpm build` from the app directory
5. All workspace dependencies are available

## Current vercel.json Configuration

```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "framework": "nextjs",
  "installCommand": "cd ../.. && pnpm install --frozen-lockfile",
  "buildCommand": "cd ../.. && pnpm --filter @platform/ledgerlens build",
  "devCommand": "cd ../.. && pnpm --filter @platform/ledgerlens dev",
  "outputDirectory": ".next"
}
```

This configuration is CORRECT for Git-based deployments but DOES NOT WORK for CLI deployments in a monorepo.

## Alternative: Turborepo (Advanced)

If you must use CLI deployment, you need to:
1. Set up Turborepo at the workspace root
2. Configure `turbo.json` for builds
3. Use `vercel --cwd` from repository root with Turborepo integration

This is more complex and not recommended. Git-based deployment is simpler and more reliable.

## Quick Reference

| Method | Works? | Why |
|--------|--------|-----|
| `vercel --prod` from app dir | ❌ | Only uploads app dir, missing workspace |
| `vercel --cwd platform/apps/ledgerlens` | ❌ | Same issue |
| Git push → Auto deploy | ✅ | Full repo available |
| Vercel Dashboard "Redeploy" | ✅ | Uses Git source |

## Next Steps

1. ✅ Commit current changes
2. ✅ Configure Vercel Git integration
3. ✅ Set Root Directory to `platform/apps/ledgerlens`
4. ✅ Push to main branch
5. ✅ Watch automatic deployment succeed
