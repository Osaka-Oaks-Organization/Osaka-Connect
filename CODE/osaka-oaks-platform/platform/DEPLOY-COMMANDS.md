# One-Command Deployment Guide

Copy and paste these commands to deploy your full stack.

---

## 🎯 Prerequisites (One-Time Setup)

```bash
# Install CLIs
npm install -g vercel @railway/cli firebase-tools

# Login to services
vercel login
railway login
firebase login
```

---

## 🚀 Deploy Backend (Profile Service to Railway)

Railway provides **FREE** PostgreSQL + hosting.

```bash
# Navigate to Profile Service
cd services/profile

# Initialize Railway project (first time only)
railway init

# This will create a new project
# Select: "Create new project"
# Name: "osaka-oaks-profile"

# Railway will auto-provision PostgreSQL and set DATABASE_URL

# Set LINE environment variables
railway variables set LINE_CHANNEL_ID=2010571572
railway variables set LINE_CHANNEL_SECRET=2d265461f6cc848e53bcd21d19da3088
railway variables set LINE_REDIRECT_URI=https://osaka-oaks-profile.up.railway.app/auth/line/callback
railway variables set LINE_MESSAGING_CHANNEL_ID=2010571625
railway variables set LINE_MESSAGING_CHANNEL_SECRET=684ebed73410a89310e267b932d9f9dc
railway variables set LINE_MESSAGING_ACCESS_TOKEN=xX7M7ANrBuV01BID57NGiBfSaEuOCvTHi4Pa9pIDXbZNaZoyXTwZCtbyBJP1KgRjz4/Rm0eEQb6roRIwKOVTg4fXXH8y7/0XLngQbECpucstnjwemgMi6smPLWcG9LI2AAhrBUZlPBSgQf3kDBtxMAdB04t89/1O/w1cDnyilFU=
railway variables set PORT=3100

# Deploy
railway up

# Get your backend URL
railway domain
# Output: osaka-oaks-profile.up.railway.app

# Test it
curl https://osaka-oaks-profile.up.railway.app/health
```

---

## 🌐 Deploy Frontend (Nihongo to Vercel)

Vercel provides **FREE** hosting for Next.js apps.

```bash
# Navigate to Nihongo app
cd ../../apps/nihongo

# Deploy (first time creates project)
vercel --prod

# During setup, answer:
# Set up and deploy? Yes
# Which scope? Your account
# Link to existing project? No
# Project name? nihongo-quest
# Directory? ./
# Override settings? No

# After deployment, add environment variables
vercel env add NEXT_PUBLIC_PROFILE_SERVICE_URL
# Paste: https://osaka-oaks-profile.up.railway.app

vercel env add NEXT_PUBLIC_LIFF_ID
# Paste: 2010571572-NUrGLNO3

vercel env add NEXT_PUBLIC_LINE_CHANNEL_ID
# Paste: 2010571572

# Redeploy with env vars
vercel --prod

# Get your frontend URL
# Output: https://nihongo-quest.vercel.app
```

---

## 🔄 Update LINE Console Callback URLs

**IMPORTANT**: Add your production URLs to LINE Developers Console

1. Go to https://developers.line.biz/console/
2. Select "Pacific Bridge Login" channel
3. Go to "LINE Login" tab
4. Under "Callback URL", add:
   ```
   https://osaka-oaks-profile.up.railway.app/auth/line/callback
   ```
5. Click "Update"

---

## 📱 Update LIFF Endpoint URL

Update LIFF to point to your Vercel deployment:

```bash
cd apps/nihongo

npx @line/liff-cli app update \
  --channel-id 2010571572 \
  --liff-id 2010571572-NUrGLNO3 \
  --endpoint-url https://nihongo-quest.vercel.app

# Verify
npx @line/liff-cli app list --channel-id 2010571572
```

---

## ✅ Test Production

### 1. Test Backend Health

```bash
curl https://osaka-oaks-profile.up.railway.app/health
# Expected: {"ok":true,"service":"profile"}
```

### 2. Test Identity Resolution

```bash
curl -X POST https://osaka-oaks-profile.up.railway.app/v1/resolve \
  -H "Content-Type: application/json" \
  -d '{
    "idp": "line",
    "external_sub": "U1234567890test",
    "assurance_level": "IAL1",
    "display_name": "Test User",
    "allow_standalone_consumer": true
  }'

# Expected: Returns person_id and profile
```

### 3. Test Frontend in LINE App

1. Open LINE app on mobile
2. Send yourself this message: `https://nihongo-quest.vercel.app`
3. Click the link (opens in LINE browser)
4. LIFF should auto-login
5. Check if person_id appears in console

