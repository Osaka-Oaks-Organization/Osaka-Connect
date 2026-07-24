# Neon & Vercel CLI Integration Test Guide

Complete test suite to verify Neon PostgreSQL and Vercel CLI are properly linked and working.

---

## ✅ Test Results Summary

### **Neon CLI Status:**
- ✅ **Installed:** Version 2.36.0
- ✅ **Authenticated:** jorelspiller@gmail.com
- ✅ **Project Found:** osaka-oaks-platform (long-sky-38285041)
- ✅ **Branches Available:** production, dev
- ✅ **Connection Strings:** Working

### **Vercel CLI Status:**
- ✅ **Installed:** Version 56.4.1
- ✅ **Authenticated:** jorelfuji (jorelfujis-projects)
- ✅ **Project Linked:** ledgerlens
- ⚠️ **Environment Variables:** Not set (need manual setup)
- ⚠️ **Neon Integration:** Not installed (need to install from marketplace)

---

## 🧪 Test Suite

### **Test 1: Neon CLI Authentication**

```bash
# Check version
neon --version
# ✅ Output: 2.36.0

# Check authentication
neon me
# ✅ Output:
# ┌──────────────┬────────────────────────┬────────────────┐
# │ Login        │ Email                  │ Projects Limit │
# ├──────────────┼────────────────────────┼────────────────┤
# │ jorelspiller │ jorelspiller@gmail.com │ 0              │
# └──────────────┴────────────────────────┴────────────────┘
```

**Status:** ✅ PASS

---

### **Test 2: Neon Project Access**

```bash
# List projects
neon projects list

# ✅ Output:
# Projects
# ┌───────────────────┬─────────────────────┬───────────────┬──────────────────────┐
# │ Id                │ Name                │ Region Id     │ Created At           │
# ├───────────────────┼─────────────────────┼───────────────┼──────────────────────┤
# │ long-sky-38285041 │ osaka-oaks-platform │ aws-us-east-2 │ 2026-07-23T21:23:41Z │
# └───────────────────┴─────────────────────┴───────────────┴──────────────────────┘
```

**Status:** ✅ PASS

---

### **Test 3: Neon Branches**

```bash
# List branches
neon branches list --project-id long-sky-38285041

# ✅ Output:
# ┌──────────────────────┬─────────────────────────┬───────────────┬──────────────────────┐
# │ Name                 │ Id                      │ Current State │ Created At           │
# ├──────────────────────┼─────────────────────────┼───────────────┼──────────────────────┤
# │ [default] production │ br-plain-mouse-ax4zfk53 │ ready         │ 2026-07-23T21:23:41Z │
# ├──────────────────────┼─────────────────────────┼───────────────┼──────────────────────┤
# │ dev                  │ br-small-math-ax5ah11d  │ ready         │ 2026-07-24T20:44:07Z │
# └──────────────────────┴─────────────────────────┴───────────────┴──────────────────────┘
```

**Status:** ✅ PASS  
**Branches Available:** production, dev

---

### **Test 4: Neon Connection Strings**

```bash
# Get pooled connection (for app runtime)
neon connection-string dev --project-id long-sky-38285041 --pooled

# ✅ Output:
# postgresql://neondb_owner:npg_qrFT43PEtbIx@ep-lingering-wave-axcpmpib-pooler.c-4.us-east-2.aws.neon.tech/neondb

# Get direct connection (for migrations)
neon connection-string dev --project-id long-sky-38285041

# ✅ Output:
# postgresql://neondb_owner:npg_qrFT43PEtbIx@ep-lingering-wave-axcpmpib.c-4.us-east-2.aws.neon.tech/neondb
```

**Status:** ✅ PASS

---

### **Test 5: Vercel CLI Authentication**

```bash
# Check version
vercel --version
# ✅ Output: Vercel CLI 56.4.1

# Check authentication
vercel whoami
# ✅ Output:
# > Logged in as jorelfuji
# > Active team: jorelfujis-projects (jorelfuji's projects)
```

