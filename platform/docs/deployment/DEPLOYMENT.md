# Full Stack Deployment Guide - Vercel & Firebase

Complete guide to deploy the platform to Vercel (Next.js apps) and Firebase (Nihongo app with LINE integration).

## Architecture Overview

```
┌─────────────────────────────────────────────────────────┐
│                   Production Stack                      │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  Vercel (CDN + Serverless)                             │
│  ├─ ledgerlens.vercel.app                              │
│  ├─ veterans.vercel.app                                │
│  ├─ vc-staff.vercel.app                                │
│  └─ www.osakaoaks.com                                  │
│                                                         │
│  Firebase Hosting + LIFF                               │
│  └─ nihongo.web.app (LINE integration)                 │
│                                                         │
│  Profile Service (Standalone)                          │
│  └─ Railway/Render/Cloud Run → profile-api.com:3100   │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

## Prerequisites

### CLI Tools
```bash
# Vercel CLI
npm install -g vercel

# Firebase CLI
npm install -g firebase-tools

# LIFF CLI (LINE)
npm install -g @line/liff-cli

# Check installations
vercel --version
firebase --version
liff --version
```

### Accounts Required
- ✅ Vercel account (free tier available)
- ✅ Firebase project (free Spark plan)
- ✅ LINE Developers account
- ✅ Railway/Render account (for Profile Service)

---

## Part 1: Vercel Deployment

### Step 1: Setup Vercel Project

```bash
# From platform root
cd /path/to/platform

# Login to Vercel
vercel login

# Link project (first time)
vercel link
```

**Follow prompts:**
- Scope: Your account/team
- Link to existing project? **No**
- Project name: `osaka-oaks-platform`
- Directory: `./` (root)

### Step 2: Configure Environment Variables

#### Vercel Dashboard Method

1. Go to https://vercel.com/dashboard
2. Select project → Settings → Environment Variables
3. Add variables for each app:

**LedgerLens:**
```
PROFILE_SERVICE_URL=https://profile-api.yourdomain.com
VA_DIRECT_DEPOSIT_CLIENT_ID=0oa1cchupxufE0x2d2p8
VA_DIRECT_DEPOSIT_CLIENT_SECRET=your-secret
VA_LETTER_GENERATOR_CLIENT_ID=0oa1cchxu5anI3jiZ2p8
VA_LETTER_GENERATOR_CLIENT_SECRET=your-secret
VA_BENEFITS_CLAIMS_CLIENT_ID=0oa1bwz3t9qvqPRex2p8
VA_BENEFITS_CLAIMS_CLIENT_SECRET=your-secret
VA_API_BASE_URL=https://sandbox-api.va.gov
```

**VeteransConnect:**
```
PROFILE_SERVICE_URL=https://profile-api.yourdomain.com
VA_APPEALS_STATUS_CLIENT_ID=0oa1bwz8gishfdONX2p8
VA_APPEALS_STATUS_CLIENT_SECRET=your-secret
VA_SERVICE_HISTORY_CLIENT_ID=0oa1bwzms14Qmc1DT2p8
VA_SERVICE_HISTORY_CLIENT_SECRET=your-secret
VA_API_BASE_URL=https://sandbox-api.va.gov
```

**VC-Staff:**
```
PROFILE_SERVICE_URL=https://profile-api.yourdomain.com
NEXT_PUBLIC_OKTA_LOGIN_ENABLED=true
```

**Nihongo (Vercel fallback):**
```
PROFILE_SERVICE_URL=https://profile-api.yourdomain.com
NEXT_PUBLIC_LINE_LOGIN_ENABLED=true
```

#### CLI Method

```bash
# Add secrets
vercel env add PROFILE_SERVICE_URL
# Paste: https://profile-api.yourdomain.com

vercel env add VA_DIRECT_DEPOSIT_CLIENT_ID
# Paste: 0oa1cchupxufE0x2d2p8

# Repeat for all secrets
```

### Step 3: Deploy Apps to Vercel

#### Deploy All Apps

```bash
# From platform root
pnpm run build

# Deploy LedgerLens
cd apps/ledgerlens
vercel --prod

# Deploy VeteransConnect
cd ../veterans
vercel --prod

# Deploy VC-Staff
cd ../vc-staff
vercel --prod

# Deploy WWW
cd ../www
vercel --prod
```

#### Custom Domains (Optional)

```bash
# Add domain in Vercel dashboard or CLI
vercel domains add ledgerlens.osakaoaks.com
vercel domains add veterans.osakaoaks.com
vercel domains add staff.osakaoaks.com
vercel domains add www.osakaoaks.com
```

---

## Part 2: Firebase Deployment (Nihongo + LIFF)

### Step 1: Initialize Firebase

```bash
# Login to Firebase
firebase login

# Initialize project (from platform root)
firebase init

