# 🔐 1Password Multi-Vault Guide

> Migrate and manage credentials across multiple 1Password vaults

**Available Vaults:**
- **Personal** (default)
- **Work** (work-related credentials)
- **osakaoaks** (custom vault)

---

## 🎯 Quick Commands by Vault

### **Personal Vault (Default)**

```bash
# Preview
just op-migrate-exclude-preview Personal DEMO_API_KEY

# Migrate
just op-migrate-exclude Personal DEMO_API_KEY

# List items
just op-list Personal

# Get credential
just op-get "OpenAI API - OPENAI_API_KEY" Personal
```

---

### **Work Vault**

```bash
# Preview (DEMO_API_KEY excluded by default)
just op-migrate-work-preview

# Migrate (DEMO_API_KEY excluded by default)
just op-migrate-work

# List items
just op-list-work

# Get credential
just op-get "OpenAI API - OPENAI_API_KEY" Work
```

---

### **osakaoaks Vault (Custom)**

```bash
# Preview (DEMO_API_KEY excluded by default)
just op-migrate-osakaoaks-preview

# Migrate (DEMO_API_KEY excluded by default)
just op-migrate-osakaoaks

# List items
just op-list-osakaoaks

# Get credential
just op-get "OpenAI API - OPENAI_API_KEY" osakaoaks
```

---

## 📋 Complete Command Reference

### **General Commands**

| Command | Description |
|---------|-------------|
| `just op-vaults` | List all available vaults |
| `eval $(op signin)` | Sign in to 1Password |
| `op whoami` | Check sign-in status |

---

### **Personal Vault Commands**

| Command | Description |
|---------|-------------|
| `just op-migrate-preview` | Preview migration to Personal |
| `just op-migrate` | Migrate to Personal |
| `just op-migrate-exclude-preview Personal DEMO_API_KEY` | Preview with exclusions |
| `just op-migrate-exclude Personal DEMO_API_KEY` | Migrate with exclusions |
| `just op-list Personal` | List items in Personal |
| `just op-get "Name" Personal` | Get credential from Personal |

---

### **Work Vault Commands**

| Command | Description |
|---------|-------------|
| `just op-migrate-work-preview` | Preview migration to Work |
| `just op-migrate-work` | Migrate to Work (excludes DEMO_API_KEY) |
| `just op-list-work` | List items in Work |
| `just op-get "Name" Work` | Get credential from Work |

---

### **osakaoaks Vault Commands**

| Command | Description |
|---------|-------------|
| `just op-migrate-osakaoaks-preview` | Preview migration to osakaoaks |
| `just op-migrate-osakaoaks` | Migrate to osakaoaks (excludes DEMO_API_KEY) |
| `just op-list-osakaoaks` | List items in osakaoaks |
| `just op-get "Name" osakaoaks` | Get credential from osakaoaks |

---

## 🚀 Migration Workflows

### **Scenario 1: Migrate to Personal Vault**

```bash
# 1. Sign in
eval $(op signin)

# 2. Check vaults
just op-vaults

# 3. Preview
just op-migrate-exclude-preview Personal DEMO_API_KEY

# 4. Migrate
just op-migrate-exclude Personal DEMO_API_KEY

# 5. Verify
just op-list Personal
```

---

### **Scenario 2: Migrate to Work Vault**

```bash
# 1. Sign in
eval $(op signin)

# 2. Preview (DEMO_API_KEY excluded by default)
just op-migrate-work-preview

# 3. Migrate
just op-migrate-work

# 4. Verify
just op-list-work
```

---

### **Scenario 3: Migrate to osakaoaks Vault**

```bash
# 1. Sign in
eval $(op signin)

# 2. Preview (DEMO_API_KEY excluded by default)
just op-migrate-osakaoaks-preview

# 3. Migrate
just op-migrate-osakaoaks

# 4. Verify
just op-list-osakaoaks
```

---

### **Scenario 4: Migrate to Different Vaults (Split Credentials)**

Migrate different credentials to different vaults:

```bash
# Personal vault - AI API keys only
python3 scripts/migrate-to-1password.py .env.local \
  --vault "Personal" \
  --exclude DEMO_API_KEY TEST_KEY OLLAMA_API_KEY

# Work vault - Work-related keys
python3 scripts/migrate-to-1password.py .env.local \
  --vault "Work" \
  --exclude DEMO_API_KEY OPENAI_API_KEY CLAUDE_API_KEY GEMINI_API_KEY

# osakaoaks vault - Test/dev keys
python3 scripts/migrate-to-1password.py .env.local \
  --vault "osakaoaks" \
  --exclude OPENAI_API_KEY CLAUDE_API_KEY GEMINI_API_KEY
```

---

## 🎯 Use Cases

### **Personal Vault**
- Personal API keys (OpenAI, Claude, Gemini)
- Personal project credentials
- Individual service accounts

### **Work Vault**
- Company API keys
- Work-related services
- Team shared credentials
- Corporate accounts

### **osakaoaks Vault (Custom)**
- Project-specific credentials
- Development/testing keys
- Custom integrations
- Special purpose credentials