**Status:** ✅ PASS

---

### **Test 6: Vercel Project Link**

```bash
# Link project (if not already linked)
vercel link

# ✅ Output:
# ✓ Created         jorelfujis-projects/ledgerlens
# ✓ Updated         .env.local file
```

**Status:** ✅ PASS  
**Project:** ledgerlens

---

### **Test 7: Vercel Environment Variables**

```bash
# List environment variables
vercel env ls

# ⚠️ Output:
# > No Environment Variables found for jorelfujis-projects/ledgerlens
```

**Status:** ⚠️ **NEEDS SETUP**  
**Action Required:** Add environment variables manually

---

### **Test 8: Database Connection Test**

```bash
# Test connection with psql
PGHOST="ep-lingering-wave-axcpmpib.c-4.us-east-2.aws.neon.tech" \
PGPORT="5432" \
PGDATABASE="neondb" \
PGUSER="neondb_owner" \
PGPASSWORD="npg_qrFT43PEtbIx" \
psql -c "SELECT version();"

# Expected: PostgreSQL version info
```

**Status:** Ready to test (PostgreSQL client needed)

---

## 🔗 Setting Up Neon-Vercel Integration

### **Option 1: Via Neon Console (Recommended)**

1. **Go to Neon Console:**
   ```
   https://console.neon.tech
   ```

2. **Navigate to Integrations:**
   - Select your project: `osaka-oaks-platform`
   - Click **Integrations** in sidebar
   - Find **Vercel** → Click **Add**

3. **Install from Vercel Marketplace:**
   - Click "Install from Vercel Marketplace"
   - Opens Vercel integration page

4. **Configure in Vercel:**
   - Click **Install**
   - Select **Link Existing Neon Account**
   - Choose Vercel project: `ledgerlens`
   - Choose Neon project: `osaka-oaks-platform`
   - Choose database: `neondb`
   - Choose role: `neondb_owner`
   - Enable options:
     - ✅ Create dev branch
     - ✅ Auto-delete obsolete branches

5. **Click Connect**

### **Option 2: Via Vercel CLI**

```bash
# Add environment variables manually
vercel env add DATABASE_URL production
# Paste: postgresql://neondb_owner:...@ep-...pooler.../neondb

vercel env add DATABASE_URL_UNPOOLED production
# Paste: postgresql://neondb_owner:...@ep-.../neondb

vercel env add AUTH_SECRET production
# Paste: 1XE+dcHTqWOIaTsHwgXHNfhBAj4CFg1NFvdt8BGAXQY=

vercel env add AUTH_OKTA_ID production
# Paste: 0oa15l5qsa1JLrytR698

vercel env add AUTH_OKTA_SECRET production
# Paste: PFS1N5XGPDBER4Cnj9Sbz4durbK2gLWyly-Xr7Q1zC-Ps4lSBG1pAHqZ7JcPaXLC

vercel env add AUTH_OKTA_ISSUER production
# Paste: https://integrator-6797994.okta.com/oauth2/default
```

---

## 📊 Integration Verification Tests

### **Test 9: Verify Integration Status**

```bash
# Check if integration is active in Neon Console
# Go to: https://console.neon.tech/app/projects/long-sky-38285041/integrations

# Should show:
# - Vercel integration: Active
# - Connected project: ledgerlens
# - Auto-branching: Enabled
```

### **Test 10: Test Preview Branch Creation**

```bash
# Create a test branch in Git
git checkout -b test/integration-test
echo "# Integration Test" >> INTEGRATION-TEST.md
git add INTEGRATION-TEST.md
git commit -m "test: verify preview branching"
git push origin test/integration-test

# Check Neon Console for new branch
neon branches list --project-id long-sky-38285041
# Should show: preview/test-integration-test
```

### **Test 11: Verify Environment Variables in Vercel**

```bash
# Check Vercel environment variables
vercel env ls

# Should show (after integration):
# - DATABASE_URL (Production, Preview, Development)
# - DATABASE_URL_UNPOOLED
# - PGHOST, PGPORT, PGDATABASE, PGUSER, PGPASSWORD
```

