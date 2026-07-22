# LedgerLens Deployment Guide

Complete guide for deploying LedgerLens to Vercel and Firebase using CLI.

---

## ✅ Build Status

**Local Build:** ✅ Successful

```
Route (app)                              Size     First Load JS
┌ ○ /                                    2.08 kB         135 kB
├ ○ /dashboard                           2.15 kB         135 kB
├ ○ /forecast                            2.15 kB         135 kB
├ ○ /settings                            2.15 kB         135 kB
├ ○ /transactions                        2.15 kB         135 kB
├ ○ /transactions/new                    2.15 kB         135 kB
└ ○ /workspace/*                         Various         87-91 kB
```

---

## 🚀 Deployment Option 1: Vercel CLI

### Prerequisites

```bash
# Install Vercel CLI globally
npm i -g vercel

# Login to Vercel
vercel login
```

### Method A: Deploy from App Directory (Recommended)

Since this is a monorepo, you need to configure the **Root Directory** in Vercel Dashboard first:

1. **Create Project on Vercel Dashboard:**
   - Go to https://vercel.com
   - Click "Add New" → "Project"
   - Import your GitHub repository
   - **Set Root Directory:** `apps/ledgerlens`
   - **Framework Preset:** Next.js
   - Click "Deploy"

2. **Link Local Project:**
```bash
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform/apps/ledgerlens

# Link to existing project
vercel link

# Deploy to production
vercel --prod
```

### Method B: Deploy from Monorepo Root

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform

# Create vercel.json at root
cat > vercel.json << 'EOF'
{
  "version": 2,
  "builds": [
    {
      "src": "apps/ledgerlens/package.json",
      "use": "@vercel/next",
      "config": {
        "zeroConfig": true
      }
    }
  ],
  "routes": [
    {
      "src": "/(.*)",
      "dest": "apps/ledgerlens/$1"
    }
  ]
}
EOF

# Deploy
vercel --prod
```

### Method C: Use Turborepo Integration

```bash
# Install turbo globally
npm i -g turbo

# Deploy with turbo
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform
vercel --prod
```

---

## 🔥 Deployment Option 2: Firebase CLI

### Prerequisites

```bash
# Install Firebase CLI globally
npm install -g firebase-tools

# Login to Firebase
firebase login

# Initialize project (if not done)
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform/apps/ledgerlens
firebase init
```

### Step 1: Create Firebase Project

```bash
# Create new Firebase project
firebase projects:create osaka-oaks-ledgerlens --display-name "LedgerLens"

# Select the project
firebase use osaka-oaks-ledgerlens
```

Or use existing project:

```bash
# Use nihongo-quest project
firebase use nihongo-quest-40b71
```

### Step 2: Create firebase.json

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform/apps/ledgerlens

cat > firebase.json << 'EOF'
{
  "hosting": {
    "site": "ledgerlens",
    "public": ".next",
    "ignore": [
      "firebase.json",
      "**/.*",
      "**/node_modules/**"
    ],
    "rewrites": [
      {
        "source": "**",
        "destination": "/index.html"
      }
    ],
    "headers": [
      {
        "source": "**/*.@(jpg|jpeg|gif|png|svg|webp|js|css)",
        "headers": [
          {
            "key": "Cache-Control",
            "value": "max-age=31536000"
          }
        ]
      }
    ]
  }
}
EOF
```

### Step 3: Build & Deploy

```bash
# Build the app
pnpm build

# Deploy to Firebase
firebase deploy --only hosting
```

### Firebase Hosting with Cloud Functions (Advanced)

For serverless functions:

```bash
cat > firebase.json << 'EOF'
{
  "hosting": {
    "site": "ledgerlens",
    "public": "out",
    "ignore": ["firebase.json", "**/.*", "**/node_modules/**"],
    "rewrites": [
      {
        "source": "**",
        "function": "nextjsFunc"
      }
    ]
  },
  "functions": {
    "source": "."
  }
}
EOF

# Export static site
pnpm build
pnpm next export

# Deploy
firebase deploy
```

---

## 📦 Pre-Deployment Checklist

✅ Dependencies installed
```bash
pnpm install
```

✅ Build succeeds locally
```bash
pnpm build
# Should complete without errors
```

✅ Environment variables set
```bash
# Create .env.local (if needed)
NEXT_PUBLIC_API_URL=https://api.example.com
```

✅ vercel.json configured (for Vercel)
```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "framework": "nextjs"
}
```

✅ firebase.json configured (for Firebase)

---

## 🔧 Common Issues & Solutions

### Issue 1: "No Next.js version detected" (Vercel)

**Solution:** Set Root Directory in Vercel Dashboard

1. Go to Project Settings
2. Navigate to "General"
3. Set **Root Directory:** `apps/ledgerlens`
4. Save and redeploy

### Issue 2: Monorepo Build Fails

**Solution:** Deploy from app directory, not monorepo root

