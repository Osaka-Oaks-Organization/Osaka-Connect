# Vercel-Neon Integration Setup Guide

Complete guide for connecting your existing Neon project to Vercel with automatic preview branching.

---

## 🎯 What This Integration Does

- **Automatic Preview Branches**: Creates isolated database branch for each PR/preview deployment
- **Environment Variables**: Automatically injects `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, and `PG*` variables
- **Auto Cleanup**: Deletes database branches when Git branches are deleted
- **Zero Manual Work**: No need to copy connection strings to Vercel manually

---

## 📋 Prerequisites

✅ Neon account with project (you have: `osaka-oaks-platform`)
✅ Neon branch (you have: `vercel-dev`)
✅ Vercel account
✅ GitHub/GitLab/Bitbucket repo connected to Vercel

---

## 🔧 Installation Steps

### **Step 1: Start from Neon Console**

1. Go to: https://console.neon.tech
2. Navigate to **Integrations**
3. Click **Add** under **Vercel**
4. Click **Install from Vercel Marketplace**

### **Step 2: Install in Vercel**

1. On Vercel page, click **Install**
2. In the modal, select **Link Existing Neon Account**
3. Click **Continue**

**Alternative path:** 
- Go to Vercel Marketplace → Connectable Accounts section → Neon → Add

### **Step 3: Configure Connection**

1. **Choose Vercel account/projects:**
   - Select specific project or "All projects"
   - Each Neon project connects to exactly one Vercel project

2. **In "Integrate Neon" dialog:**
   - Select your Vercel project (e.g., `ledgerlens`)
   - Choose Neon project: `osaka-oaks-platform`
   - Choose database: `neondb`
   - Choose role: `neondb_owner`

3. **Optional settings:**
   - ✅ **Enable** "Create a branch for your development environment"
     - This creates `vercel-dev` branch (you already have this)
     - Sets Vercel development environment variables
   
   - ✅ **Enable** "Automatically delete obsolete Neon branches" *(recommended)*
     - Cleans up preview branches when Git branches are deleted

4. Click **Connect**, then **Done**

---

## ✅ What Happens After Installation

### **In Neon Console:**

Go to: https://console.neon.tech → Your Project → Branches

You'll see:
- `production` (main) - Your production database
- `vercel-dev` - Development branch (already exists)
- `preview/feature-xyz` - Preview branches created automatically for PRs

### **In Vercel:**

Go to: Vercel Dashboard → Your Project → Settings → Environment Variables

You'll see these variables automatically added:

**Production Environment:**
```
DATABASE_URL              = postgresql://...pooler.../neondb
DATABASE_URL_UNPOOLED     = postgresql://.../neondb
POSTGRES_URL              = (same as DATABASE_URL)
POSTGRES_PRISMA_URL       = (same as DATABASE_URL)
POSTGRES_URL_NON_POOLING  = (same as DATABASE_URL_UNPOOLED)
PGHOST                    = ep-lucky-pine-axoa2sjw.c-4.us-east-2.aws.neon.tech
PGPORT                    = 5432
PGDATABASE                = neondb
PGUSER                    = neondb_owner
PGPASSWORD                = npg_qrFT43PEtbIx
```

**Development Environment:**
- Same variables pointing to `vercel-dev` branch

**Preview Environment:**
- Variables injected dynamically per deployment
- Each preview gets its own `preview/<branch-name>` database

---

## 🔄 How Preview Branching Works

### **Workflow:**

```mermaid
graph LR
    A[Push to feature branch] --> B[Vercel triggers preview deployment]
    B --> C[Neon creates preview/<branch> database]
    C --> D[Vercel injects DATABASE_URL for that branch]
    D --> E[Build runs with isolated database]
    E --> F[Preview deployment ready]
