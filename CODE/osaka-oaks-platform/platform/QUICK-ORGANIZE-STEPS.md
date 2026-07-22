# 🚀 Quick Organization Steps - Execute Now

## Current Issues Identified

1. ⚠️ **GitHub repo name:** `Osaka-Connect` (should be `osaka-oaks-platform`)
2. ⚠️ **Vercel duplicate:** Both `ledgerlens` and `osaka-ledgerlens` projects exist
3. ⚠️ **Branch mismatch:** GitHub uses `main`, GitLab uses `master`
4. ⚠️ **Inconsistent naming** across platforms

---

## ✅ Step-by-Step Quick Fix

### Step 1: Delete Duplicate Vercel Project

```bash
# Remove the old duplicate "ledgerlens" project
vercel remove ledgerlens
```

**Or via Dashboard:**
1. Go to: https://vercel.com/jorelfujis-projects/ledgerlens/settings
2. Scroll to **Delete Project**
3. Type project name to confirm
4. Click Delete

---

### Step 2: Rename GitHub Repository

**Manual in GitHub:**
1. Go to: https://github.com/Osaka-Oaks-Organization/Osaka-Connect/settings
2. Find **Repository name**
3. Change to: `osaka-oaks-platform`
4. Click **Rename**

**Then update local remote:**
```bash
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform

# Update the GitHub remote URL
git remote set-url github git@github-osaka-connect:Osaka-Oaks-Organization/osaka-oaks-platform.git

# Verify the change
git remote -v
```

---

### Step 3: Standardize Branch Names

**Option A: Change GitLab default to `main` (Recommended)**

In GitLab:
1. Go to: https://gitlab.com/osaka-oaks-team/osaka-oaks-platform/-/settings/repository
2. Expand **Default branch**
3. Select `main` from dropdown
4. Click Save

**Option B: Sync master to main**

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform

# Ensure main is up to date
git checkout main
git pull origin master
git pull github main

# Push main to both remotes
git push origin main
git push github main

# Update default branch tracking
git branch --set-upstream-to=origin/main main
```

---

### Step 4: Update Firebase Display Names

```bash
# Update display name for consistency
# Note: Project IDs cannot change, only display names

# For LedgerLens (already good: osaka-oaks-ledgerlens)
# No action needed ✅

# For Nihongo (currently: nihongo-quest-40b71)
# Keep using it but update display name in console:
# https://console.firebase.google.com/project/nihongo-quest-40b71/settings/general
```

**In Firebase Console:**
1. Go to each project → Project Settings
2. Update **Public-facing name**:
   - `nihongo-quest-40b71` → Display name: "Osaka Oaks Nihongo"
   - `osaka-oaks-ledgerlens` → Display name: "Osaka Oaks LedgerLens"

---

### Step 5: Rename Vercel Projects (Optional)

**Current state:**
- `nihongo` → Should be `osaka-oaks-nihongo`
- `osaka-ledgerlens` → Should be `osaka-oaks-ledgerlens`

**Option A: Keep current names (Easiest)**
- Just delete duplicate and move on
- Current names are functional

**Option B: Rename by recreating (Clean)**

```bash
# Delete old projects
vercel remove nihongo
vercel remove osaka-ledgerlens

# Create new with correct names
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform/apps/ledgerlens
vercel --prod --yes
# When prompted, name it: osaka-oaks-ledgerlens

cd ../nihongo
vercel --prod --yes
# When prompted, name it: osaka-oaks-nihongo
```

---

### Step 6: Connect Vercel to GitLab

**For LedgerLens:**
1. Go to: https://vercel.com/jorelfujis-projects/osaka-ledgerlens/settings/git
2. Click **Connect Git Repository**
3. Select **GitLab**
4. Repository: `osaka-oaks-team/osaka-oaks-platform`
5. Root Directory: `apps/ledgerlens`
6. Production Branch: `main`

**For Nihongo:**
1. Go to: https://vercel.com/jorelfujis-projects/nihongo/settings/git
2. Same steps as above
3. Root Directory: `apps/nihongo`

---

## 🎯 Recommended Immediate Actions

**Do these now (5 minutes):**

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform

# 1. Delete duplicate Vercel project
vercel remove ledgerlens

# 2. Verify current state
git remote -v
vercel projects ls
firebase projects:list

# 3. Update GitHub remote (after renaming repo in GitHub)
git remote set-url github git@github-osaka-connect:Osaka-Oaks-Organization/osaka-oaks-platform.git

# 4. Verify again
git remote -v
```

---

## 📋 Verification Commands

After completing steps, verify everything:

```bash
# Check Git remotes
git remote -v
# Should show:
# github  git@github-osaka-connect:Osaka-Oaks-Organization/osaka-oaks-platform.git
# origin  git@gitlab.com:osaka-oaks-team/osaka-oaks-platform.git

# Check branches
git branch -a
# Should have main as default on both

# Check Firebase projects
firebase projects:list
# Should show all osaka-oaks-* projects

# Check Vercel projects
vercel projects ls
# Should show:
# - osaka-ledgerlens (or osaka-oaks-ledgerlens)
# - nihongo (or osaka-oaks-nihongo)
# NO duplicate "ledgerlens"

# Check current directory Firebase project
cd apps/ledgerlens
firebase use
# Should show: osaka-oaks-ledgerlens

cd ../nihongo
firebase use
# Should show: nihongo-quest-40b71 (or osaka-oaks-nihongo)
```

---

## 🎨 Clean Naming Convention Summary

**Going forward, use this pattern:**

| Platform | Pattern | Example |
|----------|---------|---------|
| **Git Repos** | `osaka-oaks-[scope]` | `osaka-oaks-platform` |
| **Firebase** | `osaka-oaks-[app]` | `osaka-oaks-ledgerlens` |
| **Vercel** | `osaka-oaks-[app]` | `osaka-oaks-ledgerlens` |
| **Domains** | `[app].osakaconnect.com` | `ledgerlens.osakaconnect.com` |
| **Branches** | `main` (default) | `main`, `feature/[name]` |

---

## ⚠️ Important Notes

1. **GitHub repo rename:** Do this FIRST in GitHub UI, then update local remote
2. **Vercel project names:** Cannot be renamed, only deleted and recreated
3. **Firebase project IDs:** Cannot be changed, but display names can
4. **Always verify** after each step to catch issues early

---

## 🚦 Status Checklist

Mark these off as you complete them:

- [ ] Delete duplicate Vercel `ledgerlens` project
- [ ] Rename GitHub repo to `osaka-oaks-platform`
- [ ] Update local Git remote URL for GitHub
- [ ] Verify both remotes are synced
- [ ] Update Firebase display names
- [ ] Connect Vercel projects to GitLab
- [ ] Set Vercel Root Directory for each app
- [ ] Test deployments from both platforms
- [ ] Update documentation with new URLs

---

## 🆘 If Something Goes Wrong

**Git Remote Issues:**
```bash
# Reset remotes
git remote remove github
git remote add github git@github-osaka-connect:Osaka-Oaks-Organization/osaka-oaks-platform.git
```

**Vercel Issues:**
```bash
# Unlink and relink
cd apps/ledgerlens
rm -rf .vercel
vercel link --yes
```

**Firebase Issues:**
```bash
# Reset Firebase project
firebase use --clear
firebase use --add
# Select correct project from list
```

---

**Ready to execute? Start with Step 1! 🚀**
