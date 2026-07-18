# 🔐 1Password CLI Migration Guide

> Migrate your API keys and credentials from `.env` files to 1Password CLI

**Last Updated:** 2026-07-16

---

## 🎯 Quick Start

### **Step 1: Sign in to 1Password**
```bash
eval $(op signin)
# Enter your master password
```

### **Step 2: Preview Migration**
```bash
just op-migrate-preview
```

### **Step 3: Migrate**
```bash
just op-migrate
```

### **Step 4: Retrieve Credentials**
```bash
just op-get "OpenAI API - OPENAI_API_KEY"
```

---

## 📋 Table of Contents

1. [Why Use 1Password CLI](#why-use-1password-cli)
2. [Prerequisites](#prerequisites)
3. [Migration Steps](#migration-steps)
4. [Retrieving Credentials](#retrieving-credentials)
5. [Integration with Workflow](#integration-with-workflow)
6. [Best Practices](#best-practices)
7. [Troubleshooting](#troubleshooting)

---

## 🤔 Why Use 1Password CLI?

### **Benefits:**

✅ **Centralized Management**
- All credentials in one secure location
- Access from any device
- Team sharing capabilities

✅ **Security**
- End-to-end encryption
- No plaintext credentials in files
- Audit logs for access

✅ **Convenience**
- CLI integration
- Browser extension sync
- Mobile app access

✅ **Version Control Safe**
- Never commit credentials
- .env files can be templates only
- Team members use their own 1Password

---

## ✅ Prerequisites

### **1. Install 1Password CLI**
```bash
brew install 1password-cli
```

### **2. Verify Installation**
```bash
op --version
# Should show: 2.35.0 or higher
```

### **3. Sign In**
```bash
# First time setup
op account add

# Sign in
eval $(op signin)
```

### **4. Verify Sign In**
```bash
op whoami
# Should show your 1Password account email
```

---

## 🚀 Migration Steps

### **Current Credentials in .env.local:**

You have **6 credentials** ready to migrate:
- `DEMO_API_KEY`
- `OLLAMA_API_KEY`
- `TEST_KEY`
- `GEMINI_API_KEY`
- `OPENAI_API_KEY`
- `CLAUDE_API_KEY`

### **Step 1: Preview Migration (Dry Run)**

See what will be migrated without making changes:

```bash
just op-migrate-preview
```

**Output:**
```
🔐 Migrate Credentials to 1Password
================================================================================

✓ Signed in to 1Password as: melvin.j.spiller@gmail.com

Source: .env.local
Vault:  Private

Found 6 credentials:

📁 Claude API
   • CLAUDE_API_KEY: sk-proj-...

📁 Gemini API
   • GEMINI_API_KEY: AQ.Ab8RN...

📁 OpenAI API
   • OPENAI_API_KEY: sk-proj-...

📁 API Keys
   • DEMO_API_KEY: demo-key...
   • OLLAMA_API_KEY: 986babc6...
   • TEST_KEY: test-val...

🔍 DRY RUN - No changes made
💡 Run without --dry-run to migrate
```

### **Step 2: Migrate to 1Password**

```bash
just op-migrate
```

**You'll be asked to confirm:**
```
⚠️  This will create items in your 1Password vault
Continue? (y/N): y
```

**Output:**
```
────────────────────────────────────────────────────────────────────────────────
Migrating...
────────────────────────────────────────────────────────────────────────────────

📁 API Keys
  ✓ Stored: DEMO_API_KEY
  ✓ Stored: OLLAMA_API_KEY
  ✓ Stored: TEST_KEY

📁 Claude API
  ✓ Stored: CLAUDE_API_KEY

📁 Gemini API
  ✓ Stored: GEMINI_API_KEY

📁 OpenAI API
  ✓ Stored: OPENAI_API_KEY

────────────────────────────────────────────────────────────────────────────────
✅ Migration complete: 6/6 credentials stored
────────────────────────────────────────────────────────────────────────────────
```

### **Step 3: Verify in 1Password**

**Option A: 1Password App**
- Open 1Password app
- Navigate to "Private" vault
- Look for items like "OpenAI API - OPENAI_API_KEY"

**Option B: CLI**
```bash
just op-list
```

### **Step 4: Backup Original .env.local**

```bash
# Backup is already created at .env.local.backup
cp .env.local .env.local.before-1password

# Optional: Remove credentials from .env.local (keep structure)
# You can delete credential values but keep the keys as placeholders
```

---

## 🔍 Retrieving Credentials

### **Method 1: Just Commands (Recommended)**

```bash
# Get a specific credential
just op-get "OpenAI API - OPENAI_API_KEY"

# List all items
just op-list
```

### **Method 2: Direct op CLI**

```bash
# Get credential value
op item get "OpenAI API - OPENAI_API_KEY" --fields credential

# Get in JSON format
op item get "OpenAI API - OPENAI_API_KEY" --format json

# Copy to clipboard
op item get "OpenAI API - OPENAI_API_KEY" --fields credential | pbcopy
```

### **Method 3: Reference in Scripts**

```bash
# Export to environment variable
export OPENAI_API_KEY=$(op item get "OpenAI API - OPENAI_API_KEY" --fields credential)

# Use in one-liner
curl -H "Authorization: Bearer $(op item get "OpenAI API - OPENAI_API_KEY" --fields credential)" ...
```

---

## 🔗 Integration with Workflow

### **Option 1: Load Credentials on Demand**

Create a script to load credentials when needed:

```bash
#!/bin/bash
# load-credentials.sh

export OPENAI_API_KEY=$(op item get "OpenAI API - OPENAI_API_KEY" --fields credential)
export CLAUDE_API_KEY=$(op item get "Claude API - CLAUDE_API_KEY" --fields credential)
export GEMINI_API_KEY=$(op item get "Gemini API - GEMINI_API_KEY" --fields credential)

echo "✓ Credentials loaded from 1Password"
```

Usage:
```bash
source scripts/load-credentials.sh
```

### **Option 2: Shell Aliases**

Add to your `.zshrc`:

```bash
# Load API keys from 1Password
alias load-keys='export OPENAI_API_KEY=$(op item get "OpenAI API - OPENAI_API_KEY" --fields credential) && \
                 export CLAUDE_API_KEY=$(op item get "Claude API - CLAUDE_API_KEY" --fields credential) && \
                 export GEMINI_API_KEY=$(op item get "Gemini API - GEMINI_API_KEY" --fields credential) && \
                 echo "✓ API keys loaded"'
```

### **Option 3: Service Account Tokens (CI/CD)**

For automated workflows:

```bash
# Create service account token
op service account create "CI/CD Pipeline" --vault Private

# Use in CI/CD
export OP_SERVICE_ACCOUNT_TOKEN="your-token"
op item get "OpenAI API - OPENAI_API_KEY" --fields credential
```

---

## 🎯 Best Practices

### **1. Naming Convention**

Use consistent naming in 1Password:
```
Format: [Service] - [Variable Name]

Examples:
- "OpenAI API - OPENAI_API_KEY"
- "AWS - AWS_ACCESS_KEY_ID"
- "Database - DATABASE_PASSWORD"
```

### **2. Organize by Vault**

Create separate vaults for different environments:
- **Private** - Personal credentials
- **Development** - Dev environment keys
- **Production** - Production secrets (restricted access)
- **Shared** - Team shared credentials

### **3. Add Tags**

Tag items for easy filtering:
```bash
op item edit "OpenAI API - OPENAI_API_KEY" --tags api,ai,production
```

### **4. Add Notes**

Document usage:
```bash
op item edit "OpenAI API - OPENAI_API_KEY" \
  --notes "Used for production AI features. Rate limit: 10k requests/min"
```

### **5. Rotate Credentials Regularly**

```bash
# Update credential in 1Password
op item edit "OpenAI API - OPENAI_API_KEY" credential=new_key_value

# Or delete and recreate
op item delete "OpenAI API - OPENAI_API_KEY"
op item create --category="API Credential" --title="OpenAI API - OPENAI_API_KEY" credential=new_value
```

---

## 🛠️ Troubleshooting

### **Issue 1: Not Signed In**

**Error:**
```
❌ Not signed in to 1Password
```

**Fix:**
```bash
eval $(op signin)
```

### **Issue 2: Item Already Exists**

**Error:**
```
⚠️  Already exists: OPENAI_API_KEY
```

**Fix:**
```bash
# List existing items
just op-list

# Delete duplicate
op item delete "OpenAI API - OPENAI_API_KEY"

# Re-run migration
just op-migrate
```

### **Issue 3: Credential Not Found**

**Error:**
```
❌ Credential not found: OPENAI_API_KEY
```

**Fix:**
```bash
# List all items to find exact name
just op-list

# Use exact title (include category prefix)
just op-get "OpenAI API - OPENAI_API_KEY"
```

### **Issue 4: Session Timeout**

**Error:**
```
[ERROR] 2026/07/16 09:48:00 session expired
```

**Fix:**
```bash
# Sign in again
eval $(op signin)
```

### **Issue 5: Permission Denied**

**Error:**
```
[ERROR] You don't have permission to access this vault
```

**Fix:**
```bash
# Check available vaults
op vault list

# Use correct vault name
just op-migrate --vault "Personal"
```

---

## 📊 Migration Checklist

- [ ] Install 1Password CLI (`brew install 1password-cli`)
- [ ] Sign in to 1Password (`eval $(op signin)`)
- [ ] Preview migration (`just op-migrate-preview`)
- [ ] Run migration (`just op-migrate`)
- [ ] Verify in 1Password app
- [ ] Test retrieval (`just op-get "Item Name"`)
- [ ] Backup original .env file
- [ ] Update workflow to use 1Password
- [ ] Remove credentials from .env (optional)
- [ ] Document new workflow for team

---

## 🎯 Quick Commands Reference

| Command | Description |
|---------|-------------|
| `eval $(op signin)` | Sign in to 1Password |
| `op whoami` | Check if signed in |
| `just op-migrate-preview` | Preview migration |
| `just op-migrate` | Migrate credentials |
| `just op-list` | List all items |
| `just op-get "Name"` | Get credential |
| `op item list` | List items (direct CLI) |
| `op item get "Name"` | Get item (direct CLI) |

---

## 🔄 Example Workflow

### **Before (Using .env files):**
```bash
# Load from .env.local
source .env.local

# Use in script
curl -H "Authorization: Bearer $OPENAI_API_KEY" ...
```

### **After (Using 1Password):**
```bash
# Load from 1Password
export OPENAI_API_KEY=$(just op-get "OpenAI API - OPENAI_API_KEY")

# Or use directly
curl -H "Authorization: Bearer $(just op-get 'OpenAI API - OPENAI_API_KEY')" ...

# Or load all keys
source scripts/load-credentials.sh
```

---

## 🚀 Next Steps After Migration

1. **Update Documentation**
   - Document that team needs 1Password CLI
   - Update onboarding docs

2. **Clean Up .env Files**
   - Remove actual credentials
   - Keep only structure/placeholders
   - Update .env.template

3. **Set Up Team Access**
   - Create shared vaults
   - Grant team members access
   - Set up service accounts for CI/CD

4. **Automate Retrieval**
   - Create helper scripts
   - Add to shell profile
   - Integrate with deployment scripts

---

**Your credentials are now secure in 1Password!** 🔐🎉

**Questions?**
- Check 1Password docs: https://developer.1password.com/docs/cli
- Run: `op --help`
- Ask the team
