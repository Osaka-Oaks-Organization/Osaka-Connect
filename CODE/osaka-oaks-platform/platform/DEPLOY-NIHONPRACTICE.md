# Deploy to nihonpractice-z5ms.vercel.app - Step by Step

Complete deployment guide for your specific Vercel deployment.

---

## 🎯 Your Setup

- **Frontend**: Vercel at `nihonpractice-z5ms.vercel.app`
- **LIFF App**: Nihon Quest Fullstack (`2010571572-kPBeDcIs`)
- **Database User**: `osakuqbj_authapp`
- **LINE Channel**: Pacific Bridge Login (2010571572)

---

## Step 1: Create Database & User

### PostgreSQL Setup

```sql
-- Create database
CREATE DATABASE profile_production;

-- Create user
CREATE USER osakuqbj_authapp WITH ENCRYPTED PASSWORD 'your_secure_password_here';

-- Grant privileges
GRANT ALL PRIVILEGES ON DATABASE profile_production TO osakuqbj_authapp;

-- Connect to database
\c profile_production

-- Grant schema privileges
GRANT ALL ON SCHEMA public TO osakuqbj_authapp;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO osakuqbj_authapp;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO osakuqbj_authapp;

-- Set default privileges for future tables
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO osakuqbj_authapp;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO osakuqbj_authapp;
```

### Create Database Schema

```sql
-- Connect as osakuqbj_authapp
\c profile_production osakuqbj_authapp

-- Create person table
CREATE TABLE person (
  person_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plane VARCHAR(20) NOT NULL CHECK (plane IN ('consumer', 'veteran', 'workforce', 'business')),
  assurance_level VARCHAR(20) NOT NULL CHECK (assurance_level IN ('low', 'medium', 'high', 'very_high')),
  is_veteran BOOLEAN DEFAULT FALSE,
  is_deleted BOOLEAN DEFAULT FALSE,
  is_suspended BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create identity_link table
CREATE TABLE identity_link (
  link_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id UUID NOT NULL REFERENCES person(person_id) ON DELETE CASCADE,
  idp VARCHAR(50) NOT NULL CHECK (idp IN ('okta', 'auth0', 'firebase', 'login_gov', 'id_me', 'line', 'authentik')),
  external_sub VARCHAR(500) NOT NULL,
  linked_at TIMESTAMPTZ DEFAULT NOW(),
  last_login_at TIMESTAMPTZ,
  ial VARCHAR(50),
  aal VARCHAR(50),
  UNIQUE(idp, external_sub)
);

CREATE INDEX idx_identity_person ON identity_link(person_id);
CREATE INDEX idx_identity_external ON identity_link(idp, external_sub);

-- Create profile table
CREATE TABLE profile (
  person_id UUID PRIMARY KEY REFERENCES person(person_id) ON DELETE CASCADE,
  display_name VARCHAR(255),
  given_name VARCHAR(255),
  family_name VARCHAR(255),
  locale VARCHAR(10) DEFAULT 'en' CHECK (locale IN ('en', 'ja', 'es')),
  timezone VARCHAR(100) DEFAULT 'UTC',
  avatar_uri TEXT,
  primary_email VARCHAR(255),
  preferences JSONB DEFAULT '{}',
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create app_grant table
CREATE TABLE app_grant (
  grant_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id UUID NOT NULL REFERENCES person(person_id) ON DELETE CASCADE,
  app_id VARCHAR(100) NOT NULL,
  roles TEXT[] DEFAULT '{}',
  org_id VARCHAR(255),
  granted_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ,
  UNIQUE(person_id, app_id)
);

CREATE INDEX idx_grant_person ON app_grant(person_id);
CREATE INDEX idx_grant_app ON app_grant(app_id);

-- Create audit_log table
CREATE TABLE audit_log (
  log_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id UUID REFERENCES person(person_id) ON DELETE SET NULL,
  action VARCHAR(100) NOT NULL,
  details JSONB DEFAULT '{}',
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_audit_person ON audit_log(person_id);
CREATE INDEX idx_audit_created ON audit_log(created_at);
```

### Get Connection String

```bash
# Your DATABASE_URL will be:
postgresql://osakuqbj_authapp:your_password@your_host:5432/profile_production

# Example:
postgresql://osakuqbj_authapp:mySecurePass123@db.example.com:5432/profile_production
```

---

## Step 2: Configure Vercel Environment Variables

### In Vercel Dashboard

1. Go to https://vercel.com/dashboard
2. Select project: `nihonpractice` or `nihonpractice-z5ms`
3. Go to **Settings** → **Environment Variables**

### Add These Variables:

```bash
# Profile Service URL (set this after deploying backend)
NEXT_PUBLIC_PROFILE_SERVICE_URL=https://your-backend-url.com

# LINE Configuration
NEXT_PUBLIC_LIFF_ID=2010571572-kPBeDcIs
NEXT_PUBLIC_LINE_CHANNEL_ID=2010571572
NEXT_PUBLIC_APP_NAME=Nihongo Quest

# Optional: LINE secrets (if calling LINE API from frontend functions)
LINE_CHANNEL_SECRET=2d265461f6cc848e53bcd21d19da3088
LINE_MESSAGING_CHANNEL_SECRET=684ebed73410a89310e267b932d9f9dc
```