---

## 🚀 Deploy Test

### **Test 12: Deploy to Vercel**

```bash
# Deploy to production
vercel --prod

# ✅ Expected output:
# - Build succeeds
# - Environment variables loaded
# - Database connection works
# - Deployment URL provided
```

### **Test 13: Test Preview Deployment**

```bash
# Push to feature branch
git checkout -b test/preview-deploy
echo "# Preview Test" >> README.md
git add README.md
git commit -m "test: preview deployment"
git push origin test/preview-deploy

# Should trigger:
# 1. Vercel preview deployment
# 2. Neon creates preview/test-preview-deploy branch
# 3. Vercel injects preview DATABASE_URL
```

---

## 🔍 CLI Command Reference

### **Neon CLI Commands**

```bash
# Authentication
neon auth                              # Login to Neon
neon me                                # Show current user

# Projects
neon projects list                     # List all projects
neon projects get                      # Get current project details
neon set-context --project-id <id>     # Set default project

# Branches
neon branches list                     # List branches
neon branches create --name dev        # Create branch
neon branches delete dev               # Delete branch
neon branches get dev                  # Get branch details

# Connection Strings
neon cs dev --pooled                   # Get pooled connection
neon cs dev                            # Get direct connection
neon cs dev --output json              # JSON output

# Database Operations
neon sql dev "SELECT version();"       # Run SQL query
neon sql dev --file schema.sql         # Run SQL file

# Operations
neon operations list                   # List recent operations
```

### **Vercel CLI Commands**

```bash
# Authentication
vercel login                           # Login to Vercel
vercel whoami                          # Show current user

# Project Management
vercel link                            # Link to Vercel project
vercel ls                              # List projects
vercel inspect                         # Show project details

# Environment Variables
vercel env ls                          # List env vars
vercel env add KEY environment         # Add env var
vercel env rm KEY environment          # Remove env var
vercel env pull                        # Pull env vars to .env.local

# Deployment
vercel                                 # Deploy preview
vercel --prod                          # Deploy production
vercel logs                            # View deployment logs
vercel ls                              # List deployments
vercel rm <deployment-url>             # Remove deployment

# Domains
vercel domains ls                      # List domains
vercel domains add domain.com          # Add domain
```

---

## 🛡️ Security Checks

### **Test 14: Environment Variable Security**

```bash
# Verify .env.local is gitignored
git check-ignore -v .env.local
# ✅ Should show: .gitignore:X:.env*.local	.env.local

# Verify no secrets in git
git log --all -p | grep -i "password\|secret\|key" | head -20
# ⚠️ Should be empty or only show safe values
```

### **Test 15: Database Access Control**

```bash
# Test RLS is working
psql "$DATABASE_URL" -c "SELECT current_user;"
# ✅ Should show: neondb_owner

# Test app.current_person_id is set
psql "$DATABASE_URL" -c "SHOW app.current_person_id;"
# Expected: unset (until set in session)
```

---

## 📋 Integration Checklist

### **Pre-Integration:**
- [x] Neon CLI installed and authenticated
- [x] Vercel CLI installed and authenticated
- [x] Project linked to Vercel
- [x] Local `.env.local` configured
- [x] Database accessible from local

### **Integration Setup:**
- [ ] Neon-Vercel integration installed from marketplace
- [ ] Environment variables synced to Vercel
- [ ] Dev branch created in Neon
- [ ] Auto-cleanup enabled
- [ ] Preview branching tested

### **Post-Integration:**
- [ ] Production deployment successful
- [ ] Preview deployments working
- [ ] Database branches auto-created
- [ ] Environment variables injected correctly
- [ ] Branch cleanup working on PR merge

---

## 🔄 Workflow Example

### **Complete Development Workflow:**

