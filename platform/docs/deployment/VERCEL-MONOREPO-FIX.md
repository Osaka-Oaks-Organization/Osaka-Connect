# Fix Vercel Deployment for Monorepo

## ❌ Current Error
```
Error: No Next.js version detected. Make sure your package.json has "next" in either "dependencies" or "devDependencies"
```

This happens because Vercel doesn't know where to find the app in the monorepo.

---

## ✅ Solution 1: Configure Root Directory in Vercel Dashboard

### Step 1: Go to Project Settings

1. Visit https://vercel.com/jorelfujis-projects/ledgerlens
2. Click **Settings** tab
3. Scroll to **Root Directory** section

### Step 2: Set Root Directory

- **Root Directory**: `apps/ledgerlens`
- Click **Save**

### Step 3: Redeploy

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform/apps/ledgerlens
vercel --prod
```

**This should work!** ✅

---

## ✅ Solution 2: Deploy from Monorepo Root

### Create Root vercel.json

Create `/platform/vercel.json`:

```json
{
  "version": 2,
  "builds": [
    {
      "src": "apps/ledgerlens/package.json",
      "use": "@vercel/next",
      "config": {
        "buildCommand": "cd ../.. && pnpm install && pnpm --filter @platform/ledgerlens build",
        "installCommand": "pnpm install"
      }
    }
  ]
}
```

### Deploy from Root

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform
vercel --prod
```

---

## ✅ Solution 3: Use Vercel's Turborepo Support

Vercel has built-in support for Turborepo monorepos.

### Step 1: Install Turbo Globally

```bash
npm install -g turbo
```

### Step 2: Update Root package.json

Add to `/platform/package.json`:

```json
{
  "scripts": {
    "build": "turbo run build",
    "dev": "turbo run dev"
  }
}
```

### Step 3: Deploy with Turbo

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform
vercel --prod
```

When prompted:
- **Which scope?** Select your account
- **Link to existing project?** Yes → ledgerlens
- **Override settings?** Yes
  - **Root Directory:** Leave blank or set to `.`
  - **Build Command:** `turbo run build --filter=@platform/ledgerlens`
  - **Output Directory:** `apps/ledgerlens/.next`

---

## 🚀 Quick Fix Commands

### Option A: Via Vercel Dashboard (Easiest)

1. Go to https://vercel.com/jorelfujis-projects/ledgerlens/settings
2. Set **Root Directory** to `apps/ledgerlens`
3. Run:
   ```bash
   cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform/apps/ledgerlens
   vercel --prod
   ```

### Option B: Use Vercel Link with Config

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform

# Unlink existing project
cd apps/ledgerlens
vercel unlink

# Link with proper settings
vercel link

# When prompted:
# Set up: Yes
# Scope: jorelfujis-projects
# Link to existing: Yes → ledgerlens
# Root directory: apps/ledgerlens ✅

# Deploy
vercel --prod
```

---

## 📊 Verification

After fixing, you should see:

```bash
✅ Build Completed
✅ Production: https://ledgerlens.vercel.app
```

---

## 🔍 Check Current Settings

```bash
# View current Vercel project config
cat .vercel/project.json

# Expected output should show:
# "settings": {
#   "rootDirectory": "apps/ledgerlens"
# }
```

---

## 💡 Why This Happens

In a monorepo:
- Package.json with Next.js is at `/platform/apps/ledgerlens/package.json`
- Vercel looks at project root by default
- Without Root Directory set, it can't find Next.js

**The fix:** Tell Vercel where to find your app! 🎯

---

## 🎉 After Successful Deployment

Your app will be live at:
```
https://ledgerlens.vercel.app
or
https://ledgerlens-[hash].vercel.app
```

Add environment variables:
```bash
vercel env add NEXT_PUBLIC_ADOBE_PDF_CLIENT_ID production
vercel env add NEXT_PUBLIC_PROFILE_SERVICE_URL production
```

Then redeploy:
```bash
vercel --prod
```