```bash
# Wrong (from monorepo root)
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform
vercel deploy

# Correct (from app directory)
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform/apps/ledgerlens
vercel deploy
```

### Issue 3: Missing Dependencies

**Solution:** Ensure all peer dependencies installed

```bash
pnpm add next-themes lucide-react clsx tailwind-merge class-variance-authority @radix-ui/react-slot @radix-ui/react-dropdown-menu
```

### Issue 4: TypeScript Errors During Build

**Solution:** Fix type errors or disable strict checking

```bash
# Option 1: Fix errors (recommended)
# Check errors with:
pnpm type-check

# Option 2: Disable type checking (not recommended)
# In next.config.js:
typescript: {
  ignoreBuildErrors: true,
}
```

---

## 🌐 Environment Variables

### For Production Deployment

Create `.env.production` or set in hosting platform:

```bash
# API URLs
NEXT_PUBLIC_API_URL=https://api.osaka-oaks.com

# Profile Service
NEXT_PUBLIC_PROFILE_SERVICE_URL=https://profile.osaka-oaks.com

# VA API
NEXT_PUBLIC_VA_API_URL=https://sandbox-api.va.gov

# Authentication
NEXT_PUBLIC_LOGIN_GOV_CLIENT_ID=your_client_id
NEXT_PUBLIC_ID_ME_CLIENT_ID=your_client_id

# Firebase (if using)
NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key
NEXT_PUBLIC_FIREBASE_PROJECT_ID=osaka-oaks-ledgerlens
```

### Set in Vercel Dashboard:
- Go to Project Settings → Environment Variables
- Add each variable with production scope

### Set in Firebase:
```bash
firebase functions:config:set api.url="https://api.example.com"
```

---

## 📊 Deployment Scripts

Add to `package.json`:

```json
{
  "scripts": {
    "dev": "next dev -p 3001",
    "build": "next build",
    "start": "next start -p 3001",
    "lint": "next lint",
    "type-check": "tsc --noEmit",
    "deploy:vercel": "vercel --prod",
    "deploy:firebase": "pnpm build && firebase deploy --only hosting",
    "deploy:all": "npm run deploy:vercel && npm run deploy:firebase"
  }
}
```

---

## 🎯 Quick Deploy Commands

### Vercel (After Dashboard Setup)

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform/apps/ledgerlens

# Preview deployment
vercel

# Production deployment
vercel --prod
```

### Firebase

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform/apps/ledgerlens

# Build
pnpm build

# Deploy
firebase deploy --only hosting

# Or use script
pnpm deploy:firebase
```

---

## 📝 Recommended Workflow

### For Development

```bash
# 1. Make changes
# 2. Test locally
pnpm dev

# 3. Build locally
pnpm build

# 4. Preview deployment (Vercel)
vercel

# 5. Check preview URL and test

# 6. Deploy to production
vercel --prod
```

### For Production

```bash
# 1. Ensure all tests pass
pnpm test

# 2. Type check
pnpm type-check

# 3. Build
pnpm build

# 4. Deploy to both platforms
pnpm deploy:vercel
pnpm deploy:firebase
```

---

## 🔗 Deployment URLs

After successful deployment, your app will be available at:

### Vercel
- **Production:** https://osaka-ledgerlens.vercel.app
- **Preview:** https://osaka-ledgerlens-[hash].vercel.app

### Firebase
- **Production:** https://ledgerlens.web.app
- **Custom Domain:** https://ledgerlens.osaka-oaks.com (if configured)

---

## 🎉 Post-Deployment

### Verify Deployment

```bash
# Test production URL
curl -I https://osaka-ledgerlens.vercel.app
curl -I https://ledgerlens.web.app

# Check all routes
curl https://osaka-ledgerlens.vercel.app/dashboard
curl https://osaka-ledgerlens.vercel.app/transactions
```

### Monitor Performance

- **Vercel:** https://vercel.com/dashboard → Analytics
- **Firebase:** https://console.firebase.google.com → Hosting → Usage

### Setup Custom Domain

**Vercel:**
1. Go to Project Settings → Domains
2. Add your domain (e.g., `ledgerlens.osaka-oaks.com`)
3. Configure DNS records as shown

**Firebase:**
```bash
firebase hosting:channel:deploy production --site ledgerlens
```

---

## ✅ Summary

**Build:** ✅ Successful (135 KB First Load JS)
**Routes:** ✅ All 13 routes optimized
**TypeScript:** ✅ All types valid
**Tailwind:** ✅ Configured with dark mode
**Components:** ✅ shadcn/ui integrated

**Ready to deploy to:**
- ✅ Vercel (via Dashboard + CLI)
- ✅ Firebase Hosting

**Next Steps:**
1. Set up Vercel project in dashboard with Root Directory = `apps/ledgerlens`
2. Run `vercel --prod` from app directory
3. Or create Firebase project and run `firebase deploy`

Your LedgerLens app is production-ready! 🚀
