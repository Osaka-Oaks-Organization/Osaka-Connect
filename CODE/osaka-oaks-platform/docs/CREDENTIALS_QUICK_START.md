# 🚀 Credentials Quick Start - Just + Zod Integration

Complete guide for managing credentials with Just commands and Zod validation.

---

## ⚡ Quick Commands

```bash
# Add credential (interactive, with Zod validation)
just add-creds

# Search credentials
just cred-list-filled        # Show only with values
just cred-search "OPENAI"    # Find specific
just cred-empty              # Show missing

# Summary
just cred-summary            # Statistics
just cred-by-type            # Group by type
```

---

## 🎯 Complete Workflow

### **1. See What You Have**

```bash
just cred-summary
```

**Output:**
```
📊 CREDENTIALS SUMMARY

Total:      26
With value: 3
Empty:      23
```

---

### **2. See What's Missing**

```bash
just cred-empty
```

**Shows all empty credentials** with file and line number!

---

### **3. Add Credentials (3 Ways)**

#### **Method 1: Interactive (Best UX)**

```bash
just add-creds
```

**Step-by-step wizard:**
1. ✅ Choose folder (.env.local, .env.dev, .env.prod)
2. ✅ Choose type (12 types available)
3. ✅ Enter name (with examples)
4. ✅ Enter value (hidden for secrets)
5. ✅ Confirm before adding

---

#### **Method 2: Quick CLI (With Zod Validation)**

```bash
# API Key (validates length ≥10)
just cred-add api-key OPENAI_API_KEY "sk-proj-..." local

# Port (validates 1024-65535)
just cred-add port APP_PORT 8080 local

# URL (validates format)
just cred-add url API_BASE_URL "https://api.example.com" local

# Email (validates format)
just cred-add email ADMIN_EMAIL "admin@company.com" local
```

**Zod validates automatically!**

---

#### **Method 3: Prompted (Hidden Input)**

```bash
# Prompts for value with hidden input
just cred-add-prompt api-key CLAUDE_API_KEY local
# 🔒 Enter api-key value (hidden): _____
```

---

### **4. Verify It Was Added**

```bash
just cred-list-filled
```

**Or search:**
```bash
just cred-search "OPENAI"
```

---

## 🔐 Zod Validation Examples

### **Port Validation**

```bash
# ❌ Too low (< 1024)
just cred-add port APP_PORT 80 local
# Error: Port 80 is reserved (must be >= 1024)

# ❌ Too high (> 65535)
just cred-add port APP_PORT 99999 local
# Error: Port must be <= 65535

# ✅ Valid
just cred-add port APP_PORT 8080 local
# Success!
```

---

### **URL Validation**

```bash
# ❌ No scheme
just cred-add url API_URL "api.example.com" local
# Error: Invalid URL format (must include scheme)

# ❌ No domain
just cred-add url API_URL "https://" local
# Error: Invalid URL format

# ✅ Valid
just cred-add url API_URL "https://api.example.com" local
# Success!
```

---

### **Email Validation**

```bash
# ❌ Invalid format
just cred-add email ADMIN_EMAIL "not-an-email" local
# Error: Invalid email format

# ❌ Missing @
just cred-add email ADMIN_EMAIL "admin.com" local
# Error: Invalid email format

# ✅ Valid
just cred-add email ADMIN_EMAIL "admin@company.com" local
# Success!
```

---

### **API Key Validation**

```bash
# ❌ Too short (< 10 chars)
just cred-add api-key TEST_KEY "abc" local
# Error: API key too short (minimum 10 characters)

# ❌ Has spaces
just cred-add api-key TEST_KEY "sk abc def" local
# Error: API key should not contain spaces

# ✅ Valid
just cred-add api-key TEST_KEY "sk-1234567890" local
# Success!
```

---

## 📋 All Credential Types

| Type | Zod Validation | Example Command |
|------|----------------|----------------|
| **api-key** | Length ≥10, no spaces | `just cred-add api-key OPENAI_KEY "sk-..." local` |
| **ssh-key** | Not empty | `just cred-add ssh-key DEPLOY_KEY "..." local` |
| **token** | Length ≥10 | `just cred-add token GITHUB_TOKEN "ghp_..." local` |
| **url** | Valid URL format | `just cred-add url API_URL "https://..." local` |
| **email** | Valid email format | `just cred-add email ADMIN_EMAIL "user@..." local` |
| **port** | Range 1024-65535 | `just cred-add port APP_PORT 8080 local` |
| **secret** | Not empty | `just cred-add secret JWT_SECRET "abc123" local` |
| **password** | Not empty | `just cred-add-prompt password DB_PASSWORD local` |
| **generic** | Any value | `just cred-add generic DATABASE_HOST "localhost" local` |

---

## 💎 Real-World Examples

### **Example 1: Set Up OpenAI**

```bash
# Check if exists
just cred-search "OPENAI"
# ✗ Empty

# Add it (interactive with validation)
just add-creds
# 1. Folder: .env.local
# 2. Type: API Key
# 3. Name: OPENAI_API_KEY
# 4. Value: sk-proj-...
# ✅ Added!

# Verify
just cred-search "OPENAI"
# ✓ Has value
```

---

### **Example 2: Database Credentials**

```bash
# Add host
just cred-add generic DATABASE_HOST "localhost" local

# Add port (with validation!)
just cred-add port DATABASE_PORT 5432 local

# Add password (hidden input)
just cred-add-prompt password DATABASE_PASSWORD local

# Add URL
just cred-add url DATABASE_URL "postgresql://localhost:5432/mydb" local

# Verify all added
just cred-search "DATABASE"
```

