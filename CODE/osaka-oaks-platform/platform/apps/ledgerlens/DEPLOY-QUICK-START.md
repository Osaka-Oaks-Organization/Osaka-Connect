# 🚀 Quick Deployment Guide

## ✅ Build Status: SUCCESS

Your app built successfully with **135 KB** First Load JS and **13 routes** optimized.

---

## 🎯 Deploy with CLI Commands

### Vercel Deployment

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform/apps/ledgerlens

# Option 1: Use npm script (recommended)
pnpm deploy:vercel

# Option 2: Use vercel CLI directly
vercel --prod

# Preview deployment (for testing)
pnpm deploy:vercel:preview
```

⚠️ **Important for Monorepo:**
Since this is inside a monorepo, you must configure Vercel Dashboard first:
1. Go to https://vercel.com
2. Create new project from GitHub
3. **Set Root Directory:** `apps/ledgerlens`
4. **Framework:** Next.js (auto-detected)
5. Deploy

After dashboard setup, use CLI commands above for subsequent deployments.

---

### Firebase Deployment

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform/apps/ledgerlens

# Step 1: Create or use Firebase project
firebase projects:create osaka-oaks-ledgerlens
# OR use existing:
firebase use nihongo-quest-40b71

# Step 2: Initialize Firebase (first time only)
firebase init hosting
# Select existing project
# Public directory: .next
# Single-page app: Yes
# GitHub deploys: No

# Step 3: Deploy
pnpm deploy:firebase

# OR manually:
pnpm build
firebase deploy --only hosting
```

---

## 📋 Available Scripts

```bash
# Development
pnpm dev                    # Start dev server on :3001

# Build & Test
pnpm build                  # Build for production
pnpm type-check            # Check TypeScript types
pnpm lint                  # Lint code

# Deployment
pnpm deploy:vercel         # Deploy to Vercel (production)
pnpm deploy:vercel:preview # Deploy preview to Vercel
pnpm deploy:firebase       # Build & deploy to Firebase
pnpm predeploy             # Run before deploy (type-check + build)
```

---

## 🌐 Your URLs (After Deployment)

### Vercel
- **Production:** https://osaka-ledgerlens.vercel.app
- **Preview:** Auto-generated on each `vercel` command

### Firebase
- **Default:** https://ledgerlens.web.app
- **Custom:** https://ledgerlens.firebaseapp.com

---

## ⚡ Quick Deploy Now

**Choose your platform and run:**

```bash
# Vercel (after dashboard setup)
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform/apps/ledgerlens && pnpm deploy:vercel

# Firebase (after firebase init)
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform/apps/ledgerlens && pnpm deploy:firebase
```

---

## 🔧 Troubleshooting

### Vercel: "No Next.js version detected"
**Fix:** Set Root Directory to `apps/ledgerlens` in Vercel Dashboard → Project Settings → General

### Firebase: "Project not found"
**Fix:** Run `firebase use [project-id]` or create new project with `firebase projects:create`

### Build fails with type errors
**Fix:** Run `pnpm type-check` to see errors, then fix them

---

## 📚 Full Documentation

See **DEPLOYMENT-GUIDE.md** for complete instructions, environment variables, and advanced configurations.

---

## ✨ You're Ready!

Your LedgerLens app is built and ready to deploy. Just pick your platform and run the commands above! 🎉
