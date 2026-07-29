# 🔐 1Password Vault Setup Guide

> Create and configure your 1Password vaults

**Required Vaults:**
- **Personal** - Personal credentials and API keys
- **Work** - Work-related credentials and company accounts  
- **osakaoaks** - Custom project-specific credentials

---

## 🚀 Quick Setup (Automated)

### **Step 1: Sign in to 1Password**

```bash
eval $(op signin)
```

Enter your master password when prompted.

---

### **Step 2: Create Vaults Automatically**

```bash
just op-setup-vaults
```

**This will:**
- ✅ Check if you're signed in
- ✅ Create "Personal" vault if missing
- ✅ Create "Work" vault if missing
- ✅ Create "osakaoaks" vault if missing
- ✅ List all your vaults

**Expected output:**
```
🔐 1Password Vault Setup
================================================================================

✓ Signed in to 1Password as: melvin.j.spiller@gmail.com

Setting up vaults...

Checking vault: Personal
  ✓ Vault already exists: Personal

Checking vault: Work
  📦 Creating vault: Work
  ✓ Created: Work

Checking vault: osakaoaks
  📦 Creating vault: osakaoaks
  ✓ Created: osakaoaks

================================================================================

✅ Vault Setup Complete

Available vaults:

ID                            NAME
abc123def456...               Personal
ghi789jkl012...               Work
mno345pqr678...               osakaoaks

================================================================================

🎯 Next steps:
   1. Verify vaults in 1Password app
   2. Migrate credentials: just op-migrate-osakaoaks-preview
   3. Or choose another vault
```

---

### **Step 3: Verify Vaults**

```bash
just op-vaults
```

You should see all three vaults listed.

---

### **Step 4: Start Migrating**

Choose which vault to migrate to:

```bash
# Preview migration to osakaoaks
just op-migrate-osakaoaks-preview

# Or Work vault
just op-migrate-work-preview

# Or Personal vault
just op-migrate-exclude-preview Personal DEMO_API_KEY
```

---

## 🛠️ Manual Setup (Alternative)

If the automatic setup doesn't work, create vaults manually:

### **Option A: Using 1Password App**

1. **Open 1Password App**
2. **Click on "All Vaults" dropdown**
3. **Select "Create New Vault"**
4. **Create each vault:**
   - Name: `Personal`
   - Description: `Personal credentials and API keys`
   - Icon: Choose one
   
   - Name: `Work`
   - Description: `Work-related credentials and company accounts`
   - Icon: Choose one
   
   - Name: `osakaoaks`
   - Description: `Custom project-specific credentials`
   - Icon: Choose one

5. **Click "Create"**

---

### **Option B: Using CLI**

```bash
# Sign in first
eval $(op signin)

# Create Personal vault
op vault create "Personal" --description "Personal credentials and API keys"

# Create Work vault
op vault create "Work" --description "Work-related credentials and company accounts"

# Create osakaoaks vault
op vault create "osakaoaks" --description "Custom project-specific credentials"

# Verify
op vault list
```

---

## 🔍 Troubleshooting

### **Issue 1: "You are not currently signed in"**

**Error:**
```
[ERROR] You are not currently signed in
```

**Fix:**
```bash
eval $(op signin)
```

---

### **Issue 2: "Could not create vault"**

**Error:**
```
⚠️  Could not create vault: osakaoaks
   You may need to create it manually in the 1Password app
```

**Possible causes:**
- Account type doesn't allow vault creation (Family/Team restrictions)
- You don't have permission to create vaults
- Vault name conflicts with existing deleted vault

**Fix:**
1. Check your 1Password account type
2. Create the vault manually in the 1Password app
3. Or use a different vault name

---

### **Issue 3: Vault Already Exists**

**Message:**
```
✓ Vault already exists: Personal
```

**This is normal!** The script checks first and won't try to recreate existing vaults.

---

### **Issue 4: "vault not found" During Migration**