# Select:
# ✅ Hosting: Configure files for Firebase Hosting
# 
# Use existing project: osaka-oaks-platform (or create new)
# Public directory: apps/nihongo/.next
# Single-page app: Yes
# Automatic builds with GitHub: No (manual for now)
```

### Step 2: Configure Firebase Hosting

The `firebase.json` already exists. Verify configuration:

```json
{
  "hosting": {
    "site": "nihongo-osaka-oaks",
    "public": "apps/nihongo/.next",
    "rewrites": [
      {
        "source": "**",
        "destination": "/index.html"
      }
    ]
  }
}
```

### Step 3: Build for Firebase

```bash
# Build Nihongo app
cd apps/nihongo
pnpm build

# Export static build (if needed for Firebase)
pnpm export
```

### Step 4: Deploy to Firebase

```bash
# Deploy hosting
firebase deploy --only hosting:nihongo

# Output:
# ✔ Deploy complete!
# Hosting URL: https://nihongo-osaka-oaks.web.app
```

---

## Part 3: LIFF CLI Setup (LINE Integration)

### Step 1: Install LIFF CLI

```bash
npm install -g @line/liff-cli

# Verify
liff --version
```

### Step 2: Initialize LIFF Configuration

```bash
cd apps/nihongo

# Initialize
liff init

# Follow prompts:
# Channel ID: [from LINE Developers Console]
# Channel Secret: [from LINE Developers Console]
```

This creates `.liffrc` file:

```json
{
  "channelId": "1234567890",
  "liffId": "1234567890-abcdefgh"
}
```

### Step 3: Create LIFF App

```bash
# List existing LIFF apps
liff apps list

# Create new LIFF app
liff apps create \
  --name "Nihongo App" \
  --endpoint-url "https://nihongo-osaka-oaks.web.app" \
  --view-type full \
  --ble false \
  --qr-code false

# Output: LIFF ID created: 1234567890-abcdefgh
```

### Step 4: Update LIFF App Configuration

```bash
# Update endpoint URL after deployment
liff apps update \
  --liff-id 1234567890-abcdefgh \
  --endpoint-url "https://nihongo-osaka-oaks.web.app"

# Add scopes
liff apps update \
  --liff-id 1234567890-abcdefgh \
  --scope profile,openid,email

# Set as scanCode capable
liff apps update \
  --liff-id 1234567890-abcdefgh \
  --ble true
```

### Step 5: Integrate LIFF SDK in Nihongo

```typescript
// apps/nihongo/src/lib/liff.ts
import liff from '@line/liff';

const LIFF_ID = process.env.NEXT_PUBLIC_LIFF_ID || 'YOUR_LIFF_ID';

export async function initializeLiff() {
  try {
    await liff.init({ liffId: LIFF_ID });
    
    if (!liff.isLoggedIn()) {
      liff.login();
    }
    
    return true;
  } catch (error) {
    console.error('LIFF initialization failed', error);
    return false;
  }
}

export async function getLiffProfile() {
  if (!liff.isLoggedIn()) {
    throw new Error('Not logged in');
  }
  
  const profile = await liff.getProfile();
  return {
    userId: profile.userId,
    displayName: profile.displayName,
    pictureUrl: profile.pictureUrl,
    statusMessage: profile.statusMessage,
  };
}

export function liffLogout() {
  if (liff.isLoggedIn()) {
    liff.logout();
  }
}
```

### Step 6: Add LIFF to Nihongo Homepage

```tsx
// apps/nihongo/src/pages/index.tsx
import { useEffect, useState } from 'react';
import { initializeLiff, getLiffProfile } from '@/lib/liff';

export default function Home() {
  const [liffReady, setLiffReady] = useState(false);

  useEffect(() => {
    initializeLiff().then(ready => {
      setLiffReady(ready);
      if (ready) {
        getLiffProfile().then(profile => {
          console.log('LINE Profile:', profile);
        });
      }
    });
  }, []);

  return (
    <div>
      <h1>Nihongo App</h1>
      {liffReady ? (
        <p>LIFF ready! Logged in with LINE</p>
      ) : (
        <p>Initializing LINE login...</p>
      )}
    </div>
  );
}
```

---

## Part 4: Profile Service Deployment

Profile Service needs a separate hosting platform (not Vercel/Firebase).

### Option A: Railway

```bash
# Install Railway CLI
npm install -g @railway/cli

# Login
railway login

# Create project
railway init

# Link to profile service
cd services/profile

# Add environment variables
railway variables set DATABASE_URL="postgresql://..."
railway variables set LOGINGOV_CLIENT_ID="..."
railway variables set LINE_CHANNEL_ID="..."
railway variables set OKTA_CLIENT_ID="..."

# Deploy
railway up
```

### Option B: Render

1. Go to https://render.com
2. New → Web Service
3. Connect GitHub repo
4. Select `services/profile`
5. Build command: `pnpm install && pnpm build`
6. Start command: `pnpm start`
7. Add environment variables in dashboard

### Option C: Google Cloud Run

```bash
# Build container
cd services/profile
docker build -t gcr.io/PROJECT_ID/profile-service .

