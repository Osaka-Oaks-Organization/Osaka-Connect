# LINE Credentials Integration - Pacific Bridge / Nihon Quest

Your LINE channels are now configured and ready to integrate with the Profile Service backend.

---

## 🔑 Your LINE Channels

### 1. Pacific Bridge Login (LINE Login Channel)
**Purpose**: User authentication for web apps

- **Channel ID**: `2010571572`
- **Channel Secret**: `2d265461f6cc848e53bcd21d19da3088`
- **Channel Name**: Pacific Bridge Login
- **Email**: jarrel.spiller@osakaoaks.org
- **Privacy Policy**: https://nihonpractice-z5ms.vercel.app/privacy
- **Terms**: https://nihonpractice-z5ms.vercel.app/terms

### 2. Nihon Connect (Messaging API)
**Purpose**: Bot functionality, messaging

- **Channel ID**: `2010571625`
- **Channel Secret**: `684ebed73410a89310e267b932d9f9dc`
- **Bot ID**: `@176jvwfk`
- **Access Token**: `xX7M7ANrBuV01BID57NGiBfSaEuOCvTHi4Pa9pIDXbZNaZoyXTwZCtbyBJP1KgRjz4/Rm0eEQb6roRIwKOVTg4fXXH8y7/0XLngQbECpucstnjwemgMi6smPLWcG9LI2AAhrBUZlPBSgQf3kDBtxMAdB04t89/1O/w1cDnyilFU=`
- **Webhook**: https://nihonpractice-z5ms.vercel.app/api/line/webhook

---

## 📱 Your LIFF Apps

| LIFF App | LIFF ID | URL | Purpose |
|----------|---------|-----|---------|
| **Nihongo Quest App** | `2010571572-NUrGLNO3` | https://liff.line.me/2010571572-NUrGLNO3 | Main learning app |
| **Nihon Quest Fullstack** | `2010571572-kPBeDcIs` | https://liff.line.me/2010571572-kPBeDcIs | Full platform |
| **Pacific Bridge Login** | `2010571572-c3tPbfoO` | https://liff.line.me/2010571572-c3tPbfoO | Authentication |
| **Nihon Quest Lesson App** | `2010571572-hrAmgigE` | https://liff.line.me/2010571572-hrAmgigE | Lesson interface |

---

## ✅ Configured Callback URLs

Your LINE Login channel already has these callback URLs configured:

- ✅ http://localhost:3000/auth/line/callback (local dev)
- ✅ http://localhost:5173/auth/line/callback (local dev)
- ✅ https://nihon-quest-prod.vercel.app/auth/line/callback
- ✅ https://nihon-quest-prod.web.app/auth/line/callback
- ✅ https://nihon-quest-staging.vercel.app/auth/line/callback
- ✅ https://nihon-quest-staging.web.app/auth/line/callback
- ✅ https://nihonpractice-z5ms.vercel.app/api/auth/line/callback
- ✅ https://nihonpractice.vercel.app/auth/line/callback
- ✅ https://nihonquest.app/auth/line/callback

**Need to add Profile Service callback:**
- https://profile-api.yourdomain.com/auth/line/callback (add this in LINE Console)

---

## 🚀 Integration Steps

### Step 1: Configure Profile Service Environment

Create `services/profile/.env.local`:

```bash
# Database
DATABASE_URL=postgresql://user:password@localhost:5432/profile
PORT=3100

# LINE Configuration (Pacific Bridge Login Channel)
LINE_CHANNEL_ID=2010571572
LINE_CHANNEL_SECRET=2d265461f6cc848e53bcd21d19da3088
LINE_REDIRECT_URI=http://localhost:3100/auth/line/callback

# LINE Messaging API (Nihon Connect - for bot features)
LINE_MESSAGING_CHANNEL_ID=2010571625
LINE_MESSAGING_CHANNEL_SECRET=684ebed73410a89310e267b932d9f9dc
LINE_MESSAGING_ACCESS_TOKEN=xX7M7ANrBuV01BID57NGiBfSaEuOCvTHi4Pa9pIDXbZNaZoyXTwZCtbyBJP1KgRjz4/Rm0eEQb6roRIwKOVTg4fXXH8y7/0XLngQbECpucstnjwemgMi6smPLWcG9LI2AAhrBUZlPBSgQf3kDBtxMAdB04t89/1O/w1cDnyilFU=

# Other IdPs (configure later if needed)
# OKTA_DOMAIN=
# OKTA_CLIENT_ID=
# OKTA_CLIENT_SECRET=
# LOGINGOV_CLIENT_ID=
# LOGINGOV_CLIENT_SECRET=
```