---

## 📊 Credential Distribution Strategy

### **Option A: By Environment**

```
Personal Vault:
  - Production API keys
  - Personal accounts
  
Work Vault:
  - Work production keys
  - Company accounts
  
osakaoaks Vault:
  - Development keys
  - Testing credentials
```

### **Option B: By Service Type**

```
Personal Vault:
  - AI APIs (OpenAI, Claude, Gemini)
  
Work Vault:
  - Database credentials
  - AWS/Cloud services
  
osakaoaks Vault:
  - Third-party integrations
  - Development tools
```

### **Option C: By Security Level**

```
Personal Vault:
  - High security (production)
  
Work Vault:
  - Medium security (staging)
  
osakaoaks Vault:
  - Low security (development/test)
```

---

## 🔍 Advanced Usage

### **Custom Exclusions per Vault**

```bash
# Personal - exclude demo and test keys
just op-migrate-exclude Personal DEMO_API_KEY TEST_KEY

# Work - exclude personal keys
just op-migrate-exclude Work DEMO_API_KEY OLLAMA_API_KEY TEST_KEY

# osakaoaks - exclude production keys
just op-migrate-exclude osakaoaks OPENAI_API_KEY CLAUDE_API_KEY GEMINI_API_KEY
```

---

### **Retrieve from Specific Vaults**

```bash
# Load OpenAI key from Personal vault
export OPENAI_API_KEY=$(just op-get "OpenAI API - OPENAI_API_KEY" Personal)

# Load from Work vault
export AWS_ACCESS_KEY_ID=$(just op-get "AWS - AWS_ACCESS_KEY_ID" Work)

# Load from osakaoaks vault
export TEST_KEY=$(just op-get "API Keys - TEST_KEY" osakaoaks)
```

---

### **Create Vault-Specific Load Scripts**

**`scripts/load-personal.sh`:**
```bash
#!/bin/bash
export OPENAI_API_KEY=$(just op-get "OpenAI API - OPENAI_API_KEY" Personal)
export CLAUDE_API_KEY=$(just op-get "Claude API - CLAUDE_API_KEY" Personal)
export GEMINI_API_KEY=$(just op-get "Gemini API - GEMINI_API_KEY" Personal)
echo "✓ Personal vault credentials loaded"
```

**`scripts/load-work.sh`:**
```bash
#!/bin/bash
export AWS_ACCESS_KEY_ID=$(just op-get "AWS - AWS_ACCESS_KEY_ID" Work)
export AWS_SECRET_ACCESS_KEY=$(just op-get "AWS - AWS_SECRET_ACCESS_KEY" Work)
export DATABASE_PASSWORD=$(just op-get "Database - DATABASE_PASSWORD" Work)
echo "✓ Work vault credentials loaded"
```

**`scripts/load-osakaoaks.sh`:**
```bash
#!/bin/bash
export TEST_KEY=$(just op-get "API Keys - TEST_KEY" osakaoaks)
export OLLAMA_API_KEY=$(just op-get "API Keys - OLLAMA_API_KEY" osakaoaks)
echo "✓ osakaoaks vault credentials loaded"
```

Usage:
```bash
source scripts/load-personal.sh
source scripts/load-work.sh
source scripts/load-osakaoaks.sh
```

---

## 🔒 Vault Access Control

### **Team Sharing**

1. **Personal Vault** - Private (only you)
2. **Work Vault** - Shared with team
3. **osakaoaks Vault** - Shared with specific people

### **Permissions**

```bash
# Grant read access to Work vault
op vault user grant Work user@example.com --permissions view_items

# Grant full access to osakaoaks vault
op vault user grant osakaoaks user@example.com --permissions manage_vault
```

---

## 💡 Best Practices

### **1. Separate by Context**
- Keep personal and work credentials separate
- Use custom vaults for projects

### **2. Consistent Naming**
- Use same naming convention across vaults
- Format: `[Service] - [Variable Name]`

### **3. Document Vault Purpose**
- Add notes to vaults explaining their purpose
- Document which credentials go where

### **4. Regular Audits**
```bash
# Check each vault
just op-list Personal
just op-list-work
just op-list-osakaoaks

# Review and remove unused credentials
```

### **5. Backup Strategy**
- Export vault contents periodically
- Keep offline backup of critical credentials

---

## 🎯 Quick Start

**For most users:**
```bash
# 1. Sign in
eval $(op signin)

# 2. See your vaults
just op-vaults

# 3. Choose one:
just op-migrate-osakaoaks-preview     # For custom vault
just op-migrate-work-preview           # For work vault
just op-migrate-exclude-preview Personal DEMO_API_KEY  # For personal vault
```

---

## 📚 Related Docs

- **Main Guide:** `docs/1PASSWORD_MIGRATION_GUIDE.md`
- **Project Inventory:** `docs/PROJECT_INVENTORY.md`
- **Security:** `docs/SECURITY.md`

---

**Last Updated:** 2026-07-16  
**Vaults Configured:** Personal, Work, osakaoaks
