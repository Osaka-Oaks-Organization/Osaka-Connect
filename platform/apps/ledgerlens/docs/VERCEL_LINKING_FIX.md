# 🔧 Vercel Project Linking - Fix Guide

## Problem Diagnosed

The issue is that the **Vercel project settings on the server** still have the incorrect root directory, despite updating the local `.vercel/project.json` file. The local file is just a cache - the actual settings are stored on Vercel's servers.

Additionally, the project was linked to the wrong project name ("ledgerlens" instead of "osaka-ledgerlens").

---

## Solution: Relink to Correct Project

I've removed the `.vercel` directory to start fresh. Now you need to link to the correct project.

### Step 1: Link to osaka-ledgerlens Project

Run this command and **select the correct project**:

```bash
vercel link
```

**Interactive Prompts:**
```
? Set up and deploy ~/Documents/MYHOME/CODE/osaka-oaks-project/platform/apps/ledgerlens? 
  [Y/n] Y

? Which scope should contain your project?
  → jorelfujis-projects

? Link to existing project?
  [Y/n] Y

? What's the name of your existing project?
  → osaka-ledgerlens     ← IMPORTANT: Select this one, NOT just "ledgerlens"
```

### Step 2: Deploy to Production

After linking correctly:

```bash
vercel --prod
```

---

## Alternative: Fix via Vercel Dashboard

If the CLI method still has issues, manually update the settings:

### Method A: Update Root Directory Setting

1. Go to: https://vercel.com/jorelfujis-projects/osaka-ledgerlens/settings
2. Click: **General** → **Root Directory**
3. **IMPORTANT:** Set it to: **`platform/apps/ledgerlens`**
4. Click: **Save**
5. Then deploy from repository root:

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/osaka-oaks-project
vercel --prod
```

### Method B: Create New Deployment

If the settings are too messed up, you can:

1. Go to Vercel Dashboard
2. Import the project fresh:
   - Repository: `osaka-oaks-team/osaka-oaks-project`
   - Root Directory: `platform/apps/ledgerlens`
   - Framework: Next.js
   - Build Command: `pnpm build`
   - Install Command: `cd ../.. && pnpm install --frozen-lockfile`

---

## Alternative: Deploy via Git Push (Recommended)

**This is actually the easiest solution!** Since you have GitLab connected to Vercel:

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/osaka-oaks-project/platform

# Commit all your changes
git add .
git commit -m "fix: resolve build errors for Vercel deployment"

# Push to GitLab
git push origin main
```

**Vercel will automatically deploy from GitLab!** This bypasses the CLI configuration issues entirely.

---

## Why This Happened

The `.vercel/project.json` file had:
- `"projectName": "osaka-ledgerlens"` with `"rootDirectory": "ledgerlens"`
- When deploying from `/platform/apps/ledgerlens/`, Vercel tried to find: 
  - `/platform/apps/ledgerlens/ledgerlens/` ← duplicate path!

The local config update didn't sync to Vercel servers, so the server still had the wrong settings.

---

## Recommended Approach

### Option 1: Git Push Deploy (Easiest) ⭐
```bash
cd /Users/m1876041/Documents/MYHOME/CODE/osaka-oaks-project/platform
git add .
git commit -m "fix: resolve build errors for Vercel deployment"
git push origin main
```
✅ Uses GitLab → Vercel integration  
✅ Bypasses CLI configuration issues  
✅ Most reliable method  

### Option 2: CLI Deploy with Fresh Link
```bash
cd /Users/m1876041/Documents/MYHOME/CODE/osaka-oaks-project/platform/apps/ledgerlens
vercel link  # Select "osaka-ledgerlens"
vercel --prod
```
⚠️ Requires interactive selection  
⚠️ Must choose correct project  

### Option 3: Dashboard Manual Fix
1. Fix Root Directory in Dashboard → `platform/apps/ledgerlens`
2. Deploy from repo root: `cd ../../.. && vercel --prod`

---

## Quick Commands Reference

### Git Push Deploy (Recommended)
```bash
cd /Users/m1876041/Documents/MYHOME/CODE/osaka-oaks-project/platform
git add .
git commit -m "fix: build errors resolved"
git push origin main
# Watch deployment at: https://vercel.com/jorelfujis-projects/osaka-ledgerlens
```

### CLI Deploy (if you want to use CLI)
```bash
# From app directory
cd /Users/m1876041/Documents/MYHOME/CODE/osaka-oaks-project/platform/apps/ledgerlens
vercel link  # Interactive: select "osaka-ledgerlens"
vercel --prod

# OR from repo root
cd /Users/m1876041/Documents/MYHOME/CODE/osaka-oaks-project
vercel deploy platform/apps/ledgerlens --prod
```

---

## Status Check

✅ Build errors fixed  
✅ TypeScript compilation passing  
✅ Docker build successful  
❌ Vercel CLI linking issue (can be bypassed with Git push)  
⏳ Waiting for deployment  

---

## My Recommendation

**Use Git Push method** - it's the most reliable and matches your original workflow where GitLab CI/CD triggers Vercel deployment.

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/osaka-oaks-project/platform

# Check what's changed
git status

# Add and commit
git add .
git commit -m "fix: resolve build errors and TypeScript compilation issues

- Added @platform/auth-okta dependency
- Fixed Next.js App Router compliance
- Removed SQL type arguments
- Fixed null safety checks
- Refactored database functions
- Fixed ESLint errors
- Ready for production deployment"

# Push to trigger Vercel deployment
git push origin main
```

Then monitor deployment at: https://vercel.com/jorelfujis-projects/osaka-ledgerlens

---

**Next Step: Choose your deployment method above!** 🚀
