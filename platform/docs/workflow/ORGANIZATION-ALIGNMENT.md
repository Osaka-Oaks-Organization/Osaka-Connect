# 🗂️ Organization & Naming Alignment Plan

## 📊 Current State Analysis

### Git Repositories

| Remote | URL | Branch Structure |
|--------|-----|------------------|
| **GitHub** | `git@github-osaka-connect:Osaka-Oaks-Organization/Osaka-Connect.git` | main, feature branches |
| **GitLab (origin)** | `git@gitlab.com:osaka-oaks-team/osaka-oaks-platform.git` | master, feature branches |

**Issues:**
- ⚠️ Different repository names (Osaka-Connect vs osaka-oaks-platform)
- ⚠️ Different default branches (GitHub: main, GitLab: master)
- ⚠️ Inconsistent naming convention

---

### Firebase Projects

| Display Name | Project ID | Current Use | Status |
|--------------|-----------|-------------|--------|
| **Healthystart** | `healthystart-69fb1` | Veterans app? | Unused |
| **Nihongo Quest** | `nihongo-quest-40b71` | Nihongo app | ✅ Active |
| **osaka-oaks-ledgerlens** | `osaka-oaks-ledgerlens` | LedgerLens app | ✅ Active |

**Issues:**
- ⚠️ Inconsistent naming (some with suffix, some without)
- ⚠️ Unclear which projects are for which apps

---

### Vercel Projects

| Project Name | Production URL | Status |
|--------------|----------------|--------|
| **nihongo** | `nihongo-jorelfujis-projects.vercel.app` | ✅ Active |
| **osaka-ledgerlens** | `osaka-ledgerlens-jorelfujis-projects.vercel.app` | ✅ Active |
| **ledgerlens** | `ledgerlens-jorelfujis-projects.vercel.app` | ⚠️ Duplicate! |
| **profile** | `profile-eight-mocha.vercel.app` | Active |
| **chatbot** | -- | Inactive |

**Issues:**
- ⚠️ **DUPLICATE:** Both `ledgerlens` and `osaka-ledgerlens` exist
- ⚠️ Inconsistent naming with Firebase

---

## ✅ Recommended Organization Structure

### Naming Convention

**Pattern:** `osaka-oaks-[app-name]`

**Rationale:**
- Consistent across all platforms
- Clear ownership (osaka-oaks team)
- Easy to identify in dashboards
- Matches GitLab repository structure

---

### Target State

#### Git Repositories

**Option A: Align to GitLab naming (Recommended)**
```
GitHub:  osaka-oaks-team/osaka-oaks-platform
GitLab:  osaka-oaks-team/osaka-oaks-platform
```

**Option B: Align to GitHub naming**
```
GitHub:  Osaka-Oaks-Organization/Osaka-Connect
GitLab:  Osaka-Oaks-Organization/Osaka-Connect
```

**Recommendation:** Use Option A (lowercase, consistent with GitLab)

---

#### Firebase Projects

| App | Project ID | Display Name |
|-----|-----------|--------------|
| **LedgerLens** | `osaka-oaks-ledgerlens` | Osaka Oaks LedgerLens |
| **Nihongo** | `osaka-oaks-nihongo` | Osaka Oaks Nihongo |
| **Veterans** | `osaka-oaks-veterans` | Osaka Oaks Veterans |
| **VC Staff** | `osaka-oaks-vc-staff` | Osaka Oaks VC Staff |
| **WWW** | `osaka-oaks-www` | Osaka Oaks Marketing |

---

#### Vercel Projects

| App | Project Name | Production Domain |
|-----|--------------|-------------------|
| **LedgerLens** | `osaka-oaks-ledgerlens` | `ledgerlens.osakaconnect.com` |
| **Nihongo** | `osaka-oaks-nihongo` | `nihongo.osakaconnect.com` |
| **Veterans** | `osaka-oaks-veterans` | `veterans.osakaconnect.com` |
| **VC Staff** | `osaka-oaks-vc-staff` | `vc-staff.osakaconnect.com` |
| **WWW** | `osaka-oaks-www` | `osakaconnect.com` |