```

### **Example:**

1. **You create a Git branch:**
   ```bash
   git checkout -b feature/add-ledger-reports
   git push origin feature/add-ledger-reports
   ```

2. **Vercel creates preview deployment:**
   - URL: `ledgerlens-git-feature-add-ledger-reports-yourteam.vercel.app`

3. **Integration creates Neon branch automatically:**
   - Branch name: `preview/feature-add-ledger-reports`
   - Parent: `production`
   - Copied data: Empty or from parent (depending on settings)

4. **Environment variables injected for this preview only:**
   ```
   DATABASE_URL=postgresql://...ep-...preview-branch.../neondb
   ```

5. **When you delete the Git branch:**
   - Next preview deployment triggers cleanup
   - `preview/feature-add-ledger-reports` deleted from Neon

---

## 🛠️ Automatic Schema Migrations for Previews

If you're using Prisma or another ORM, add migration commands to Vercel build:

### **Configure in Vercel:**

1. Go to: Vercel Dashboard → Settings → **Build and Deployment Settings**
2. Find **Build Command**
3. Enable **Override**
4. Add build commands with migrations:

**For Prisma:**
```bash
npx prisma migrate deploy && npm run build
```

**For Drizzle:**
```bash
npm run db:push && npm run build
```

**For raw SQL migrations:**
```bash
psql $DATABASE_URL < migrations/schema.sql && npm run build
```

This ensures:
- Schema changes in your PR are applied to the preview database
- Each preview tests with the correct schema
- Production database is never touched

---

## 🎛️ Managing the Integration

### **Customize Environment Variables**

By default, integration sets both modern and legacy Postgres variables. To customize:

1. Go to: Neon Console → Integrations → **Manage** → **Settings**
2. Select which variables to inject:
   - `DATABASE_URL`, `DATABASE_URL_UNPOOLED` (modern)
   - `PGHOST`, `PGUSER`, `PGDATABASE`, etc. (legacy)
3. Click **Save changes**

### **Password Rotation**

When you rotate password in Neon:

1. Neon Console → Connection Details → **Reset password**
2. Integration automatically syncs to Vercel environment variables

If old credentials persist:
- Neon Console → Integrations → Manage → Settings → **Save changes** (force resync)

### **Branch Cleanup Options**

**Automatic (Recommended):**
- Enable during setup: "Automatically delete obsolete Neon branches"
- Cleanup happens when Git branch is deleted
- Runs on next preview deployment

**Manual cleanup:**
- Individual: Neon Console → Integrations → Manage → Branches → 🗑️
- Bulk: Click **Delete all**
- CLI: `neon branches delete preview/feature-name`

**Important:**
- ⚠️ Don't rename Git or Neon branches (breaks cleanup logic)
- ⚠️ Don't create child branches on preview branches (prevents deletion)

---

## 🚨 Troubleshooting

### **Environment Variable Conflicts**

**Error:** "Failed to set environment variables"

**Solution:**
1. Go to Vercel → Settings → Environment Variables
2. Delete or rename existing:
   - `DATABASE_URL`
   - `PGHOST`, `PGUSER`, `PGDATABASE`, `PGPASSWORD`
3. Retry integration setup

### **Integration Stops Working**

**Issue:** Preview branches no longer created

**Cause:** PostgreSQL role was deleted

**Solution:**
1. Option A: Reinstall integration with valid role
2. Option B: Change role in Neon Console → Integrations → Manage → Settings

### **Preview Deployment Database Empty**

**Issue:** Preview database has no data

**Expected behavior:** Preview branches start empty by default

**Solutions:**
- Option A: Seed data in build command
- Option B: Create preview branch from parent with data
- Option C: Add seed script to `package.json`:
  ```json
  {
    "scripts": {
      "db:seed": "tsx prisma/seed.ts"
    }
  }
  ```
  Then in Vercel build: `npm run db:seed && npm run build`

### **Schema Migrations Not Applied**

**Issue:** Preview deployment fails with schema errors

**Cause:** Build command doesn't include migrations

**Solution:** Add to Vercel build command:
```bash
npx prisma migrate deploy && npm run build
```

---

## 🔐 Security Best Practices

### **1. Use Different Credentials for Prod vs Preview**

Your current setup:
- ✅ Production uses `production` branch
- ✅ Dev uses `vercel-dev` branch
- ✅ Previews use `preview/*` branches (isolated)

### **2. Rotate Exposed Password**

Your password (`npg_qrFT43PEtbIx`) is in this chat. To rotate:

1. **In Neon Console:**
   - Connection Details → Reset password
   - Integration auto-syncs to Vercel

2. **Update local files:**
   ```bash
   # Update ~/.pgpass
   nano ~/.pgpass
   # Replace password in connection string
   
   # Update .env.local
   cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform/apps/ledgerlens
   nano .env.local
   # Replace DATABASE_URL and DATABASE_URL_UNPOOLED
   
   # Get new values from Neon CLI
   neon cs vercel-dev --pooled
   neon cs vercel-dev
   ```

### **3. Use Branch Protection**

Protect your `production` branch from accidental changes:

1. Neon Console → Settings → **Branch Protection**
2. Enable protection for `production`
3. Require explicit confirmation for dangerous operations

### **4. Limit Role Permissions**

Create separate roles for different environments:

```sql
-- Production role (full access)
CREATE ROLE app_production WITH LOGIN PASSWORD '...';
GRANT ALL ON ALL TABLES IN SCHEMA public TO app_production;

-- Preview role (limited)
CREATE ROLE app_preview WITH LOGIN PASSWORD '...';
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO app_preview;
-- No DROP, TRUNCATE, ALTER permissions
```

---

## 📊 Monitoring Preview Branches

### **Via Neon Console:**

Neon Console → Branches → View all preview branches

Shows:
- Branch name
- Parent branch
- Created timestamp
- Compute size
- Status (active/idle)

### **Via Neon CLI:**

```bash
# List all branches
neon branches list

# Filter preview branches
neon branches list | grep preview

# Get branch details
neon branches get preview/feature-name

# Delete old previews
neon branches delete preview/old-feature
```

---

## 🎯 Testing the Integration

### **1. Create a Test Feature Branch**

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform/apps/ledgerlens

# Create and push feature branch
git checkout -b test/preview-integration
echo "# Test Preview" >> README.md
git add README.md
git commit -m "test: preview branching integration"
git push origin test/preview-integration
```

### **2. Check Vercel**

1. Go to Vercel Dashboard
2. Find the preview deployment for `test/preview-integration`
3. Check deployment logs for migration output
4. Visit preview URL

### **3. Check Neon**

1. Go to Neon Console → Branches
2. Look for `preview/test-preview-integration`
3. Verify it was created automatically

### **4. Verify Environment Variables**

In Vercel deployment logs, you should see:
```
✓ Environment variables loaded
✓ DATABASE_URL: postgresql://...preview-test-preview-integration...
```

### **5. Test Cleanup**

```bash
# Delete Git branch
git checkout main
git branch -D test/preview-integration
git push origin --delete test/preview-integration

# Create another preview to trigger cleanup
git checkout -b test/cleanup-trigger
echo "# Trigger cleanup" >> README.md
git add README.md
git commit -m "test: trigger cleanup"
git push origin test/cleanup-trigger

# Check Neon Console
# preview/test-preview-integration should be deleted
```

---

## 📚 Related Documentation

- **`ENV-TEMPLATE.md`** - Local environment setup
- **`NEON-CLI-SETUP.md`** - Neon CLI usage
- **`LOCAL-SETUP.md`** - Local development guide
- **`DATABASE-SETUP.md`** - Database schema

---

## 🆘 Need Help?

**Neon Discord:** https://discord.gg/neon
**Vercel Discord:** https://discord.gg/vercel
**GitHub Issues:** Your repo issues for project-specific questions

---

## ✅ Summary Checklist

After setup, verify:

- [ ] Integration installed in Vercel
- [ ] Neon project connected
- [ ] `vercel-dev` branch exists
- [ ] Environment variables in Vercel (Production, Development)
- [ ] Auto-cleanup enabled
- [ ] Build command includes migrations
- [ ] Test preview created successfully
- [ ] Test preview cleaned up after branch deletion
- [ ] Local `.env.local` matches Vercel production variables

---

**Official Docs:**
- Neon Integration: https://neon.tech/docs/guides/vercel
- Vercel Deployments: https://vercel.com/docs/deployments
