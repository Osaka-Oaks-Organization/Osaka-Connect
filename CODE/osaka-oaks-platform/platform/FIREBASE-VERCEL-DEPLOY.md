# Firebase & Vercel Deployment Guide

Complete guide to deploy all apps to Firebase Hosting and Vercel.

---

## 🎯 Deployment Strategy

| App | Platform | URL Pattern | Best For |
|-----|----------|-------------|----------|
| **Nihongo** | Firebase | nihongo-osaka-oaks.web.app | LINE LIFF integration |
| **LedgerLens** | Vercel/Firebase | ledgerlens.vercel.app | Fast global CDN |
| **Veterans** | Vercel | veterans.vercel.app | Serverless functions |
| **VC-Staff** | Vercel | vcstaff.vercel.app | Okta integration |
| **WWW** | Vercel | www.vercel.app | Marketing site |
| **Profile Service** | Railway | profile.up.railway.app | Backend API + DB |

---

## Part 1: Firebase Deployment

### Prerequisites

```bash
# Install Firebase CLI
npm install -g firebase-tools

# Login
firebase login

# Initialize (already done - config exists)
```

### Step 1: Build Apps for Firebase

```bash
# Build all apps with static export
cd apps/nihongo
pnpm build
pnpm export  # Creates /out directory

cd ../ledgerlens
pnpm build
pnpm export

cd ../veterans
pnpm build
pnpm export

cd ../vc-staff
pnpm build
pnpm export

cd ../www
pnpm build
pnpm export
```

### Step 2: Set Firebase Targets

```bash
# From platform root
firebase target:apply hosting nihongo nihongo-osaka-oaks
firebase target:apply hosting ledgerlens ledgerlens-osaka-oaks
firebase target:apply hosting veterans veterans-osaka-oaks
firebase target:apply hosting vcstaff vcstaff-osaka-oaks
firebase target:apply hosting www osaka-oaks-www
```

### Step 3: Deploy Individual Apps

```bash
# Deploy Nihongo only
firebase deploy --only hosting:nihongo

# Deploy LedgerLens only
firebase deploy --only hosting:ledgerlens

# Deploy Veterans only
firebase deploy --only hosting:veterans

# Deploy VC-Staff only
firebase deploy --only hosting:vcstaff

# Deploy WWW only
firebase deploy --only hosting:www

# Deploy ALL at once
firebase deploy --only hosting
```

### Step 4: Verify Deployments

```bash
# URLs will be:
# https://nihongo-osaka-oaks.web.app
# https://ledgerlens-osaka-oaks.web.app
# https://veterans-osaka-oaks.web.app
# https://vcstaff-osaka-oaks.web.app
# https://osaka-oaks-www.web.app
```

---

## Part 2: Vercel Deployment

### Prerequisites

```bash
# Install Vercel CLI
npm install -g vercel

# Login
vercel login
```

### Step 1: Deploy Nihongo to Vercel

```bash
cd apps/nihongo

# First deployment (creates project)
vercel

# Answer prompts:
# Set up? Yes
# Project name? nihongo-quest
# Directory? ./
# Override settings? No

# Deploy to production
vercel --prod

# Add environment variables
vercel env add NEXT_PUBLIC_PROFILE_SERVICE_URL production
# Paste: https://osaka-oaks-profile.up.railway.app

vercel env add NEXT_PUBLIC_LIFF_ID production
# Paste: 2010571572-kPBeDcIs

# Redeploy with env vars
vercel --prod
```

### Step 2: Deploy LedgerLens to Vercel

```bash
cd ../ledgerlens
vercel --prod

# Add environment variables
vercel env add NEXT_PUBLIC_PROFILE_SERVICE_URL production
vercel env add NEXT_PUBLIC_ADOBE_PDF_CLIENT_ID production
# Paste: 748457f481b44f6b94ebb44b53eee415

vercel env add VA_BENEFITS_CLAIMS_CLIENT_ID production
vercel env add VA_BENEFITS_CLAIMS_CLIENT_SECRET production

vercel --prod
```

### Step 3: Deploy Veterans to Vercel

```bash
cd ../veterans
vercel --prod

# Add environment variables
vercel env add NEXT_PUBLIC_PROFILE_SERVICE_URL production
vercel env add VA_APPEALS_STATUS_CLIENT_ID production
vercel env add VA_APPEALS_STATUS_CLIENT_SECRET production

vercel --prod
```

