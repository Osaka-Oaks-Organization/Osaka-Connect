# Quick Deploy Commands - Firebase & Vercel

Copy and paste these commands to deploy your apps.

---

## 🚀 One-Line Deployments

### Firebase (All Apps)

```bash
# Build all apps
pnpm run build

# Deploy all to Firebase
firebase deploy --only hosting

# Deploy individual apps
firebase deploy --only hosting:nihongo
firebase deploy --only hosting:ledgerlens
firebase deploy --only hosting:veterans
firebase deploy --only hosting:vcstaff
firebase deploy --only hosting:www
```

### Vercel (All Apps)

```bash
# Deploy each app to Vercel
cd apps/nihongo && vercel --prod
cd apps/ledgerlens && vercel --prod
cd apps/veterans && vercel --prod
cd apps/vc-staff && vercel --prod
cd apps/www && vercel --prod
```

---

## 📦 Build Commands

```bash
# From platform root

# Build single app
pnpm build --filter @platform/nihongo
pnpm build --filter @platform/ledgerlens
pnpm build --filter @platform/veterans
pnpm build --filter @platform/vc-staff
pnpm build --filter @platform/www

# Build all apps
pnpm run build

# Build with export (for Firebase)
cd apps/nihongo && pnpm build && pnpm export
```

---

## 🎯 Deployment Workflows

### Workflow 1: Deploy Nihongo to Firebase

```bash
# Build
cd apps/nihongo
pnpm build
pnpm export

# Deploy
cd ../..
firebase deploy --only hosting:nihongo

# URL: https://nihongo-osaka-oaks.web.app
```

### Workflow 2: Deploy Nihongo to Vercel

```bash
cd apps/nihongo
vercel --prod

# Add environment variables
vercel env add NEXT_PUBLIC_PROFILE_SERVICE_URL production
vercel env add NEXT_PUBLIC_LIFF_ID production
vercel env add NEXT_PUBLIC_LINE_CHANNEL_ID production

# Redeploy
vercel --prod

# URL: https://nihonpractice-z5ms.vercel.app
```

### Workflow 3: Deploy All to Firebase

```bash
# Build all
pnpm run build

# Export all
cd apps/nihongo && pnpm export && cd ../..
cd apps/ledgerlens && pnpm export && cd ../..
cd apps/veterans && pnpm export && cd ../..
cd apps/vc-staff && pnpm export && cd ../..
cd apps/www && pnpm export && cd ../..

# Deploy all
firebase deploy --only hosting

# URLs:
# https://nihongo-osaka-oaks.web.app
# https://ledgerlens-osaka-oaks.web.app
# https://veterans-osaka-oaks.web.app
# https://vcstaff-osaka-oaks.web.app
# https://osaka-oaks-www.web.app
```

### Workflow 4: Deploy All to Vercel

```bash
# Deploy each app
cd apps/nihongo && vercel --prod && cd ../..
cd apps/ledgerlens && vercel --prod && cd ../..
cd apps/veterans && vercel --prod && cd ../..
cd apps/vc-staff && vercel --prod && cd ../..
cd apps/www && vercel --prod && cd ../..
```

---

## 🔧 Environment Variables

### Set in Vercel (via CLI)

```bash
# For Nihongo
cd apps/nihongo
vercel env add NEXT_PUBLIC_PROFILE_SERVICE_URL production
# Paste: https://osaka-oaks-profile.up.railway.app

vercel env add NEXT_PUBLIC_LIFF_ID production
# Paste: 2010571572-kPBeDcIs

vercel env add NEXT_PUBLIC_LINE_CHANNEL_ID production
# Paste: 2010571572
```

### Set in Firebase (Build-time)

```bash
# Create .env.production in each app
cd apps/nihongo
cat > .env.production << 'EOF'
NEXT_PUBLIC_PROFILE_SERVICE_URL=https://osaka-oaks-profile.up.railway.app
NEXT_PUBLIC_LIFF_ID=2010571572-kPBeDcIs
NEXT_PUBLIC_LINE_CHANNEL_ID=2010571572
EOF

# Rebuild and deploy
pnpm build
firebase deploy --only hosting:nihongo
```

---

## 🎬 Complete Setup (First Time)

### Firebase Setup

```bash
# Install CLI
npm install -g firebase-tools

# Login
firebase login

# Set targets (run from platform root)
firebase target:apply hosting nihongo nihongo-osaka-oaks
firebase target:apply hosting ledgerlens ledgerlens-osaka-oaks
firebase target:apply hosting veterans veterans-osaka-oaks
firebase target:apply hosting vcstaff vcstaff-osaka-oaks
firebase target:apply hosting www osaka-oaks-www

# Deploy
firebase deploy --only hosting
```

### Vercel Setup

```bash
# Install CLI
npm install -g vercel

# Login
vercel login

# Deploy each app (creates projects)
cd apps/nihongo && vercel
cd ../ledgerlens && vercel
cd ../veterans && vercel
cd ../vc-staff && vercel
cd ../www && vercel

# Set env vars (see above)

# Deploy to production
cd apps/nihongo && vercel --prod
cd ../ledgerlens && vercel --prod
cd ../veterans && vercel --prod
cd ../vc-staff && vercel --prod
cd ../www && vercel --prod
```

---

## 🔍 Verify Deployments

```bash
# Check Firebase deployments
curl https://nihongo-osaka-oaks.web.app
curl https://ledgerlens-osaka-oaks.web.app

# Check Vercel deployments
curl https://nihonpractice-z5ms.vercel.app

# View deployment logs
firebase hosting:channel:list
vercel logs
```

---

## 🔄 Update After Changes

```bash
# Made code changes? Redeploy:

# Firebase
pnpm build --filter @platform/nihongo
firebase deploy --only hosting:nihongo

# Vercel
cd apps/nihongo
vercel --prod
```

---

## 📊 Deployment Status

```bash
# Firebase
firebase projects:list
firebase hosting:sites:list

# Vercel
vercel ls
vercel domains ls
vercel env ls
```

---

## 🆘 Troubleshooting

### "Firebase target not found"

```bash
# Re-apply targets
firebase target:apply hosting nihongo nihongo-osaka-oaks
```

### "Vercel env var not found"

```bash
# List env vars
vercel env ls

# Add missing var
vercel env add NEXT_PUBLIC_PROFILE_SERVICE_URL production
```

### "Build failed"

```bash
# Clean and rebuild
pnpm clean
pnpm install
pnpm build --filter @platform/nihongo
```

---

## 🎯 Recommended Strategy

**Use Firebase for Nihongo** (LINE LIFF integration):
```bash
cd apps/nihongo
pnpm build
firebase deploy --only hosting:nihongo
```

**Use Vercel for everything else** (better performance):
```bash
cd apps/ledgerlens && vercel --prod
cd apps/veterans && vercel --prod
cd apps/vc-staff && vercel --prod
cd apps/www && vercel --prod
```

---

## ✅ Deployment Checklist

Before deploying:
- [ ] All apps build successfully
- [ ] Environment variables configured
- [ ] Firebase/Vercel CLIs installed
- [ ] Logged in to Firebase/Vercel
- [ ] Profile Service deployed (backend)

After deploying:
- [ ] All URLs accessible
- [ ] Environment variables working
- [ ] Authentication flows work
- [ ] LINE LIFF integration works
- [ ] Analytics configured

---

**Your deployment commands are ready!** 🚀

See `FIREBASE-VERCEL-DEPLOY.md` for detailed documentation.
