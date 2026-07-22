# Deployment Steps - Firebase & Vercel

Step-by-step commands to deploy your apps right now.

---

## ✅ Prerequisites Done

- ✅ Firebase CLI installed (v15.24.0)
- ✅ Vercel CLI installed (v56.4.1)
- ✅ Logged in to Firebase
- ✅ Logged in to Vercel

---

## 🚀 Option 1: Deploy LedgerLens to Vercel (Recommended)

### Step 1: Deploy to Production

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform/apps/ledgerlens
vercel --prod
```

**Answer the prompts:**
- Set up and deploy? **Yes**
- Which scope? **Select your account**
- Link to existing project? **No**
- What's your project's name? **ledgerlens** (or press Enter)
- In which directory is your code located? **./** (press Enter)
- Want to override settings? **No** (press Enter)

### Step 2: Add Environment Variables

```bash
# Add Profile Service URL
vercel env add NEXT_PUBLIC_PROFILE_SERVICE_URL production

# When prompted, paste:
# https://osaka-oaks-profile.up.railway.app

# Add Adobe PDF Client ID
vercel env add NEXT_PUBLIC_ADOBE_PDF_CLIENT_ID production

# When prompted, paste:
# 748457f481b44f6b94ebb44b53eee415
```

### Step 3: Redeploy with Environment Variables

```bash
vercel --prod
```

**Your LedgerLens app will be live at:**
`https://ledgerlens-xxx.vercel.app`

---

## 🔥 Option 2: Deploy to Firebase

### Step 1: Initialize Firebase (if not done)

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform

# Check if already initialized
firebase projects:list
```

### Step 2: Set Firebase Hosting Targets

```bash
# Set target for LedgerLens
firebase target:apply hosting ledgerlens ledgerlens-osaka-oaks

# Set targets for other apps
firebase target:apply hosting nihongo nihongo-osaka-oaks
firebase target:apply hosting veterans veterans-osaka-oaks
firebase target:apply hosting vcstaff vcstaff-osaka-oaks
firebase target:apply hosting www osaka-oaks-www
```

### Step 3: Build App for Static Export

```bash
cd apps/ledgerlens

# Build the app
pnpm build

# Export to static files
pnpm export
```

### Step 4: Deploy to Firebase

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform

# Deploy LedgerLens only
firebase deploy --only hosting:ledgerlens
```

**Your app will be live at:**
`https://ledgerlens-osaka-oaks.web.app`

---

## 🎯 Deploy All Apps to Vercel

### LedgerLens

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform/apps/ledgerlens
vercel --prod
```

### Nihongo

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform/apps/nihongo
vercel --prod

# Add environment variables
vercel env add NEXT_PUBLIC_PROFILE_SERVICE_URL production
vercel env add NEXT_PUBLIC_LIFF_ID production
vercel env add NEXT_PUBLIC_LINE_CHANNEL_ID production

# Redeploy
vercel --prod
```

### Veterans

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform/apps/veterans
vercel --prod

# Add environment variables
vercel env add NEXT_PUBLIC_PROFILE_SERVICE_URL production
vercel env add VA_APPEALS_STATUS_CLIENT_ID production
vercel env add VA_APPEALS_STATUS_CLIENT_SECRET production

# Redeploy
vercel --prod
```

### VC-Staff

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform/apps/vc-staff
vercel --prod

# Add environment variables
vercel env add NEXT_PUBLIC_PROFILE_SERVICE_URL production
vercel env add NEXT_PUBLIC_OKTA_DOMAIN production
vercel env add NEXT_PUBLIC_OKTA_CLIENT_ID production

# Redeploy
vercel --prod
```

### WWW

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform/apps/www
vercel --prod
```

---

## 🔥 Deploy All Apps to Firebase

### Step 1: Build All Apps

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform

# Build and export each app
cd apps/ledgerlens && pnpm build && pnpm export && cd ../..
cd apps/nihongo && pnpm build && pnpm export && cd ../..
cd apps/veterans && pnpm build && pnpm export && cd ../..
cd apps/vc-staff && pnpm build && pnpm export && cd ../..
cd apps/www && pnpm build && pnpm export && cd ../..
```

### Step 2: Deploy All

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform

# Deploy all at once
firebase deploy --only hosting
```

**Your apps will be live at:**
```
https://ledgerlens-osaka-oaks.web.app
https://nihongo-osaka-oaks.web.app
https://veterans-osaka-oaks.web.app
https://vcstaff-osaka-oaks.web.app
https://osaka-oaks-www.web.app
```

---

## 🔍 Check Deployment Status

### Vercel

```bash
# List all deployments
vercel ls

# View deployment logs
vercel logs <deployment-url>

# List domains
vercel domains ls
```

### Firebase

```bash
# List hosting sites
firebase hosting:sites:list

# View deployment history
firebase hosting:channel:list
```

---

## ⚡ Quick Deploy (One Command)

### Vercel - LedgerLens Only

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform/apps/ledgerlens && vercel --prod
```

### Firebase - LedgerLens Only

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform/apps/ledgerlens && pnpm build && pnpm export && cd ../.. && firebase deploy --only hosting:ledgerlens
```

---

## 🐛 Troubleshooting

### "No such file or directory"

Make sure you're in the correct directory:
```bash
pwd
# Should show: /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform
```

### "Project not found" (Vercel)

Create a new project:
```bash
vercel --prod
# Follow prompts to create new project
```

### "Firebase project not found"

List your projects:
```bash
firebase projects:list

# Use a specific project
firebase use <project-id>
```

### Build Errors

Clean and rebuild:
```bash
pnpm clean
pnpm install
pnpm build
```

---

## 📊 Recommended Deployment Strategy

1. **Start with LedgerLens on Vercel** (fastest, easiest)
   ```bash
   cd apps/ledgerlens
   vercel --prod
   ```

2. **Deploy Nihongo to Vercel** (already configured at nihonpractice-z5ms.vercel.app)
   ```bash
   cd apps/nihongo
   vercel --prod
   ```

3. **Deploy other apps as needed**

---

## ✅ Environment Variables Needed

### LedgerLens
- `NEXT_PUBLIC_PROFILE_SERVICE_URL`
- `NEXT_PUBLIC_ADOBE_PDF_CLIENT_ID` = `748457f481b44f6b94ebb44b53eee415`

### Nihongo
- `NEXT_PUBLIC_PROFILE_SERVICE_URL`
- `NEXT_PUBLIC_LIFF_ID` = `2010571572-kPBeDcIs`
- `NEXT_PUBLIC_LINE_CHANNEL_ID` = `2010571572`

### Veterans
- `NEXT_PUBLIC_PROFILE_SERVICE_URL`
- `VA_APPEALS_STATUS_CLIENT_ID`
- `VA_APPEALS_STATUS_CLIENT_SECRET`

### VC-Staff
- `NEXT_PUBLIC_PROFILE_SERVICE_URL`
- `NEXT_PUBLIC_OKTA_DOMAIN`
- `NEXT_PUBLIC_OKTA_CLIENT_ID`

---

## 🎉 Ready to Deploy!

Choose your deployment method and run the commands. Your apps will be live in minutes!

**Recommended:** Start with Vercel for LedgerLens - it's the fastest way to get online.
