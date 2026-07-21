# Quick Start - Test Full Stack (Vercel + Firebase + LIFF)

## Prerequisites Installation

```bash
# Install all required CLIs
npm install -g vercel firebase-tools @line/liff-cli

# Verify installations
vercel --version
firebase --version
liff --version
```

## 1. Quick Local Test

```bash
# From platform root
cd /path/to/platform

# Install dependencies
pnpm install

# Build all apps
pnpm run build

# Start Profile Service
cd services/profile
pnpm dev &
# → http://localhost:3100

# Start Nihongo (LINE app)
cd ../../apps/nihongo
pnpm dev &
# → http://localhost:3000

# Start VC-Staff (Okta app)
cd ../vc-staff
pnpm dev &
# → http://localhost:3001

# Start LedgerLens (Login.gov app)
cd ../ledgerlens
pnpm dev &
# → http://localhost:3002
```

## 2. Deploy to Vercel (3 commands)

```bash
# Login
vercel login

# Deploy all apps
cd apps/ledgerlens && vercel --prod
cd ../veterans && vercel --prod
cd ../vc-staff && vercel --prod
cd ../www && vercel --prod
```

## 3. Deploy to Firebase (2 commands)

```bash
# Login
firebase login

# Deploy Nihongo with LIFF
cd apps/nihongo
pnpm build
firebase deploy --only hosting:nihongo
```

## 4. Setup LIFF CLI (LINE Integration)

```bash
# Initialize LIFF
cd apps/nihongo
liff init
# Enter Channel ID and Secret from LINE Developers Console

# Create LIFF app
liff apps create \
  --name "Nihongo App" \
  --endpoint-url "https://nihongo-osaka-oaks.web.app" \
  --view-type full

# Copy LIFF ID output (1234567890-abcdefgh)
# Add to .env:
echo "NEXT_PUBLIC_LIFF_ID=1234567890-abcdefgh" >> .env.local

# Rebuild and redeploy
pnpm build
firebase deploy --only hosting:nihongo
```

## 5. Test Authentication Flows

### Test LINE Login (LIFF)
1. Open LINE app on mobile
2. Navigate to: https://nihongo-osaka-oaks.web.app
3. Should auto-login with LINE profile
4. Check console for `person_id`

### Test Okta Login
1. Open: https://vc-staff.vercel.app
2. Click "Sign in with Okta"
3. Enter credentials
4. Should redirect with roles

### Test Login.gov
1. Open: https://ledgerlens.vercel.app
2. Click "Login with Login.gov"
3. Complete IAL2 verification
4. Should redirect with `person_id`

## Environment Variables Quick Reference

### Profile Service (Railway/Render)
```bash
DATABASE_URL=postgresql://...
LOGINGOV_CLIENT_ID=...
LOGINGOV_CLIENT_SECRET=...
LINE_CHANNEL_ID=...
LINE_CHANNEL_SECRET=...
OKTA_CLIENT_ID=...
OKTA_CLIENT_SECRET=...
```

### All Apps (Vercel/Firebase)
```bash
NEXT_PUBLIC_PROFILE_SERVICE_URL=https://profile-api.yourdomain.com
NEXT_PUBLIC_LIFF_ID=1234567890-abcdefgh
```

## Troubleshooting

### "LIFF_ID not configured"
```bash
# Check .env.local has LIFF ID
cat apps/nihongo/.env.local

# Or set in Firebase hosting env
firebase hosting:channel:deploy preview --expires 7d
```

### "Profile Service connection refused"
```bash
# Check Profile Service is running
curl https://profile-api.yourdomain.com/health

# Check CORS allows your frontend origin
```

### "LINE login fails"
```bash
# Verify LIFF endpoint URL matches deployment
liff apps list

# Update if needed
liff apps update --liff-id <ID> --endpoint-url https://...
```

## Complete Deployment Commands (Copy-Paste)

```bash
# 1. Build everything
pnpm run build

# 2. Deploy Profile Service (Railway)
cd services/profile
railway up

# 3. Deploy Vercel apps
cd ../../apps/ledgerlens && vercel --prod
cd ../veterans && vercel --prod
cd ../vc-staff && vercel --prod
cd ../www && vercel --prod

# 4. Deploy Firebase + LIFF
cd ../nihongo
pnpm build
firebase deploy --only hosting:nihongo

# Done! 🚀
```

## Health Checks

```bash
# Profile Service
curl https://profile-api.yourdomain.com/health

# Vercel apps
curl https://ledgerlens.vercel.app/api/health
curl https://veterans.vercel.app/api/health
curl https://vc-staff.vercel.app/api/health

# Firebase
curl https://nihongo-osaka-oaks.web.app
```

## URLs Summary

After deployment, you'll have:

- **Profile Service**: https://profile-api.yourdomain.com
- **LedgerLens**: https://ledgerlens.vercel.app (Login.gov)
- **VeteransConnect**: https://veterans.vercel.app (Login.gov)
- **VC-Staff**: https://vc-staff.vercel.app (Okta)
- **Nihongo**: https://nihongo-osaka-oaks.web.app (LINE/LIFF)
- **WWW**: https://www.vercel.app

All apps connect to the same Profile Service for canonical identity!