---

## 🔁 Redeploy (After Code Changes)

### Backend (Profile Service)

```bash
cd services/profile
railway up
```

### Frontend (Nihongo)

```bash
cd apps/nihongo
vercel --prod
```

---

## 📊 Monitor Deployments

### Railway (Backend)

```bash
# View logs
railway logs

# View status
railway status

# Open dashboard
railway open
```

### Vercel (Frontend)

```bash
# View logs
vercel logs

# View deployments
vercel ls

# Open dashboard
vercel open
```

---

## 🌍 Deploy Other Apps

### LedgerLens (Veteran plane)

```bash
cd apps/ledgerlens
vercel --prod

# Add env vars
vercel env add NEXT_PUBLIC_PROFILE_SERVICE_URL
# Paste: https://osaka-oaks-profile.up.railway.app

# Add VA API credentials
vercel env add VA_BENEFITS_CLAIMS_CLIENT_ID
vercel env add VA_BENEFITS_CLAIMS_CLIENT_SECRET
# ... (add other VA credentials)

vercel --prod
```

### VeteransConnect

```bash
cd apps/veterans
vercel --prod

# Add env vars
vercel env add NEXT_PUBLIC_PROFILE_SERVICE_URL
# Paste: https://osaka-oaks-profile.up.railway.app

# Add VA API credentials
vercel env add VA_APPEALS_STATUS_CLIENT_ID
vercel env add VA_APPEALS_STATUS_CLIENT_SECRET

vercel --prod
```

### VC-Staff (Workforce plane)

```bash
cd apps/vc-staff
vercel --prod

# Add env vars
vercel env add NEXT_PUBLIC_PROFILE_SERVICE_URL
# Paste: https://osaka-oaks-profile.up.railway.app

# Add Okta credentials (when ready)
vercel env add NEXT_PUBLIC_OKTA_DOMAIN
vercel env add NEXT_PUBLIC_OKTA_CLIENT_ID

vercel --prod
```

---

## 💰 Cost Breakdown (FREE Tier)

### Railway (Backend)
- ✅ $5 credit/month (usually enough)
- ✅ PostgreSQL included
- ✅ 500 hours/month
- ✅ 100GB bandwidth

### Vercel (Frontend)
- ✅ Unlimited deployments
- ✅ 100GB bandwidth/month
- ✅ Automatic HTTPS
- ✅ Global CDN
- ✅ Preview deployments

### Total: $0/month (under free tiers)

---

## 🚨 If You Hit Limits

### Railway Runs Out of Free Credit

**Option 1**: Move to Render (also has free tier)

```bash
# Sign up at render.com
# New → Web Service
# Connect GitHub repo
# Select services/profile
# Add environment variables
# Deploy
```

**Option 2**: Pay $5/month to Railway

### Vercel Exceeds Bandwidth

**Option 1**: Cloudflare Pages (unlimited bandwidth)

```bash
# Install Wrangler
npm install -g wrangler

# Login
wrangler login

# Deploy
cd apps/nihongo
pnpm build
wrangler pages deploy .next --project-name=nihongo-quest
```

---

## 📝 Quick Reference

| Service | Platform | URL Pattern | CLI Command |
|---------|----------|-------------|-------------|
| Profile Service | Railway | `*.up.railway.app` | `railway up` |
| Nihongo | Vercel | `*.vercel.app` | `vercel --prod` |
| LedgerLens | Vercel | `*.vercel.app` | `vercel --prod` |
| VeteransConnect | Vercel | `*.vercel.app` | `vercel --prod` |
| VC-Staff | Vercel | `*.vercel.app` | `vercel --prod` |
| WWW | Vercel | `*.vercel.app` | `vercel --prod` |

---

## 🎯 Production Checklist

Backend (Railway):
- [ ] Profile Service deployed
- [ ] PostgreSQL provisioned
- [ ] LINE credentials set
- [ ] Health check passes
- [ ] Domain noted for frontend

Frontend (Vercel):
- [ ] Nihongo deployed
- [ ] Environment variables set
- [ ] PROFILE_SERVICE_URL points to Railway
- [ ] LIFF_ID configured

LINE Console:
- [ ] Production callback URL added
- [ ] LIFF endpoint updated
- [ ] Privacy policy URL set
- [ ] Terms of use URL set

Testing:
- [ ] Backend health check works
- [ ] Frontend loads
- [ ] Can login via LINE in mobile app
- [ ] person_id appears in sessionStorage
- [ ] Database records created

---

**You're ready to deploy!** 🚀

Run the commands above to get your full stack live in ~10 minutes.
