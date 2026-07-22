# Deployment Checklist - nihonpractice-z5ms.vercel.app

Quick checklist for your specific deployment.

---

## ✅ Pre-Flight Check

Configuration files updated:
- ✅ `.liffrc` → LIFF ID: `2010571572-kPBeDcIs`
- ✅ `vercel.json` → Environment variables configured
- ✅ Database user: `osakuqbj_authapp` (ready to create)

---

## 📋 Step-by-Step Deployment

### □ Step 1: Create Database

```sql
-- Run these SQL commands in your PostgreSQL
CREATE DATABASE profile_production;
CREATE USER osakuqbj_authapp WITH ENCRYPTED PASSWORD 'YOUR_SECURE_PASSWORD';
GRANT ALL PRIVILEGES ON DATABASE profile_production TO osakuqbj_authapp;

\c profile_production
GRANT ALL ON SCHEMA public TO osakuqbj_authapp;
```

**Then run schema creation from `DEPLOY-NIHONPRACTICE.md` Step 1**

---

### □ Step 2: Set Vercel Environment Variables

In Vercel dashboard for `nihonpractice-z5ms`:

```bash
# Required variables:
NEXT_PUBLIC_PROFILE_SERVICE_URL=https://your-backend-url.com
NEXT_PUBLIC_LIFF_ID=2010571572-kPBeDcIs
NEXT_PUBLIC_LINE_CHANNEL_ID=2010571572
NEXT_PUBLIC_APP_NAME=Nihongo Quest

# Optional (for LINE API calls):
LINE_CHANNEL_SECRET=2d265461f6cc848e53bcd21d19da3088
LINE_MESSAGING_CHANNEL_SECRET=684ebed73410a89310e267b932d9f9dc
```

**Via CLI:**
```bash
cd apps/nihongo
vercel env add NEXT_PUBLIC_PROFILE_SERVICE_URL production
vercel env add NEXT_PUBLIC_LIFF_ID production
vercel env add NEXT_PUBLIC_LINE_CHANNEL_ID production
```

---

### □ Step 3: Deploy Profile Service

**Option A: Railway (Recommended - FREE)**

```bash
cd services/profile
npm install -g @railway/cli
railway login
railway init  # Name: osaka-oaks-profile
railway up
railway domain  # Get your URL
```

**Option B: Your Own Server**

```bash
cd services/profile
# Create .env.production with DATABASE_URL and LINE credentials
pnpm install
pnpm build
pnpm start
```

---

### □ Step 4: Update Vercel with Backend URL

```bash
vercel env add NEXT_PUBLIC_PROFILE_SERVICE_URL production
# Paste: https://osaka-oaks-profile.up.railway.app
```

---

### □ Step 5: Deploy Nihongo to Vercel

```bash
cd apps/nihongo
vercel --prod
```

This deploys to: `https://nihonpractice-z5ms.vercel.app`

---

### □ Step 6: Update LIFF Endpoint

```bash
npx @line/liff-cli app update \
  --channel-id 2010571572 \
  --liff-id 2010571572-kPBeDcIs \
  --endpoint-url "https://nihonpractice-z5ms.vercel.app"
```

**Verify:**
```bash
npx @line/liff-cli app list --channel-id 2010571572
```

---

### □ Step 7: Update LINE Console

1. Go to https://developers.line.biz/console/
2. Select **Pacific Bridge Login** (2010571572)
3. **LINE Login** tab → **Callback URL**
4. Add: `https://osaka-oaks-profile.up.railway.app/auth/line/callback`
5. Click **Update**

---

### □ Step 8: Test Everything

**Backend Health:**
```bash
curl https://osaka-oaks-profile.up.railway.app/health
```

**Frontend:**
1. Open LINE app
2. Navigate to: `https://nihonpractice-z5ms.vercel.app`
3. LIFF should auto-login
4. Check console for `person_id`

**Database:**
```sql
psql postgresql://osakuqbj_authapp:password@host:5432/profile_production
SELECT * FROM person;
SELECT * FROM identity_link WHERE idp = 'line';
```

---

## 🎯 Quick Copy-Paste Commands

### Deploy Backend (Railway)
```bash
cd services/profile && railway up
```

### Deploy Frontend (Vercel)
```bash
cd apps/nihongo && vercel --prod
```

### Update LIFF
```bash
npx @line/liff-cli app update --liff-id 2010571572-kPBeDcIs --endpoint-url "https://nihonpractice-z5ms.vercel.app"
```

### Check Status
```bash
# Backend
curl https://osaka-oaks-profile.up.railway.app/health
railway logs

# Frontend
vercel logs
```

---

## 📊 Your Configuration Summary

| Item | Value |
|------|-------|
| **Frontend URL** | https://nihonpractice-z5ms.vercel.app |
| **Backend URL** | https://osaka-oaks-profile.up.railway.app |
| **LIFF ID** | 2010571572-kPBeDcIs |
| **LINE Channel** | 2010571572 (Pacific Bridge Login) |
| **Database** | profile_production |
| **DB User** | osakuqbj_authapp |

---

## 🚨 Common Issues

### ❌ "LIFF initialization failed"
**Fix:** Verify LIFF ID in Vercel env vars matches `.liffrc`
```bash
vercel env ls | grep LIFF
cat apps/nihongo/.liffrc
```

### ❌ "Profile Service connection refused"
**Fix:** Check backend is deployed and PROFILE_SERVICE_URL is correct
```bash
curl https://osaka-oaks-profile.up.railway.app/health
vercel env ls | grep PROFILE_SERVICE_URL
```

### ❌ "Database connection failed"
**Fix:** Verify DATABASE_URL and user permissions
```bash
psql postgresql://osakuqbj_authapp:password@host:5432/profile_production
```

### ❌ "Callback URL not working"
**Fix:** Ensure LINE Console has backend callback URL
- LINE Console → Pacific Bridge Login → LINE Login tab
- Add: `https://osaka-oaks-profile.up.railway.app/auth/line/callback`

---

## ✅ Final Checklist

Before going live:

- [ ] Database created with schema
- [ ] User `osakuqbj_authapp` has permissions
- [ ] Profile Service deployed to Railway
- [ ] Profile Service health check passes
- [ ] Vercel env vars set (all 6 variables)
- [ ] Nihongo deployed to Vercel
- [ ] LIFF endpoint updated
- [ ] LINE callback URL added
- [ ] Tested login in LINE app
- [ ] person_id created in database

---

**Complete Guide:** See `DEPLOY-NIHONPRACTICE.md` for detailed instructions.

**Ready to deploy? Start with Step 1!** 🚀