### Step 2: Configure Nihongo App Environment

Create `apps/nihongo/.env.local`:

```bash
# Profile Service
NEXT_PUBLIC_PROFILE_SERVICE_URL=http://localhost:3100

# LINE LIFF (Nihongo Quest App)
NEXT_PUBLIC_LIFF_ID=2010571572-NUrGLNO3
NEXT_PUBLIC_LINE_CHANNEL_ID=2010571572

# App Configuration
NEXT_PUBLIC_APP_NAME=Nihongo Quest
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### Step 3: Update LIFF Configuration

Already done! Your `.liffrc` now has:

```json
{
  "channelId": "2010571572",
  "liffId": "2010571572-NUrGLNO3"
}
```

### Step 4: Test Locally

```bash
# Terminal 1: Start Profile Service
cd services/profile
pnpm install
pnpm dev
# → http://localhost:3100

# Terminal 2: Start Nihongo App
cd apps/nihongo
pnpm install
pnpm dev
# → http://localhost:3000

# Test:
# 1. Open http://localhost:3000 in LINE app (mobile)
# 2. LIFF should auto-login
# 3. Profile Service creates person_id
# 4. Check sessionStorage for person_id
```

---

## 🌐 Deployment Options

### Option A: Vercel (Recommended - FREE)

**Free Tier Includes:**
- ✅ Unlimited deployments
- ✅ 100GB bandwidth/month
- ✅ Automatic HTTPS
- ✅ Global CDN
- ✅ Serverless functions
- ✅ Preview deployments
- ❌ No database (need external)

**Best for:**
- Frontend apps (Nihongo, VC-Staff, LedgerLens, Veterans, WWW)
- Serverless API routes
- Fast global delivery

### Option B: Firebase (FREE Spark Plan)

**Free Tier Includes:**
- ✅ 10GB storage
- ✅ 360MB/day database operations
- ✅ 50K reads/day Firestore
- ✅ 20K writes/day Firestore
- ✅ Hosting (10GB bandwidth/month)
- ✅ Authentication
- ❌ Limited functions (125K invocations/month)

**Best for:**
- Apps needing database (Firebase Firestore)
- Real-time features
- Mobile apps with Firebase SDK

### Recommendation: Hybrid Approach (FREE)

```
Frontend Apps → Vercel (free, unlimited deployments)
├─ Nihongo
├─ VC-Staff
├─ LedgerLens
├─ Veterans
└─ WWW

Profile Service → Railway/Render (free tier with PostgreSQL)
└─ Centralized identity backend

Database → Railway/Render PostgreSQL (free tier)
└─ Profile Service data
```

---

## 📦 Vercel Deployment (Step-by-Step)

### 1. Install Vercel CLI

```bash
npm install -g vercel
vercel login
```

### 2. Deploy Profile Service to Railway (Backend)

Profile Service needs PostgreSQL, so Railway is better:

```bash
# Install Railway CLI
npm install -g @railway/cli

# Login
railway login

# From services/profile
cd services/profile
railway init

# Add environment variables in Railway dashboard
railway variables set LINE_CHANNEL_ID=2010571572
railway variables set LINE_CHANNEL_SECRET=2d265461f6cc848e53bcd21d19da3088
railway variables set LINE_REDIRECT_URI=https://your-railway-url.up.railway.app/auth/line/callback

# Railway automatically provisions PostgreSQL and sets DATABASE_URL

# Deploy
railway up
```

### 3. Deploy Nihongo to Vercel

```bash
cd apps/nihongo

# Create vercel.json (already exists)
# Deploy
vercel --prod

# Add environment variables in Vercel dashboard:
# NEXT_PUBLIC_PROFILE_SERVICE_URL=https://your-railway-url.up.railway.app
# NEXT_PUBLIC_LIFF_ID=2010571572-NUrGLNO3
# NEXT_PUBLIC_LINE_CHANNEL_ID=2010571572
```

### 4. Update LINE Callback URLs

In LINE Developers Console, add:
- https://your-railway-url.up.railway.app/auth/line/callback
- https://your-nihongo-app.vercel.app/auth/callback

### 5. Update LIFF Endpoint URL

```bash
# Use LIFF CLI to update
npx @line/liff-cli app update \
  --channel-id 2010571572 \
  --liff-id 2010571572-NUrGLNO3 \
  --endpoint-url https://your-nihongo-app.vercel.app