### Via Vercel CLI

```bash
cd apps/nihongo

# Set public variables
vercel env add NEXT_PUBLIC_PROFILE_SERVICE_URL production
# Paste: https://your-backend-url.com

vercel env add NEXT_PUBLIC_LIFF_ID production
# Paste: 2010571572-kPBeDcIs

vercel env add NEXT_PUBLIC_LINE_CHANNEL_ID production
# Paste: 2010571572

vercel env add NEXT_PUBLIC_APP_NAME production
# Paste: Nihongo Quest

# Set secret variables
vercel env add LINE_CHANNEL_SECRET production
# Paste: 2d265461f6cc848e53bcd21d19da3088

vercel env add LINE_MESSAGING_CHANNEL_SECRET production
# Paste: 684ebed73410a89310e267b932d9f9dc
```

---

## Step 3: Deploy Profile Service (Backend)

### Option A: Railway (Recommended)

```bash
cd services/profile

# Install Railway CLI
npm install -g @railway/cli

# Login
railway login

# Initialize project
railway init
# Name: osaka-oaks-profile

# Add database (Railway auto-provisions PostgreSQL)
# DATABASE_URL is automatically set

# Set environment variables
railway variables set LINE_CHANNEL_ID=2010571572
railway variables set LINE_CHANNEL_SECRET=2d265461f6cc848e53bcd21d19da3088
railway variables set LINE_REDIRECT_URI=https://your-railway-app.up.railway.app/auth/line/callback

railway variables set LINE_MESSAGING_CHANNEL_ID=2010571625
railway variables set LINE_MESSAGING_CHANNEL_SECRET=684ebed73410a89310e267b932d9f9dc
railway variables set LINE_MESSAGING_ACCESS_TOKEN=xX7M7ANrBuV01BID57NGiBfSaEuOCvTHi4Pa9pIDXbZNaZoyXTwZCtbyBJP1KgRjz4/Rm0eEQb6roRIwKOVTg4fXXH8y7/0XLngQbECpucstnjwemgMi6smPLWcG9LI2AAhrBUZlPBSgQf3kDBtxMAdB04t89/1O/w1cDnyilFU=

railway variables set PORT=3100

# Deploy
railway up

# Get your backend URL
railway domain
# Output: osaka-oaks-profile.up.railway.app

# Save this URL for Step 4!
```

### Option B: Manual PostgreSQL + Your Host

If you have your own PostgreSQL:

```bash
cd services/profile

# Create .env.production
cat > .env.production << 'EOF'
DATABASE_URL=postgresql://osakuqbj_authapp:your_password@your_host:5432/profile_production
PORT=3100

LINE_CHANNEL_ID=2010571572
LINE_CHANNEL_SECRET=2d265461f6cc848e53bcd21d19da3088
LINE_REDIRECT_URI=https://your-backend-url.com/auth/line/callback

LINE_MESSAGING_CHANNEL_ID=2010571625
LINE_MESSAGING_CHANNEL_SECRET=684ebed73410a89310e267b932d9f9dc
LINE_MESSAGING_ACCESS_TOKEN=xX7M7ANrBuV01BID57NGiBfSaEuOCvTHi4Pa9pIDXbZNaZoyXTwZCtbyBJP1KgRjz4/Rm0eEQb6roRIwKOVTg4fXXH8y7/0XLngQbECpucstnjwemgMi6smPLWcG9LI2AAhrBUZlPBSgQf3kDBtxMAdB04t89/1O/w1cDnyilFU=
EOF

# Build
pnpm install
pnpm build

# Run in production
pnpm start
```

---

## Step 4: Update Vercel with Backend URL

```bash
# Update PROFILE_SERVICE_URL in Vercel
vercel env add NEXT_PUBLIC_PROFILE_SERVICE_URL production
# Paste: https://osaka-oaks-profile.up.railway.app

# Or update existing
vercel env rm NEXT_PUBLIC_PROFILE_SERVICE_URL production
vercel env add NEXT_PUBLIC_PROFILE_SERVICE_URL production
# Paste: https://osaka-oaks-profile.up.railway.app
```

---

## Step 5: Deploy Nihongo to Vercel

```bash
cd apps/nihongo

# Deploy to production
vercel --prod

# This will deploy to: nihonpractice-z5ms.vercel.app
```

---

## Step 6: Update LIFF Endpoint URL

```bash
cd apps/nihongo

# Update LIFF app to point to Vercel deployment
npx @line/liff-cli app update \
  --channel-id 2010571572 \
  --liff-id 2010571572-kPBeDcIs \
  --endpoint-url "https://nihonpractice-z5ms.vercel.app"

# Verify update
npx @line/liff-cli app list --channel-id 2010571572
```

---

## Step 7: Update LINE Console Callback URLs

### Add Profile Service Callback

1. Go to https://developers.line.biz/console/
2. Select **Pacific Bridge Login** channel
3. Go to **LINE Login** tab
4. Under **Callback URL**, add:
   ```
   https://osaka-oaks-profile.up.railway.app/auth/line/callback
   ```