---

### **Example 3: API Configuration**

```bash
# Base URL (validates format)
just cred-add url API_BASE_URL "https://api.example.com" local

# API Key (validates length)
just cred-add-prompt api-key API_KEY local

# Port (validates range)
just cred-add port API_PORT 8080 local

# Timeout (generic, no validation needed)
just cred-add generic API_TIMEOUT "30" local

# Check what was added
just cred-by-type
```

---

### **Example 4: Email Settings**

```bash
# Admin email (validates format)
just cred-add email ADMIN_EMAIL "admin@company.com" local

# Support email (validates format)
just cred-add email SUPPORT_EMAIL "support@company.com" local

# SMTP host
just cred-add generic SMTP_HOST "smtp.gmail.com" local

# SMTP port (validates range)
just cred-add port SMTP_PORT 587 local

# Verify
just cred-search "EMAIL"
```

---

## 🎯 Command Reference

### **Adding Credentials**

| Command | When to Use | Zod Validation |
|---------|-------------|----------------|
| `just add-creds` | Interactive wizard | ✅ Yes |
| `just cred-add TYPE NAME VALUE ENV` | Quick add with value | ✅ Yes |
| `just cred-add-prompt TYPE NAME ENV` | Prompts for value | ✅ Yes |

### **Searching Credentials**

| Command | What It Shows |
|---------|--------------|
| `just cred-list` | All credentials (with empty) |
| `just cred-list-filled` | Only with values |
| `just cred-list-full` | Full values (⚠️ CAUTION!) |
| `just cred-summary` | Statistics |
| `just cred-by-type` | Grouped by type |
| `just cred-search "X"` | Find specific |
| `just cred-empty` | Only empty ones |

---

## 🔄 Complete Workflow Example

**Setup all AWS credentials:**

```bash
# 1. Check what's missing
just cred-empty | grep AWS
# Shows: AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY

# 2. Add access key
just cred-add-prompt api-key AWS_ACCESS_KEY_ID local
# 🔒 Enter api-key value (hidden): AKIA...
# ✅ Added!

# 3. Add secret key  
just cred-add-prompt api-key AWS_SECRET_ACCESS_KEY local
# 🔒 Enter api-key value (hidden): ...
# ✅ Added!

# 4. Add region (no validation needed)
just cred-add generic AWS_REGION "us-east-1" local
# ✅ Added!

# 5. Verify all added
just cred-search "AWS"
# ✓ AWS_ACCESS_KEY_ID (20 chars)
# ✓ AWS_SECRET_ACCESS_KEY (40 chars)
# ✓ AWS_REGION (10 chars)

# 6. Check summary
just cred-summary
# With values: 6 (was 3, now +3!)
```

---

## 💡 Pro Tips

### **1. Use Interactive for First Time**
```bash
just add-creds
# See all options, get examples
```

### **2. Use CLI for Automation**
```bash
# In a setup script
just cred-add port APP_PORT 8080 local
just cred-add email ADMIN_EMAIL "admin@company.com" local
```

### **3. Use Prompted for Secrets**
```bash
# Better than typing in command (no shell history)
just cred-add-prompt api-key OPENAI_API_KEY local
```

### **4. Verify Before Using**
```bash
# Before deploying, check all credentials are set
just cred-empty
# Should show: ✅ All credentials have values!
```

### **5. Search Before Adding**
```bash
# Don't duplicate
just cred-search "OPENAI"
# If empty, add it
```

---

## 🚨 Common Mistakes

### **Mistake 1: Invalid Port**
```bash
just cred-add port APP_PORT 80 local
# ❌ Error: Port 80 is reserved
```

**Fix:** Use port ≥ 1024
```bash
just cred-add port APP_PORT 8080 local
# ✅ Success!
```

---

### **Mistake 2: Missing URL Scheme**
```bash
just cred-add url API_URL "api.example.com" local
# ❌ Error: Invalid URL format
```

**Fix:** Include https://
```bash
just cred-add url API_URL "https://api.example.com" local
# ✅ Success!
```

---

### **Mistake 3: Short API Key**
```bash
just cred-add api-key TEST_KEY "abc" local
# ❌ Error: API key too short
```

**Fix:** Minimum 10 characters
```bash
just cred-add api-key TEST_KEY "sk-1234567890" local
# ✅ Success!
```

---

## 📊 Cheat Sheet

```bash
# Quick reference

# Add (interactive)
just add-creds

# Add (quick)
just cred-add <type> <name> <value> local

# Add (prompted)
just cred-add-prompt <type> <name> local

# Search
just cred-list-filled        # Show filled
just cred-search "X"         # Find specific
just cred-empty              # Show empty

# Stats
just cred-summary            # Numbers
just cred-by-type            # Grouped

# Types: api-key, ssh-key, token, url, email, port, secret, password, generic
```

---

## ✅ Quick Start Checklist

- [ ] Run `just cred-summary` to see current state
- [ ] Run `just cred-empty` to see what's missing
- [ ] Run `just add-creds` to add credentials interactively
- [ ] Run `just cred-list-filled` to verify they were added
- [ ] Test Zod validation with `just cred-add port TEST 8080 local`
- [ ] Fix P10k warning (see SHELL_SETUP_FIX.md)

---

**You now have Zod-validated credential management integrated with Just!** 🎉

**All validation happens automatically - no setup needed!** ✨

**Last updated:** 2026-07-15
