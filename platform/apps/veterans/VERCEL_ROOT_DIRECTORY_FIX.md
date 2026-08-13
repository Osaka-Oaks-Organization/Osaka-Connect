# 🔧 Vercel Root Directory Configuration - CRITICAL FIX

## ❌ **Current Problem**

Vercel is importing the entire GitLab monorepo but doesn't know which subdirectory to build:

```
GitLab Repo Structure:
/CODE/osaka-oaks-platform/platform/apps/veterans/  ← The actual app
```

Vercel is trying to build from the repo root instead of the app directory.

---

## ✅ **Solution: Configure Root Directory in Vercel**

### Method 1: Vercel Dashboard (Recommended)

#### Step 1: Go to Project Settings

1. Visit: https://vercel.com/jorelfujis-projects/veterans/settings
2. Navigate to **General** tab
3. Scroll to **Root Directory** section

#### Step 2: Set Root Directory

1. Click **Edit** button
2. Enter: `apps/veterans`  
   **OR**  
   Enter: `CODE/osaka-oaks-platform/platform/apps/veterans`  
   (depending on your actual GitLab repo structure)
3. Click **Save**

#### Step 3: Redeploy

```bash
vercel --prod --force
```

---

### Method 2: Check GitLab Repo Structure First

Let's verify the exact path in GitLab:

```bash
# Clone the repo to see structure
git clone git@gitlab.com:osakaoaks/osaka-oaks-project.git /tmp/test-structure
cd /tmp/test-structure
find . -name "vercel.json" -type f
# This will show the exact path from repo root
```

Common patterns:

- If output shows: `./apps/veterans/vercel.json` → Root directory is `apps/veterans`
- If output shows: `./CODE/.../apps/veterans/vercel.json` → Use full path

---

## 🔍 **Diagnosis: Current Error**

```
Error: The Next.js output directory ".next" was not found at
"/vercel/path0/CODE/osaka-oaks-platform/platform/apps/veterans/.next"
```

**Analysis:**

- Vercel **is** finding the correct subdirectory
- But it's building from the repo root, not from `apps/veterans`
- The build command runs in the wrong working directory

**Fix:** Tell Vercel to use `apps/veterans` (or the correct path) as the project root.

---

## 📋 **Step-by-Step Fix**

### Option A: Quick Dashboard Fix

1. **Go to:** https://vercel.com/dashboard
2. **Select:** `veterans` project
3. **Click:** Settings (gear icon)
4. **General Tab:** Find "Root Directory"
5. **Edit:** Set to `apps/veterans` or correct path
6. **Save**
7. **Redeploy:** https://vercel.com/jorelfujis-projects/veterans → Redeploy latest

---

### Option B: Unlink & Relink with Correct Path

If dashboard method doesn't work:

```bash
# 1. Remove current Vercel configuration
rm -rf .vercel

# 2. From the GitLab repo root (if you have it cloned locally)
cd /path/to/osaka-oaks-project

# 3. Link with explicit directory
vercel link --cwd apps/veterans

# 4. Deploy from correct directory
cd apps/veterans
vercel --prod
```

---

### Option C: Create Vercel Project from Scratch

If relinking doesn't work:

1. **Delete existing project** in Vercel dashboard
2. **Import from GitLab** again
3. **During import:**
   - Framework: Next.js
   - Root Directory: `apps/veterans` ✅ **CRITICAL STEP**
   - Build Command: `npm run build`
   - Output Directory: `.next`

---

## 🎯 **Correct Vercel Project Configuration**

Once configured, your project settings should show:

```
Framework Preset:         Next.js
Root Directory:           apps/veterans  ← MUST BE SET
Build Command:            npm run build
Output Directory:         .next
Install Command:          npm install
```

---

## 🧪 **Verify Configuration**

### Check Current Settings

```bash
# View project configuration
vercel inspect https://veterans-lvv1lk329-jorelfujis-projects.vercel.app --wait

# Look for "rootDirectory" in output
```

### Test Build

```bash
# After setting root directory, deploy
vercel --prod --force

# Should see:
# ✓ Build completed
# ✓ Deployment ready
```

---

## ⚠️ **Important Notes**

### GitLab Integration

- If you're using GitLab CI/CD, the `.gitlab-ci.yml` deployment stage needs to account for the monorepo structure
- Current CI config is correct (`vercel pull`, `vercel build`, `vercel deploy`)

### Local Development

- Your local setup is correct (`/Users/.../apps/veterans`)
- The issue is only with Vercel's GitLab import

### Alternative: Separate Git Repo

If monorepo continues causing issues:

1. Create a new GitLab repo: `veterans-app`
2. Move `apps/veterans/*` to repo root
3. Link Vercel to new repo
4. No root directory configuration needed

---

## 🔧 **Quick Fix Commands**

```bash
# 1. Go to Vercel dashboard and set Root Directory to: apps/veterans

# 2. Then redeploy
vercel --prod --force

# 3. Watch deployment
vercel list | head -3
```

---

## 📊 **Expected vs Actual**

### ❌ What's Happening Now

```
Vercel pulls: /CODE/osaka-oaks-platform/platform/
Vercel builds in: /CODE/osaka-oaks-platform/platform/
Looking for: /CODE/.../platform/apps/veterans/.next
Result: ❌ Wrong directory, build fails
```

### ✅ What Should Happen

```
Vercel pulls: /CODE/osaka-oaks-platform/platform/
Vercel CD into: apps/veterans/
Vercel builds in: apps/veterans/
Looking for: apps/veterans/.next
Result: ✅ Correct directory, build succeeds
```

---

## 🎯 **Action Required NOW**

### **Immediate Fix (5 minutes):**

1. Open: https://vercel.com/jorelfujis-projects/veterans/settings
2. Find: "Root Directory" section
3. Click: "Edit"
4. Enter: `apps/veterans`
5. Click: "Save"
6. Run: `vercel --prod --force`

**This will fix your deployment immediately!**

---

## ✅ **Success Criteria**

After applying the fix, you should see:

```bash
$ vercel --prod
✓ Running build in apps/veterans
✓ Build completed
✓ Deployment ready
  Production: https://veterans-<hash>.vercel.app
```

---

## 📝 **Summary**

**Problem:** Vercel building from repo root instead of `apps/veterans`  
**Solution:** Configure Root Directory in Vercel project settings  
**Path:** `apps/veterans` (adjust based on your actual GitLab structure)  
**Action:** Update in Vercel dashboard → Redeploy

🚀 **After this fix, your deployment will succeed!**
