# Setup Your LINE Integration NOW - Copy & Paste

## ⚡ Quick Setup (5 Minutes)

### Step 1: Create Environment Files

#### Profile Service Environment

```bash
cd services/profile
cat > .env.local << 'EOF'
DATABASE_URL=postgresql://user:password@localhost:5432/profile
PORT=3100

# LINE Pacific Bridge Login
LINE_CHANNEL_ID=2010571572
LINE_CHANNEL_SECRET=2d265461f6cc848e53bcd21d19da3088
LINE_REDIRECT_URI=http://localhost:3100/auth/line/callback

# LINE Nihon Connect (Messaging)
LINE_MESSAGING_CHANNEL_ID=2010571625
LINE_MESSAGING_CHANNEL_SECRET=684ebed73410a89310e267b932d9f9dc
LINE_MESSAGING_ACCESS_TOKEN=xX7M7ANrBuV01BID57NGiBfSaEuOCvTHi4Pa9pIDXbZNaZoyXTwZCtbyBJP1KgRjz4/Rm0eEQb6roRIwKOVTg4fXXH8y7/0XLngQbECpucstnjwemgMi6smPLWcG9LI2AAhrBUZlPBSgQf3kDBtxMAdB04t89/1O/w1cDnyilFU=
EOF
```

#### Nihongo App Environment

```bash
cd ../../apps/nihongo
cat > .env.local << 'EOF'
NEXT_PUBLIC_PROFILE_SERVICE_URL=http://localhost:3100
NEXT_PUBLIC_LIFF_ID=2010571572-NUrGLNO3
NEXT_PUBLIC_LINE_CHANNEL_ID=2010571572
NEXT_PUBLIC_APP_NAME=Nihongo Quest
EOF
```

### Step 2: Install Dependencies

```bash
# From platform root
pnpm install
```

### Step 3: Start Services

```bash
# Terminal 1: Profile Service
cd services/profile
pnpm dev

# Terminal 2: Nihongo App  
cd apps/nihongo
pnpm dev
```

### Step 4: Test in LINE App

1. Open LINE app on your mobile
2. Navigate to: http://localhost:3000
3. LIFF should auto-login
4. Check browser console for `person_id`

---

## 🚀 Deploy to Production (FREE)

### Option 1: Vercel (Recommended for Frontend)

```bash
# Install CLI
npm install -g vercel

# Login
vercel login

# Deploy Nihongo
cd apps/nihongo
vercel --prod

# Set environment variables in Vercel dashboard:
# NEXT_PUBLIC_PROFILE_SERVICE_URL=<your-backend-url>
# NEXT_PUBLIC_LIFF_ID=2010571572-NUrGLNO3
# NEXT_PUBLIC_LINE_CHANNEL_ID=2010571572
```

### Option 2: Railway (For Backend with PostgreSQL)

```bash
# Install CLI
npm install -g @railway/cli

# Login
railway login

# Deploy Profile Service
cd services/profile
railway init
railway up

# Railway auto-provisions PostgreSQL
# Add environment variables in dashboard
```

### Update LINE Console

After deployment, add callback URL in LINE Developers Console:
- https://your-backend.up.railway.app/auth/line/callback

### Update LIFF Endpoint

```bash
npx @line/liff-cli app update \
  --channel-id 2010571572 \
  --liff-id 2010571572-NUrGLNO3 \
  --endpoint-url https://your-app.vercel.app
```

---

## 📋 Your LINE Credentials

**LINE Login Channel (Pacific Bridge Login)**
- Channel ID: `2010571572`
- Channel Secret: `2d265461f6cc848e53bcd21d19da3088`

**LIFF App (Nihongo Quest)**
- LIFF ID: `2010571572-NUrGLNO3`
- LIFF URL: https://liff.line.me/2010571572-NUrGLNO3

**Messaging API (Nihon Connect)**
- Channel ID: `2010571625`
- Bot ID: `@176jvwfk`
- Access Token: `xX7M7ANrBuV01BID57NGiBfSaEuOCvTHi4Pa9pIDXbZNaZoyXTwZCtbyBJP1KgRjz4/Rm0eEQb6roRIwKOVTg4fXXH8y7/0XLngQbECpucstnjwemgMi6smPLWcG9LI2AAhrBUZlPBSgQf3kDBtxMAdB04t89/1O/w1cDnyilFU=`

---

## ✅ Verification

```bash
# Check Profile Service
curl http://localhost:3100/health
# Should return: {"ok":true,"service":"profile"}

# Check LIFF is configured
cat apps/nihongo/.liffrc
# Should show your channel ID and LIFF ID

# Check environment variables
cd services/profile && grep LINE .env.local
cd apps/nihongo && grep LIFF .env.local
```

---

## 🎯 Integration Complete!

Your LINE credentials are configured. Run the commands above to start testing locally, then deploy to Vercel/Railway (both have free tiers).

See `LINE-CREDENTIALS-SETUP.md` for detailed documentation.