---

## 🔧 Implementation Steps

### Step 1: Rename GitHub Repository

**From:** `Osaka-Oaks-Organization/Osaka-Connect`  
**To:** `Osaka-Oaks-Organization/osaka-oaks-platform`

**In GitHub:**
1. Go to: https://github.com/Osaka-Oaks-Organization/Osaka-Connect
2. Click **Settings**
3. Repository name: Change to `osaka-oaks-platform`
4. Click **Rename**

**Update local remote:**
```bash
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform

# Update GitHub remote URL
git remote set-url github git@github-osaka-connect:Osaka-Oaks-Organization/osaka-oaks-platform.git

# Verify
git remote -v
```

---

### Step 2: Align Branch Names

**Issue:** GitHub uses `main`, GitLab uses `master`

**Solution: Standardize on `main`**

**In GitLab:**
1. Go to: https://gitlab.com/osaka-oaks-team/osaka-oaks-platform
2. Settings → Repository → Default branch
3. Change from `master` to `main`

**Local:**
```bash
# If you want to rename master to main locally
git branch -m master main
git push origin main
git push github main

# Update default branch tracking
git branch --set-upstream-to=origin/main main
```

---

### Step 3: Rename Firebase Projects

**Firebase doesn't allow project ID changes**, but you can:

**Option A: Update Display Names (Easy)**
```bash
# Using Firebase Console
# Go to Project Settings → General → Public-facing name

# LedgerLens
firebase projects:update osaka-oaks-ledgerlens \
  --display-name "Osaka Oaks LedgerLens"

# Nihongo (rename from nihongo-quest-40b71)
firebase projects:update nihongo-quest-40b71 \
  --display-name "Osaka Oaks Nihongo"
```

**Option B: Create New Projects with Correct Names (Clean slate)**
```bash
# Create new projects
firebase projects:create osaka-oaks-ledgerlens --display-name "Osaka Oaks LedgerLens"
firebase projects:create osaka-oaks-nihongo --display-name "Osaka Oaks Nihongo"
firebase projects:create osaka-oaks-veterans --display-name "Osaka Oaks Veterans"
firebase projects:create osaka-oaks-vc-staff --display-name "Osaka Oaks VC Staff"
firebase projects:create osaka-oaks-www --display-name "Osaka Oaks Marketing"

# Then migrate data from old projects
```

**Recommendation:** Start with Option A (update display names), create new projects later if needed.

---

### Step 4: Rename/Consolidate Vercel Projects

**Issue:** Duplicate `ledgerlens` and `osaka-ledgerlens`

**Solution:**

**4.1. Delete Duplicate Project**
```bash
# Delete the old "ledgerlens" project
vercel remove ledgerlens
```

Or in Dashboard:
1. Go to: https://vercel.com/jorelfujis-projects/ledgerlens
2. Settings → Advanced → Delete Project

**4.2. Rename Vercel Projects**

Vercel doesn't allow project name changes, so create new projects with correct names:

```bash
# For LedgerLens (keep osaka-ledgerlens, it's already correct)
# Already: osaka-ledgerlens ✅

# For Nihongo (rename to osaka-oaks-nihongo)
cd apps/nihongo
vercel link --project osaka-oaks-nihongo
vercel --prod
```

Or recreate all with consistent naming:
```bash
# Delete old projects
vercel remove nihongo
vercel remove osaka-ledgerlens
vercel remove ledgerlens

# Create new projects with correct names
cd apps/ledgerlens
vercel --prod --name osaka-oaks-ledgerlens

cd ../nihongo
vercel --prod --name osaka-oaks-nihongo
```

---

### Step 5: Update Project Configurations

**5.1. Update Firebase Configs**

**LedgerLens:**
```bash
cd apps/ledgerlens
firebase use osaka-oaks-ledgerlens
```

**Nihongo:**
```bash
cd apps/nihongo
# If keeping old project
firebase use nihongo-quest-40b71

# Or if created new project
firebase use osaka-oaks-nihongo
```

**5.2. Update Vercel Links**