```

---

## 🔄 Complete Integration Flow

```
┌──────────────┐
│  LINE User   │ Opens app in LINE
└──────┬───────┘
       │
       ▼
┌─────────────────────────────────────────┐
│  Nihongo App (Vercel)                   │
│  https://your-nihongo-app.vercel.app    │
│                                          │
│  1. initializeLiff()                    │
│  2. Get LINE userId                     │
└──────┬───────────────────────────────────┘
       │ POST /v1/resolve
       ▼
┌─────────────────────────────────────────┐
│  Profile Service (Railway)              │
│  https://your-railway-url.up.railway.app│
│                                          │
│  3. Resolve identity                    │
│  4. Create/find person record           │
│  5. Return person_id                    │
└──────┬───────────────────────────────────┘
       │ person_id
       ▼
┌─────────────────────────────────────────┐
│  Nihongo App                            │
│  6. Store person_id in sessionStorage   │
│  7. Use for all app data                │
└─────────────────────────────────────────┘
```

---

## 🧪 Testing Checklist

### Local Testing
- [ ] Profile Service starts on :3100
- [ ] Nihongo app starts on :3000
- [ ] Can open app in LINE mobile app
- [ ] LIFF auto-login works
- [ ] `person_id` stored in sessionStorage
- [ ] Console shows no errors

### Production Testing
- [ ] Profile Service deployed to Railway
- [ ] Nihongo app deployed to Vercel
- [ ] LINE callback URLs updated
- [ ] LIFF endpoint URL updated
- [ ] Environment variables set
- [ ] Can login in production
- [ ] person_id persists across sessions

---

## 📝 Environment Variables Summary

### Profile Service (Railway)
```bash
DATABASE_URL=<auto-provisioned-by-railway>
PORT=3100
LINE_CHANNEL_ID=2010571572
LINE_CHANNEL_SECRET=2d265461f6cc848e53bcd21d19da3088
LINE_REDIRECT_URI=https://your-railway-url.up.railway.app/auth/line/callback
LINE_MESSAGING_CHANNEL_ID=2010571625
LINE_MESSAGING_CHANNEL_SECRET=684ebed73410a89310e267b932d9f9dc
LINE_MESSAGING_ACCESS_TOKEN=xX7M7ANrBuV01BID57NGiBfSaEuOCvTHi4Pa9pIDXbZNaZoyXTwZCtbyBJP1KgRjz4/Rm0eEQb6roRIwKOVTg4fXXH8y7/0XLngQbECpucstnjwemgMi6smPLWcG9LI2AAhrBUZlPBSgQf3kDBtxMAdB04t89/1O/w1cDnyilFU=
```

### Nihongo App (Vercel)
```bash
NEXT_PUBLIC_PROFILE_SERVICE_URL=https://your-railway-url.up.railway.app
NEXT_PUBLIC_LIFF_ID=2010571572-NUrGLNO3
NEXT_PUBLIC_LINE_CHANNEL_ID=2010571572
NEXT_PUBLIC_APP_NAME=Nihongo Quest
```

---

## 🚨 Security Notes

1. **Never commit credentials to git** - They're already in this file, so keep this file secure or delete after setup
2. **Use environment variables** - Always use `.env.local` files (gitignored)
3. **Rotate secrets if exposed** - If you accidentally commit secrets, rotate them in LINE Console
4. **HTTPS only in production** - LINE requires HTTPS for production callbacks
5. **Validate signatures** - When receiving LINE webhooks, verify signatures

---

## 🎯 Next Actions

1. **Create .env.local files** with credentials above
2. **Test locally** (Profile Service + Nihongo)
3. **Deploy Profile Service** to Railway
4. **Deploy Nihongo** to Vercel
5. **Update LINE Console** with production URLs
6. **Update LIFF endpoints** with Vercel URL
7. **Test in production** with real LINE mobile app

---

## 💡 Tips

- **LIFF only works in LINE app** - Test on mobile, not browser
- **Use LIFF Inspector** for desktop testing: https://developers.line.biz/console/
- **Check Railway logs** for backend errors
- **Check Vercel logs** for frontend errors
- **Use ngrok** for local HTTPS testing if needed

---

**Your LINE integration is ready to go!** 🚀

All credentials are configured. Just set up the environment files and deploy!
