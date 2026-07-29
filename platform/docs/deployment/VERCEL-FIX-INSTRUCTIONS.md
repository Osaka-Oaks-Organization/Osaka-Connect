# 🔧 Fix Vercel Deployment - pnpm Workspace Issue

## ✅ What Was Fixed

**Problem:** Vercel was using `npm install` which doesn't understand pnpm's `workspace:*` protocol

**Error:**
```
npm error code EUNSUPPORTEDPROTOCOL
npm error Unsupported URL Type "workspace:": workspace:*
```

**Solution Applied:**
1. ✅ Added `"packageManager": "pnpm@9.4.0"` to both apps
2. ✅ Added `.npmrc` files
3. ✅ Updated `vercel.json` with explicit pnpm commands
4. ✅ Committed and pushed to both GitLab and GitHub

---

## 🚀 Next Steps to Deploy

### Option 1: Redeploy in Vercel Dashboard (Easiest)

**For LedgerLens:**
1. Go to: https://vercel.com/jorelfujis-projects/osaka-ledgerlens
2. Click **Deployments** tab
3. Find the latest deployment (the failed one)
4. Click **•••** (three dots) → **Redeploy**
5. Check **Use existing Build Cache** → Click **Redeploy**

**For Nihongo:**
1. Go to: https://vercel.com/jorelfujis-projects/nihongo
2. Same steps as above

---

### Option 2: Deploy via CLI

```bash
# LedgerLens
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform/apps/ledgerlens
vercel --prod --yes

# Nihongo
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform/apps/nihongo
vercel --prod --yes
```

---

### Option 3: Connect GitLab for Auto-Deploy

**1. Go to Project Settings:**
- LedgerLens: https://vercel.com/jorelfujis-projects/osaka-ledgerlens/settings
- Nihongo: https://vercel.com/jorelfujis-projects/nihongo/settings

**2. Click "Git" in sidebar**

**3. Connect GitLab Repository:**
- Click **Connect Git Repository**
- Select **GitLab**
- Authorize Vercel to access your GitLab account
- Select repo: `osaka-oaks-team/osaka-oaks-platform`
- Branch: `2026-07-22-lu53` (or `main` for production)

**4. Configure Root Directory:**

For **LedgerLens:**
- Settings → General
- **Root Directory:** `apps/ledgerlens`
- Click **Save**

For **Nihongo:**
- Settings → General
- **Root Directory:** `apps/nihongo`
- Click **Save**

**5. Deploy:**
Once connected, every push to GitLab will auto-deploy!

---

## 🔍 Verify the Fix

### Check package.json

Both apps now have:
```json
{
  "packageManager": "pnpm@9.4.0"
}
```

### Check vercel.json

Both apps now have:
```json
{
  "installCommand": "pnpm install",
  "buildCommand": "cd ../.. && pnpm --filter @platform/[app-name] build"
}
```

### Check .npmrc

Both apps have `.npmrc` files created.

---

## 📊 Expected Build Output

After fixing, you should see:

```
✓ Installing dependencies...
  pnpm install
✓ Building...
  cd ../.. && pnpm --filter @platform/ledgerlens build
✓ Compiled successfully
✓ 13 routes optimized
✓ Build completed
```

---

## ⚠️ If Build Still Fails

### Issue: "Cannot find workspace"

**Fix:** Update vercel.json to run from root:
```json
{
  "installCommand": "cd ../.. && pnpm install",
  "buildCommand": "cd ../.. && pnpm --filter @platform/ledgerlens build"
}
```

### Issue: "Module not found"

**Fix:** Make sure all workspace dependencies are in root:
```bash
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform
pnpm install
git add pnpm-lock.yaml
git commit -m "Update pnpm lockfile"
git push origin 2026-07-22-lu53
git push github 2026-07-22-lu53
```

### Issue: "Root Directory setting"

**Fix in Vercel Dashboard:**
1. Project Settings → General
2. **Root Directory:** `apps/ledgerlens` (or `apps/nihongo`)
3. **Framework Preset:** Next.js
4. Click Save

