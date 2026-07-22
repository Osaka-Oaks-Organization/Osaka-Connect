# Vercel + GitLab Integration Setup

## ✅ Current Status

- ✅ Vercel CLI authenticated
- ✅ Project linked: `jorelfujis-projects/nihongo`
- ⏳ GitLab integration needed
- ⏳ Monorepo configuration needed

---

## 🔗 Connect GitLab Repository

### Method 1: Via Vercel Dashboard (Recommended)

**Step 1: Go to Project Settings**
1. Visit: https://vercel.com/jorelfujis-projects/nihongo
2. Click **Settings** tab
3. Click **Git** in sidebar

**Step 2: Connect GitLab**
1. Click **Connect Git Repository**
2. Select **GitLab**
3. If not connected, click **Connect GitLab Account**
4. Authorize Vercel to access GitLab
5. Select repository: `osaka-oaks-team/osaka-oaks-platform`
6. Click **Connect**

**Step 3: Configure Monorepo Settings**
1. In **Settings** → **General**
2. Set **Root Directory:** `apps/nihongo`
3. **Framework Preset:** Next.js (auto-detected)
4. **Build Command:** `cd ../.. && pnpm --filter @platform/nihongo build`
5. **Install Command:** `cd ../.. && pnpm install --frozen-lockfile=false`
6. **Output Directory:** `.next` (leave default)
7. Click **Save**

**Step 4: Deploy**
1. Go to **Deployments** tab
2. Click **Deploy** (or push to GitLab to auto-deploy)

---

### Method 2: Via Vercel CLI

**Connect to GitLab:**
```bash
# From the project root
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform

# Link project with GitLab
vercel git connect
```

Follow prompts to:
1. Select **GitLab**
2. Select repository: `osaka-oaks-team/osaka-oaks-platform`
3. Select branch: `main` or `2026-07-22-lu53`

---

## 🎯 Deploy from Monorepo Root

Since you have a monorepo, deploy from the root with proper configuration:

```bash
# Go to monorepo root
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform

# Create vercel.json at root
cat > vercel.json << 'EOF'
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "version": 2,
  "builds": [
    {
      "src": "apps/nihongo/package.json",
      "use": "@vercel/next",
      "config": {
        "installCommand": "pnpm install --frozen-lockfile=false",
        "buildCommand": "cd apps/nihongo && pnpm build"
      }
    }
  ]
}
EOF

# Deploy
vercel --prod
```

---

## 🔧 Alternative: Deploy Each App Separately

### Create Vercel Project for Nihongo

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform/apps/nihongo

# Already linked, so just deploy with correct settings
vercel --prod
```

### Create Vercel Project for LedgerLens

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform/apps/ledgerlens

# Link to new project
vercel link

# Deploy
vercel --prod
```

---

## 📋 GitLab Integration Benefits

Once connected to GitLab:

✅ **Automatic Deployments**
- Every push to `main` → Production deployment
- Every push to feature branch → Preview deployment
- Every merge request → Preview URL

✅ **Environment Variables**
- Sync from GitLab CI/CD variables
- Manage in Vercel Dashboard

✅ **Deployment Status**
- Build status in GitLab MR
- Deployment previews in comments

---

## 🚀 Quick Deploy Command

For immediate deployment without GitLab integration:

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform/apps/nihongo

# Deploy with explicit monorepo settings
vercel --prod \
  --build-env PNPM_VERSION=8 \
  --yes
```

---

## 🔑 Environment Variables

Add these in Vercel Dashboard → Settings → Environment Variables:

```bash
# LINE Integration
LINE_CHANNEL_SECRET=your_channel_secret
LINE_CHANNEL_ACCESS_TOKEN=your_access_token
NEXT_PUBLIC_LIFF_ID=your_liff_id

# Database (if using)
DATABASE_URL=your_database_url

# Firebase (if using)
NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
```

---

## 🐛 Troubleshooting

### Error: "No Next.js version detected"

**Cause:** Vercel can't find `package.json` with Next.js dependency

**Fix 1: Update vercel.json**
```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "framework": "nextjs",
  "installCommand": "cd ../.. && pnpm install --frozen-lockfile=false",
  "buildCommand": "cd ../.. && pnpm --filter @platform/nihongo build",
  "outputDirectory": ".next"
}
```

**Fix 2: Set Root Directory in Dashboard**
1. Go to Project Settings
2. Set Root Directory: `apps/nihongo`
3. Redeploy

**Fix 3: Deploy from monorepo root**
```bash
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform
vercel --cwd apps/nihongo --prod
```

---

### Error: "Build failed"

**Check build logs:**
```bash
# View recent deployment logs
vercel logs [deployment-url]

# Or check in dashboard
# https://vercel.com/jorelfujis-projects/nihongo/deployments
```

**Common fixes:**
- Ensure all workspace dependencies are installed
- Check pnpm-workspace.yaml exists in root
- Verify package.json has all dependencies

---

## 📊 Current Configuration

**Repository:** 
- GitLab: `git@gitlab.com:osaka-oaks-team/osaka-oaks-platform.git`
- GitHub: `git@github-osaka-connect:Osaka-Oaks-Organization/Osaka-Connect.git`

**Project:**
- Name: `nihongo`
- Team: `jorelfujis-projects`
- Linked: ✅

**Structure:**
```
platform/
├── apps/
│   └── nihongo/          ← Deploy this
│       ├── package.json   (has next@^14.2.0)
│       ├── vercel.json    (monorepo config)
│       └── src/
├── pnpm-workspace.yaml
└── package.json
```

---

## ✅ Recommended Next Steps

### Option A: Dashboard Setup (Easiest)

1. Visit: https://vercel.com/jorelfujis-projects/nihongo/settings
2. Connect GitLab repository
3. Set Root Directory: `apps/nihongo`
4. Click Deploy

### Option B: CLI Deploy (Quick)

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform/apps/nihongo
vercel --prod --yes
```

If error persists, update `vercel.json`:
```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "framework": "nextjs",
  "buildCommand": "cd ../.. && pnpm install && pnpm --filter @platform/nihongo build"
}
```

### Option C: Import Fresh Project

1. Go to https://vercel.com/new
2. Click **Import Git Repository**
3. Select **GitLab**
4. Choose `osaka-oaks-team/osaka-oaks-platform`
5. Set Root Directory: `apps/nihongo`
6. Deploy

---

## 🎉 After Successful Deployment

You'll get:
- **Production URL:** `https://nihongo-[hash].vercel.app`
- **Custom Domain:** Can add in Settings → Domains
- **GitLab Integration:** Auto-deploy on push
- **Preview URLs:** For each branch/MR

**Test your deployment:**
```bash
# Visit production URL
open https://nihongo-[your-url].vercel.app

# Test API routes
curl https://nihongo-[your-url].vercel.app/api/line/webhook
```

---

## 📞 Support Links

- **Vercel Monorepos:** https://vercel.com/docs/monorepos
- **GitLab Integration:** https://vercel.com/docs/git/vercel-for-gitlab
- **Next.js on Vercel:** https://vercel.com/docs/frameworks/nextjs
- **Your Project:** https://vercel.com/jorelfujis-projects/nihongo