5. Click **Update**

### Verify Existing Callbacks

Your channel already has:
- ✅ `https://nihonpractice-z5ms.vercel.app/api/auth/line/callback`

Make sure Profile Service callback is added!

---

## Step 8: Test Production Deployment

### 1. Test Backend Health

```bash
curl https://osaka-oaks-profile.up.railway.app/health

# Expected:
# {"ok":true,"service":"profile"}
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

### 3. Test Frontend

1. Open LINE app on mobile
2. Send yourself: `https://nihonpractice-z5ms.vercel.app`
3. Click link (opens in LINE browser)
4. LIFF should auto-login
5. Open DevTools (if possible) or check behavior
6. User should be logged in automatically

### 4. Check Database

```sql
-- Connect to database
psql postgresql://osakuqbj_authapp:your_password@your_host:5432/profile_production

-- Check if person was created
SELECT * FROM person ORDER BY created_at DESC LIMIT 1;

-- Check identity link
SELECT * FROM identity_link WHERE idp = 'line' ORDER BY linked_at DESC LIMIT 1;

-- Check profile
SELECT * FROM profile ORDER BY updated_at DESC LIMIT 1;
```

---

## 🔄 Redeploy After Changes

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

## 📊 Environment Variables Checklist

### Vercel (nihonpractice-z5ms)

- [ ] `NEXT_PUBLIC_PROFILE_SERVICE_URL` = Backend URL
- [ ] `NEXT_PUBLIC_LIFF_ID` = `2010571572-kPBeDcIs`
- [ ] `NEXT_PUBLIC_LINE_CHANNEL_ID` = `2010571572`
- [ ] `NEXT_PUBLIC_APP_NAME` = `Nihongo Quest`
- [ ] `LINE_CHANNEL_SECRET` = `2d265461f6cc848e53bcd21d19da3088`
- [ ] `LINE_MESSAGING_CHANNEL_SECRET` = `684ebed73410a89310e267b932d9f9dc`

### Railway (Profile Service)

- [ ] `DATABASE_URL` = PostgreSQL connection (auto-set)
- [ ] `PORT` = `3100`
- [ ] `LINE_CHANNEL_ID` = `2010571572`
- [ ] `LINE_CHANNEL_SECRET` = `2d265461f6cc848e53bcd21d19da3088`
- [ ] `LINE_REDIRECT_URI` = `https://your-railway-url/auth/line/callback`
- [ ] `LINE_MESSAGING_CHANNEL_ID` = `2010571625`
- [ ] `LINE_MESSAGING_CHANNEL_SECRET` = `684ebed73410a89310e267b932d9f9dc`
- [ ] `LINE_MESSAGING_ACCESS_TOKEN` = (full token)

### PostgreSQL

- [ ] Database created: `profile_production`
- [ ] User created: `osakuqbj_authapp`
- [ ] Tables created: `person`, `identity_link`, `profile`, `app_grant`, `audit_log`
- [ ] Privileges granted

### LINE Console

- [ ] Callback URL added: `https://your-railway-url/auth/line/callback`
- [ ] LIFF endpoint updated: `https://nihonpractice-z5ms.vercel.app`

---

## 🚨 Troubleshooting

### "Database connection failed"

```bash
# Test database connection
psql postgresql://osakuqbj_authapp:password@host:5432/profile_production

# If fails, check:
# 1. Password is correct
# 2. Host allows connections
# 3. Database exists
# 4. User has permissions
```

### "LIFF not initializing"

```bash
# Check LIFF configuration
npx @line/liff-cli app list --channel-id 2010571572

# Verify LIFF ID matches in Vercel env
vercel env ls

# Check endpoint URL is correct
# Should be: https://nihonpractice-z5ms.vercel.app
```

### "Profile Service not responding"

```bash
# Check Railway logs
railway logs

# Check health endpoint
curl https://your-railway-url/health

# Check DATABASE_URL is set
railway variables
```

### "Callback URL not working"

1. Verify callback URL in LINE Console includes backend URL
2. Check Profile Service has LINE credentials
3. Test callback directly:
   ```bash
   curl https://your-railway-url/auth/line/callback?code=test&state=test
   ```

---

## 📝 Quick Commands Summary

```bash
# Deploy backend
cd services/profile && railway up

# Deploy frontend
cd apps/nihongo && vercel --prod

# Update LIFF
npx @line/liff-cli app update \
  --liff-id 2010571572-kPBeDcIs \
  --endpoint-url "https://nihonpractice-z5ms.vercel.app"

# Check health
curl https://your-railway-url/health

# View logs
railway logs  # backend
vercel logs   # frontend
```

---

## ✅ Deployment Complete!

Once all steps are done:

1. ✅ Database created with user `osakuqbj_authapp`
2. ✅ Profile Service deployed to Railway
3. ✅ Nihongo deployed to Vercel (`nihonpractice-z5ms.vercel.app`)
4. ✅ LIFF endpoint updated
5. ✅ LINE callbacks configured
6. ✅ Environment variables set

**Test in LINE app and you're live!** 🚀