---

## 🎯 Recommended Configuration

### For Both Projects:

**In Vercel Dashboard → Settings → General:**

| Setting | LedgerLens | Nihongo |
|---------|-----------|---------|
| **Root Directory** | `apps/ledgerlens` | `apps/nihongo` |
| **Framework** | Next.js | Next.js |
| **Build Command** | (use vercel.json) | (use vercel.json) |
| **Install Command** | (use vercel.json) | (use vercel.json) |
| **Output Directory** | `.next` | `.next` |
| **Node.js Version** | 20.x | 20.x |

**Environment Variables (if needed):**
- `NODE_ENV=production`
- `PNPM_VERSION=9.4.0`

---

## 🔗 GitLab Integration Setup

### Connect Repository

1. **Go to Vercel Dashboard:**
   - https://vercel.com/jorelfujis-projects/osaka-ledgerlens/settings/git
   - https://vercel.com/jorelfujis-projects/nihongo/settings/git

2. **Click "Connect Git Repository"**

3. **Select GitLab:**
   - Repository: `osaka-oaks-team/osaka-oaks-platform`
   - Branch: `2026-07-22-lu53` (or `main`)

4. **Set Production Branch:**
   - Settings → Git → Production Branch
   - Set to: `main` (when you merge feature branch)

### Auto-Deploy Configuration

After connecting:
- ✅ Push to `main` → Production deployment
- ✅ Push to feature branch → Preview deployment
- ✅ Pull/Merge Request → Preview URL in comments

---

## ✅ Success Indicators

After successful deployment, you'll see:

**In Vercel Logs:**
```
✓ Installing dependencies...
  pnpm install
✓ Building...
  cd ../.. && pnpm --filter @platform/ledgerlens build
✓ Compiled successfully
✓ Linting and checking validity of types
✓ Collecting page data
✓ Generating static pages (13/13)
✓ Finalizing page optimization
✓ Build Completed in 45s
```

**Live URLs:**
- LedgerLens: `https://osaka-ledgerlens.vercel.app`
- Nihongo: `https://nihongo.vercel.app`

---

## 📚 Files Changed

| File | Change | Purpose |
|------|--------|---------|
| `apps/ledgerlens/package.json` | Added `packageManager` | Tell Vercel to use pnpm |
| `apps/nihongo/package.json` | Added `packageManager` | Tell Vercel to use pnpm |
| `apps/ledgerlens/vercel.json` | Updated install command | Use pnpm explicitly |
| `apps/nihongo/vercel.json` | Updated install command | Use pnpm explicitly |
| `apps/ledgerlens/.npmrc` | Created | pnpm configuration |
| `apps/nihongo/.npmrc` | Created | pnpm configuration |

---

## 🎉 Quick Deploy Now

```bash
# Pull latest changes (already pushed)
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform
git pull origin 2026-07-22-lu53

# Redeploy LedgerLens
cd apps/ledgerlens
vercel --prod --yes

# Redeploy Nihongo
cd ../nihongo
vercel --prod --yes
```

---

## 🔧 Troubleshooting

### Check Build Logs

View detailed logs in:
- Dashboard: https://vercel.com/jorelfujis-projects/osaka-ledgerlens/deployments
- CLI: `vercel logs [deployment-url]`

### Test Locally First

```bash
# Test the build locally with pnpm
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform
pnpm install
pnpm --filter @platform/ledgerlens build
pnpm --filter @platform/nihongo build
```

### Clear Build Cache

In Vercel Dashboard:
1. Settings → Functions
2. Click **Clear Build Cache**
3. Redeploy

---

## 📞 Support

**Current Status:**
- ✅ Code fixed and pushed
- ⏳ Awaiting redeploy in Vercel

**Next Action:**
- Redeploy via Dashboard or CLI (see Option 1 or 2 above)

**Your Latest Commit:**
- `e718299` - "fix(vercel): configure pnpm package manager for monorepo deployment"

---

**Ready to redeploy! The pnpm configuration is now correct. 🚀**