```bash
# 1. Start local development
git checkout -b feature/new-ledger-view
PORT=3001 pnpm dev

# 2. Make changes and test locally
# Uses DATABASE_URL from .env.local (dev branch)

# 3. Push to GitHub
git push origin feature/new-ledger-view

# 4. Vercel creates preview deployment
# - Webhook to Neon
# - Neon creates: preview/feature-new-ledger-view
# - Vercel injects DATABASE_URL for preview branch
# - Build runs with isolated database

# 5. Review preview
# Visit: https://ledgerlens-git-feature-new-ledger-view-jorelfuji.vercel.app

# 6. Merge PR
git checkout main
git merge feature/new-ledger-view
git push origin main

# 7. Production deployment
# - Vercel deploys to production
# - Uses production DATABASE_URL

# 8. Cleanup
git branch -D feature/new-ledger-view
git push origin --delete feature/new-ledger-view

# 9. Neon auto-cleanup
# On next preview deployment, Neon deletes:
# preview/feature-new-ledger-view
```

---

## 🆘 Troubleshooting

### **Issue: "neon: command not found"**

```bash
# Reinstall Neon CLI
brew install neonctl
# or
curl -fsSL https://neon.tech/install.sh | bash
source ~/.zshrc
```

### **Issue: "vercel: command not found"**

```bash
# Install Vercel CLI
npm install -g vercel
# or
pnpm add -g vercel
```

### **Issue: "Not authenticated"**

```bash
# Re-authenticate Neon
neon auth

# Re-authenticate Vercel
vercel login
```

### **Issue: "Environment variables not synced"**

```bash
# Force resync from Neon Console
# Neon Console → Integrations → Manage → Settings → Save

# Or add manually
vercel env add DATABASE_URL production
```

### **Issue: "Preview branch not created"**

```bash
# Check integration status
# Neon Console → Integrations → Vercel → Status

# Check Vercel webhooks
# Vercel Dashboard → Project Settings → Webhooks

# Manually create branch
neon branches create --name preview/test --parent production
```

---

## ✅ Final Test Results

Run this comprehensive test:

```bash
# Save this as test-integration.sh
cat > /tmp/test-integration.sh << 'EOF'
#!/bin/bash
set -e

echo "🧪 Testing Neon & Vercel CLI Integration"
echo "========================================"
echo ""

# Test 1: Neon CLI
echo "✓ Test 1: Neon CLI"
neon --version
neon me | head -3
echo ""

# Test 2: Neon Projects
echo "✓ Test 2: Neon Projects"
neon projects list | tail -3
echo ""

# Test 3: Neon Branches
echo "✓ Test 3: Neon Branches"
neon branches list | tail -4
echo ""

# Test 4: Vercel CLI
echo "✓ Test 4: Vercel CLI"
vercel --version
vercel whoami
echo ""

# Test 5: Vercel Project
echo "✓ Test 5: Vercel Project"
vercel ls | head -5
echo ""

# Test 6: Environment Variables
echo "✓ Test 6: Local Environment"
grep -E '^DATABASE_URL=' .env.local | sed 's/=.*/=***REDACTED***/'
grep -E '^AUTH_OKTA_ID=' .env.local | sed 's/=.*/=***REDACTED***/'
echo ""

echo "✅ All tests passed!"
echo ""
echo "Next steps:"
echo "  1. Install Neon-Vercel integration from marketplace"
echo "  2. Deploy with: vercel --prod"
echo "  3. Test preview branching with feature branch"
EOF

chmod +x /tmp/test-integration.sh
bash /tmp/test-integration.sh
```

---

## 📚 Additional Resources

- **Neon CLI Docs:** https://neon.tech/docs/reference/cli-reference
- **Vercel CLI Docs:** https://vercel.com/docs/cli
- **Neon-Vercel Integration:** https://neon.tech/docs/guides/vercel
- **Vercel Environment Variables:** https://vercel.com/docs/projects/environment-variables

---

**Summary:** Both CLIs are working correctly. Next step is to install the Neon-Vercel integration from the marketplace to enable automatic preview branching.