```bash
# LedgerLens
cd apps/ledgerlens
vercel link --project osaka-oaks-ledgerlens

# Nihongo
cd apps/nihongo
vercel link --project osaka-oaks-nihongo
```

---

### Step 6: Update Documentation

Update all references in:
- README.md files
- DEPLOYMENT-GUIDE.md
- package.json names
- Environment variable documentation

---

## 🚀 Quick Implementation Script

```bash
#!/bin/bash
# Run from platform root

cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform

echo "Step 1: Update GitHub remote URL"
git remote set-url github git@github-osaka-connect:Osaka-Oaks-Organization/osaka-oaks-platform.git

echo "Step 2: Verify remotes"
git remote -v

echo "Step 3: Update Firebase project aliases"
cd apps/ledgerlens
firebase use osaka-oaks-ledgerlens
cd ../nihongo
firebase use nihongo-quest-40b71  # Or osaka-oaks-nihongo if you create new project

echo "Step 4: Remove duplicate Vercel projects"
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform
vercel remove ledgerlens --yes

echo "Step 5: Link correct Vercel projects"
cd apps/ledgerlens
vercel link --project osaka-oaks-ledgerlens --yes
cd ../nihongo
vercel link --project osaka-oaks-nihongo --yes

echo "✅ Organization complete!"
```

---

## 📋 Verification Checklist

After implementation, verify:

### Git
- [ ] Both remotes have matching repository names
- [ ] Default branch is `main` on both platforms
- [ ] All branches are synced

### Firebase
- [ ] All projects follow `osaka-oaks-[app]` naming
- [ ] Display names are consistent
- [ ] Each app linked to correct project

### Vercel
- [ ] No duplicate projects
- [ ] All projects follow `osaka-oaks-[app]` naming
- [ ] GitLab integration connected
- [ ] Custom domains configured

### Documentation
- [ ] README updated with correct URLs
- [ ] Deployment guides reflect new names
- [ ] Environment variables documented

---

## 🎯 Final Structure

```
Git Repositories:
├── GitHub:  osaka-oaks-team/osaka-oaks-platform
└── GitLab:  osaka-oaks-team/osaka-oaks-platform
    Branch: main (default on both)

Firebase Projects:
├── osaka-oaks-ledgerlens    (LedgerLens)
├── osaka-oaks-nihongo       (Nihongo)
├── osaka-oaks-veterans      (Veterans)
├── osaka-oaks-vc-staff      (VC Staff)
└── osaka-oaks-www           (Marketing)

Vercel Projects:
├── osaka-oaks-ledgerlens    → ledgerlens.osakaconnect.com
├── osaka-oaks-nihongo       → nihongo.osakaconnect.com
├── osaka-oaks-veterans      → veterans.osakaconnect.com
├── osaka-oaks-vc-staff      → vc-staff.osakaconnect.com
└── osaka-oaks-www           → osakaconnect.com
```

---

## 🔗 Custom Domains (Future)

Once organized, add custom domains:

**In Vercel:**
1. Project Settings → Domains
2. Add domain: `ledgerlens.osakaconnect.com`
3. Configure DNS:
   ```
   CNAME ledgerlens cname.vercel-dns.com
   ```

**In Firebase:**
1. Hosting → Add custom domain
2. Follow verification steps

---

## 📞 Next Actions

**Immediate (Do Now):**
1. ✅ Delete duplicate Vercel `ledgerlens` project
2. ✅ Rename GitHub repo to `osaka-oaks-platform`
3. ✅ Update local Git remote URLs

**Short-term (This Week):**
4. Update Firebase display names
5. Standardize on `main` branch
6. Link all Vercel projects to GitLab

**Long-term (Next Sprint):**
7. Create new Firebase projects with correct IDs
8. Migrate data to new Firebase projects
9. Set up custom domains
10. Update all documentation

---

## ⚠️ Important Notes

1. **Firebase Project IDs cannot be changed** - you can only change display names or create new projects
2. **Vercel Project Names cannot be renamed** - must delete and recreate or keep as-is
3. **GitHub repo rename is instant** but requires local remote update
4. **Always test deployments** after any naming changes

---

**Would you like me to execute any of these steps now?**