# Push to GCR
docker push gcr.io/PROJECT_ID/profile-service

# Deploy
gcloud run deploy profile-service \
  --image gcr.io/PROJECT_ID/profile-service \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated
```

---

## Testing Full Stack

### 1. Test Vercel Apps

```bash
# LedgerLens
curl https://ledgerlens.vercel.app/api/health

# VeteransConnect
curl https://veterans.vercel.app/api/health
```

### 2. Test Firebase + LIFF

1. Open LINE app on mobile
2. Navigate to https://nihongo-osaka-oaks.web.app
3. Should auto-login with LINE
4. Profile should appear

### 3. Test Profile Service

```bash
curl https://profile-api.yourdomain.com/health

# Should return:
# {"ok":true,"service":"profile"}
```

### 4. Test Full Auth Flow

1. **Nihongo (LINE)**
   - Open https://nihongo-osaka-oaks.web.app
   - Click "LINEでログイン"
   - Authorize → Redirects back with `person_id`

2. **VC-Staff (Okta)**
   - Open https://staff.vercel.app
   - Click "Sign in with Okta"
   - Enter credentials → Redirects with roles

3. **LedgerLens (Login.gov)**
   - Open https://ledgerlens.vercel.app
   - Click "Login with Login.gov"
   - IAL2 verification → Redirects with `person_id`

---

## Environment Variables Summary

### Profile Service
```bash
DATABASE_URL=postgresql://...
PORT=3100
LOGINGOV_ISSUER_URL=https://idp.int.identitysandbox.gov
LOGINGOV_CLIENT_ID=...
LOGINGOV_PRIVATE_KEY=...
LOGINGOV_REDIRECT_URI=https://profile-api.yourdomain.com/auth/login.gov/callback
LINE_CHANNEL_ID=...
LINE_CHANNEL_SECRET=...
LINE_REDIRECT_URI=https://profile-api.yourdomain.com/auth/line/callback
OKTA_DOMAIN=your-company-dev.okta.com
OKTA_CLIENT_ID=...
OKTA_CLIENT_SECRET=...
OKTA_REDIRECT_URI=https://profile-api.yourdomain.com/auth/okta/callback
```

### All Apps (Vercel/Firebase)
```bash
NEXT_PUBLIC_PROFILE_SERVICE_URL=https://profile-api.yourdomain.com
NEXT_PUBLIC_LIFF_ID=1234567890-abcdefgh (Nihongo only)
```

---

## Troubleshooting

### Vercel Build Fails
```bash
# Check build logs
vercel logs

# Test build locally
pnpm run build --filter=@platform/ledgerlens
```

### Firebase Deployment Fails
```bash
# Check Firebase status
firebase projects:list

# Re-init hosting
firebase init hosting

# Clear cache
firebase hosting:channel:delete preview-123
```

### LIFF Not Working
```bash
# Verify LIFF ID
liff apps list

# Check endpoint URL matches
liff apps update --liff-id <ID> --endpoint-url https://...

# Test in LINE Developers Console LIFF inspector
```

### Profile Service Connection Errors
```bash
# Check service is running
curl https://profile-api.yourdomain.com/health

# Check CORS settings
# Profile Service must allow origins:
# - https://ledgerlens.vercel.app
# - https://veterans.vercel.app
# - https://nihongo-osaka-oaks.web.app
```

---

## Production Checklist

- [ ] All environment variables configured
- [ ] Profile Service deployed and healthy
- [ ] Custom domains configured (optional)
- [ ] SSL certificates valid
- [ ] CORS origins whitelisted
- [ ] Rate limiting configured
- [ ] Error tracking enabled (Sentry/Datadog)
- [ ] Monitoring dashboards set up
- [ ] Backup strategy for Profile Service DB
- [ ] VA API production credentials obtained
- [ ] Login.gov production credentials obtained
- [ ] LINE channel verified
- [ ] Okta production tenant configured

---

## Useful Commands

```bash
# Vercel
vercel --prod                    # Deploy to production
vercel logs                      # View logs
vercel env ls                    # List environment variables
vercel domains ls                # List domains

# Firebase
firebase deploy --only hosting   # Deploy hosting only
firebase hosting:channel:list    # List preview channels
firebase emulators:start         # Run emulators locally

# LIFF CLI
liff apps list                   # List LIFF apps
liff apps describe --liff-id ID  # Show app details
liff apps update --liff-id ID    # Update configuration
liff apps delete --liff-id ID    # Delete LIFF app

# Railway
railway status                   # Check deployment status
railway logs                     # View logs
railway variables                # List variables
```

---

**Your full stack is now deployed! 🚀**

- Frontend apps on Vercel (or Firebase for Nihongo)
- Profile Service on Railway/Render/Cloud Run
- LINE integration via LIFF
- All connected to the same Profile Service for identity
