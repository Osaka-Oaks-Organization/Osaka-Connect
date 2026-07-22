# Nihongo App Deployment Options

The Nihongo app has **API routes** (`/api/line/webhook`) that require server-side rendering, so it needs a platform that supports Node.js runtime.

---

## ⚠️ Firebase Hosting Limitation

**Issue:** Firebase Hosting only serves static files and cannot run API routes.

**Error:** "Page Not Found" because Firebase expects static HTML files in the `out` directory, but Next.js apps with API routes need a Node.js server.

---

## ✅ Recommended Deployment Options

### Option 1: Vercel (Recommended) ⭐

**Best for Next.js apps with API routes**

**Setup:**
1. Go to https://vercel.com
2. Import from GitHub: `Osaka-Oaks-Organization/Osaka-Connect`
3. Configure:
   - **Root Directory:** `apps/nihongo`
   - **Framework:** Next.js (auto-detected)
   - **Build Command:** (leave default)
   - **Output Directory:** `.next`
4. Deploy

**Advantages:**
- ✅ Built specifically for Next.js
- ✅ API routes work automatically
- ✅ SSR and SSG support
- ✅ Automatic deployments from Git
- ✅ Edge functions support
- ✅ Zero configuration needed

**After setup, deploy with CLI:**
```bash
cd apps/nihongo
vercel --prod
```

---

### Option 2: Firebase Hosting + Cloud Functions

**For Firebase ecosystem integration**

This requires converting the Next.js app to use Firebase Cloud Functions.

**Setup Steps:**

1. **Install Firebase Functions:**
```bash
cd apps/nihongo
npm install firebase-functions firebase-admin
```

2. **Create `functions/` directory:**
```bash
mkdir -p functions
```

3. **Update `firebase.json`:**
```json
{
  "hosting": {
    "public": "public",
    "rewrites": [
      {
        "source": "**",
        "function": "nextjsFunc"
      }
    ]
  },
  "functions": {
    "source": ".",
    "runtime": "nodejs20"
  }
}
```

4. **Create Next.js Cloud Function:**
```javascript
// functions/index.js
const { onRequest } = require("firebase-functions/v2/https");
const next = require("next");

const nextjsServer = next({
  dev: false,
  conf: {
    distDir: ".next",
  },
});

const nextjsHandle = nextjsServer.getRequestHandler();

exports.nextjsFunc = onRequest(async (req, res) => {
  await nextjsServer.prepare();
  return nextjsHandle(req, res);
});
```

5. **Deploy:**
```bash
pnpm build
firebase deploy
```

**Disadvantages:**
- ⚠️ More complex setup
- ⚠️ Cold start delays
- ⚠️ Higher costs for serverless functions
- ⚠️ Limited to Firebase regions

---

### Option 3: Railway / Render / Fly.io

**Alternative platforms with Node.js support**

**Railway:**
```bash
# Install Railway CLI
npm i -g @railway/cli

# Deploy
cd apps/nihongo
railway login
railway init
railway up
```

**Render:**
1. Connect GitHub repo
2. Create new Web Service
3. Set Root Directory: `apps/nihongo`
4. Build Command: `pnpm build`
5. Start Command: `pnpm start`

**Fly.io:**
```bash
# Install Fly CLI
curl -L https://fly.io/install.sh | sh

# Deploy
cd apps/nihongo
fly launch
fly deploy
```

---

### Option 4: Deploy to VPS (DigitalOcean, AWS EC2, etc.)

**Full control but requires server management**

```bash
# On your server
git clone <repo>
cd apps/nihongo
pnpm install
pnpm build
pnpm start

# Use PM2 for process management
npm install -g pm2
pm2 start npm --name "nihongo" -- start
pm2 save
pm2 startup
```

---

## 🎯 Recommended Approach

**For this project, use Vercel:**

1. **Why Vercel:**
   - Built for Next.js
   - API routes work out of the box
   - Zero configuration
   - Automatic deployments
   - Free tier is generous

2. **Setup Steps:**
   ```bash
   # In Vercel Dashboard:
   # 1. New Project
   # 2. Import GitHub repo
   # 3. Set Root Directory: apps/nihongo
   # 4. Deploy
   
   # Then use CLI:
   cd apps/nihongo
   vercel --prod
   ```

3. **Environment Variables:**
   Add in Vercel Dashboard → Settings → Environment Variables:
   ```
   LINE_CHANNEL_SECRET=your_secret
   LINE_CHANNEL_ACCESS_TOKEN=your_token
   NEXT_PUBLIC_LIFF_ID=your_liff_id
   ```

---

## 🔄 Alternative: Remove API Routes for Firebase

If you want to use Firebase Hosting, you can:

1. **Move API logic to separate Firebase Cloud Functions**
2. **Use client-side API calls to Firebase Functions**
3. **Deploy only the frontend to Firebase Hosting**

**Example:**
```bash
# Create separate Cloud Functions
cd apps/nihongo
mkdir cloud-functions
cd cloud-functions
firebase init functions

# Move /api/line/webhook logic to cloud-functions/index.js
# Update frontend to call Firebase Functions URL
# Deploy separately
firebase deploy --only functions
firebase deploy --only hosting
```

---

## 📊 Deployment Comparison

| Platform | API Routes | SSR | Cost | Setup | Speed |
|----------|-----------|-----|------|-------|-------|
| **Vercel** | ✅ | ✅ | Free tier | ⭐ Easy | ⚡ Fast |
| **Firebase + Functions** | ✅ | ✅ | Pay-per-use | ⚠️ Complex | 🐌 Cold starts |
| **Railway** | ✅ | ✅ | $5/mo | ⭐ Easy | ⚡ Fast |
| **Render** | ✅ | ✅ | Free tier | ⭐ Easy | 🐌 Slower |
| **VPS** | ✅ | ✅ | $5-10/mo | ⚠️ Manual | ⚡ Fast |
| **Firebase Hosting** | ❌ | ❌ | Cheap | ⭐ Easy | ⚡ Fast |

---

## ✅ Current Status

**LedgerLens:** ✅ Deployed to Firebase (has API route but we're aware)
**Nihongo:** ⚠️ Needs Vercel or Firebase Functions

**Next Steps:**
1. Set up Vercel project for Nihongo app
2. Configure environment variables
3. Deploy with `vercel --prod`

---

## 🚀 Quick Deploy to Vercel Now

```bash
# Install Vercel CLI (if not installed)
npm i -g vercel

# Login
vercel login

# Deploy
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform/apps/nihongo
vercel --prod
```

Follow the prompts to:
- Link to existing project or create new
- Set Root Directory (if needed)
- Deploy

**That's it! Your API routes will work on Vercel! ✨**