### Step 4: Deploy VC-Staff to Vercel

```bash
cd ../vc-staff
vercel --prod

# Add environment variables
vercel env add NEXT_PUBLIC_PROFILE_SERVICE_URL production
vercel env add NEXT_PUBLIC_OKTA_DOMAIN production
vercel env add NEXT_PUBLIC_OKTA_CLIENT_ID production

vercel --prod
```

### Step 5: Deploy WWW to Vercel

```bash
cd ../www
vercel --prod
```

---

## Part 3: Mixed Deployment (Recommended)

Use Firebase for apps needing Firebase features, Vercel for everything else.

### Nihongo → Firebase (LINE LIFF)

```bash
cd apps/nihongo
pnpm build
firebase deploy --only hosting:nihongo
```

**Why Firebase?**
- LIFF integration works better
- Firebase Auth if needed
- Firestore for real-time data

### LedgerLens, Veterans, VC-Staff, WWW → Vercel

```bash
# Deploy all to Vercel
cd apps/ledgerlens && vercel --prod
cd ../veterans && vercel --prod
cd ../vc-staff && vercel --prod
cd ../www && vercel --prod
```

**Why Vercel?**
- Faster global CDN
- Better Next.js optimization
- Serverless API routes
- Automatic HTTPS
- Preview deployments

---

## Part 4: Environment Variables

### Firebase (via Hosting Config)

Firebase uses build-time env vars. Set in `.env.production`:

```bash
# apps/nihongo/.env.production
NEXT_PUBLIC_PROFILE_SERVICE_URL=https://osaka-oaks-profile.up.railway.app
NEXT_PUBLIC_LIFF_ID=2010571572-kPBeDcIs
NEXT_PUBLIC_LINE_CHANNEL_ID=2010571572
```

### Vercel (via Dashboard or CLI)

```bash
# For each app
vercel env add NEXT_PUBLIC_PROFILE_SERVICE_URL production
vercel env add NEXT_PUBLIC_LIFF_ID production  # Nihongo only
vercel env add NEXT_PUBLIC_ADOBE_PDF_CLIENT_ID production  # LedgerLens only
```

---

## Part 5: Custom Domains

### Firebase Custom Domains

1. Go to Firebase Console → Hosting
2. Click "Add custom domain"
3. Enter domain: `nihongo.osakaoaks.com`
4. Verify ownership (DNS TXT record)
5. Add DNS A records from Firebase

### Vercel Custom Domains

1. Go to Vercel Dashboard → Project → Settings → Domains
2. Add domain: `ledgerlens.osakaoaks.com`
3. Add DNS records:
   ```
   Type: CNAME
   Name: ledgerlens
   Value: cname.vercel-dns.com
   ```

---

## Part 6: Deployment Scripts

### Add to package.json (Platform Root)

```json
{
  "scripts": {
    "deploy:firebase": "firebase deploy --only hosting",
    "deploy:firebase:nihongo": "firebase deploy --only hosting:nihongo",
    "deploy:vercel:all": "cd apps/ledgerlens && vercel --prod && cd ../veterans && vercel --prod && cd ../vc-staff && vercel --prod && cd ../www && vercel --prod",
    "build:all": "pnpm --filter ./apps/* build"
  }
}
```

### Quick Deploy Commands

```bash
# Build everything
pnpm build:all

# Deploy all to Firebase
pnpm deploy:firebase

# Deploy Nihongo only
pnpm deploy:firebase:nihongo

# Deploy all to Vercel
pnpm deploy:vercel:all
```

---

## Part 7: CI/CD with GitHub Actions

### Create `.github/workflows/deploy.yml`

```yaml
name: Deploy to Firebase & Vercel

on:
  push:
    branches: [main]

jobs:
  deploy-firebase:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: pnpm/action-setup@v2
      - uses: actions/setup-node@v3
        with:
          node-version: 20
          cache: 'pnpm'
      
      - run: pnpm install
      - run: pnpm build --filter @platform/nihongo
      
      - uses: FirebaseExtended/action-hosting-deploy@v0
        with:
          repoToken: '${{ secrets.GITHUB_TOKEN }}'
          firebaseServiceAccount: '${{ secrets.FIREBASE_SERVICE_ACCOUNT }}'
          channelId: live
          projectId: osaka-oaks-platform
          target: nihongo

  deploy-vercel:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: pnpm/action-setup@v2
      - uses: actions/setup-node@v3
        with:
          node-version: 20
          cache: 'pnpm'
      
      - run: pnpm install
      - run: pnpm build --filter @platform/ledgerlens
      
      - uses: amondnet/vercel-action@v25
        with:
          vercel-token: ${{ secrets.VERCEL_TOKEN }}
          vercel-org-id: ${{ secrets.VERCEL_ORG_ID }}
          vercel-project-id: ${{ secrets.VERCEL_PROJECT_ID }}
          vercel-args: '--prod'
          working-directory: ./apps/ledgerlens
```