**Error:**
```
[ERROR] "osakaoaks" isn't a vault in this account
```

**Fix:**
```bash
# Check exact vault name (case-sensitive)
just op-vaults

# Use exact name from the list
just op-migrate-exclude "exact-vault-name" DEMO_API_KEY
```

---

## 📋 Vault Verification Checklist

After setup, verify each vault:

```bash
# 1. List all vaults
just op-vaults

# Expected: See Personal, Work, osakaoaks

# 2. Check each vault is empty (before migration)
just op-list Personal
just op-list-work
just op-list-osakaoaks

# Expected: "No items found" or empty list

# 3. Verify access to each vault
op vault get Personal
op vault get Work
op vault get osakaoaks

# Expected: Vault details for each
```

---

## 🎯 Post-Setup Steps

Once vaults are created:

### **1. Configure Vault Purposes**

Decide what goes where:

**Personal Vault:**
- Personal API keys (OpenAI, Claude, Gemini)
- Personal project credentials
- Individual service accounts

**Work Vault:**
- Company API keys
- Work-related services
- Team shared credentials
- Corporate accounts

**osakaoaks Vault:**
- Project-specific credentials
- Development/testing keys
- Custom integrations

---

### **2. Set Up Sharing (Optional)**

**Work Vault - Share with team:**
```bash
op vault user grant Work teammate@example.com --permissions view_items
```

**osakaoaks Vault - Share with collaborators:**
```bash
op vault user grant osakaoaks collaborator@example.com --permissions manage_vault
```

---

### **3. Migrate Credentials**

**Preview first:**
```bash
just op-migrate-osakaoaks-preview
```

**Then migrate:**
```bash
just op-migrate-osakaoaks
```

---

## 🔐 Security Best Practices

### **1. Vault Separation**

✅ **Keep work and personal separate**
- Prevents accidental exposure
- Easier to manage permissions
- Cleaner organization

### **2. Access Control**

✅ **Limit who can access each vault**
- Personal: Only you
- Work: Team members only
- Custom: Project collaborators

### **3. Naming Conventions**

✅ **Use consistent names**
- Makes migration easier
- Clearer documentation
- Better team collaboration

### **4. Regular Audits**

✅ **Review vault contents periodically**
```bash
just op-list Personal
just op-list-work
just op-list-osakaoaks
```

---

## 📊 Vault Status

After setup, you should have:

| Vault | Status | Purpose | Items |
|-------|--------|---------|-------|
| **Personal** | ✅ Active | Personal credentials | 0 (before migration) |
| **Work** | ✅ Active | Work credentials | 0 (before migration) |
| **osakaoaks** | ✅ Active | Project credentials | 0 (before migration) |

---

## 🎯 Quick Commands Reference

| Command | Description |
|---------|-------------|
| `just op-setup-vaults` | Create all required vaults |
| `just op-vaults` | List all vaults |
| `op vault get VaultName` | Get vault details |
| `op vault list` | List vaults (direct CLI) |
| `op vault create "Name"` | Create vault (direct CLI) |

---

## 🚀 Complete Setup Workflow

**Run these commands in order:**

```bash
# 1. Sign in
eval $(op signin)

# 2. Setup vaults
just op-setup-vaults

# 3. Verify vaults exist
just op-vaults

# 4. Preview migration
just op-migrate-osakaoaks-preview

# 5. Migrate credentials
just op-migrate-osakaoaks

# 6. Verify migration
just op-list-osakaoaks

# Done! 🎉
```

---

## 📚 Related Guides

- **Migration Guide:** `docs/1PASSWORD_MIGRATION_GUIDE.md`
- **Multi-Vault Guide:** `docs/1PASSWORD_VAULTS_GUIDE.md`
- **Project Inventory:** `docs/PROJECT_INVENTORY.md`

---

**Last Updated:** 2026-07-16  
**Vaults:** Personal, Work, osakaoaks  
**Status:** Ready to setup