---

## Part 8: Monitoring & Analytics

### Firebase Analytics

```bash
# Enable analytics in Firebase Console
firebase analytics:enable

# Add to apps/nihongo/pages/_app.tsx
import { analytics } from '../lib/firebase';

useEffect(() => {
  analytics.logEvent('page_view', {
    page_path: window.location.pathname,
  });
}, []);
```

### Vercel Analytics

```bash
# Install Vercel Analytics
cd apps/ledgerlens
pnpm add @vercel/analytics

# Add to pages/_app.tsx
import { Analytics } from '@vercel/analytics/react';

export default function App({ Component, pageProps }) {
  return (
    <>
      <Component {...pageProps} />
      <Analytics />
    </>
  );
}
```

---

## Part 9: Rollback Procedures

### Firebase Rollback

```bash
# List deployments
firebase hosting:channel:list

# View release history
firebase hosting:sites:get nihongo-osaka-oaks

# Rollback to previous version (manual in console)
# Firebase Console → Hosting → Release history → Rollback
```

### Vercel Rollback

```bash
# List deployments
vercel ls

# Promote a previous deployment
vercel promote <deployment-url>

# Or rollback in dashboard
# Vercel Dashboard → Deployments → Promote to Production
```

---

## Part 10: Cost Optimization

### Firebase Free Tier (Spark Plan)

- ✅ 10GB storage
- ✅ 360MB/day database
- ✅ 10GB/month hosting bandwidth
- ✅ 125K function invocations/month

**Upgrade trigger**: > 10GB bandwidth or > 125K functions/month

### Vercel Free Tier (Hobby)

- ✅ Unlimited deployments
- ✅ 100GB bandwidth/month
- ✅ Serverless functions
- ✅ Automatic SSL
- ❌ No team features

**Upgrade trigger**: Need team collaboration or > 100GB bandwidth

### Recommendation

- **Nihongo** → Firebase (uses LIFF, Firestore)
- **Others** → Vercel (better performance, more bandwidth)
- **Total cost**: $0/month under free tiers

---

## Quick Reference

```bash
# Firebase
firebase deploy --only hosting:nihongo     # Deploy Nihongo
firebase hosting:channel:list              # List channels
firebase serve --only hosting:nihongo      # Test locally

# Vercel
vercel --prod                              # Deploy to production
vercel logs                                # View logs
vercel env ls                              # List env vars
vercel domains ls                          # List domains

# Build
pnpm build --filter @platform/nihongo      # Build single app
pnpm run build                             # Build all apps

# Test
firebase emulators:start                   # Test Firebase locally
vercel dev                                 # Test Vercel locally
```

---

## Deployment Checklist

### Before First Deploy

- [ ] All apps build successfully (`pnpm run build`)
- [ ] Environment variables documented
- [ ] Firebase project created
- [ ] Vercel account created
- [ ] Custom domains purchased (if needed)

### Firebase Deployment

- [ ] Firebase CLI installed
- [ ] Logged in (`firebase login`)
- [ ] Targets configured
- [ ] Apps built with `next export`
- [ ] Deployed (`firebase deploy`)
- [ ] URLs verified

### Vercel Deployment

- [ ] Vercel CLI installed
- [ ] Logged in (`vercel login`)
- [ ] Environment variables set
- [ ] Apps deployed (`vercel --prod`)
- [ ] URLs verified

### Post-Deployment

- [ ] DNS records updated
- [ ] Custom domains working
- [ ] SSL certificates valid
- [ ] Analytics configured
- [ ] Monitoring set up
- [ ] CI/CD pipeline working

---

**Your apps are ready to deploy to Firebase and Vercel!** 🚀

Choose Firebase for Nihongo (LIFF integration) and Vercel for everything else (better performance).
