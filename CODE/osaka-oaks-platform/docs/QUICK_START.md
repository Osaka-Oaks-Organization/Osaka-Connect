# 🚀 Quick Start - Environment Setup

## The Problem You're Having

Your `.env.local` file has **EMPTY values**. You need to **FILL IN** the values!

```bash
# ❌ WRONG - This doesn't work
CLAUDE_API_KEY=

# ✅ RIGHT - This works
CLAUDE_API_KEY=sk-ant-api03-abc123xyz789...
```

## 📋 Step-by-Step Instructions

### Step 1: Check Your Template (Reference Only)

```bash
# View the template to see what variables you need
cat .env.template | less
```

**DON'T EDIT `.env.template`** - It's your reference guide!

### Step 2: Add Values to .env.local (3 Ways)

#### Option A: Interactive (Recommended)
```bash
just add-credentials-basic

# Follow the prompts:
# 1. Select credential type (e.g., "1" for API Key)
# 2. Select environment ("2" for .env.local)
# 3. Enter variable name (e.g., CLAUDE_API_KEY)
# 4. Enter the actual value (hidden input)
# 5. Confirm

# ✅ Value is added to .env.local
```

#### Option B: CLI (Fast)
```bash
# Add API key
just cred-add api-key CLAUDE_API_KEY "sk-ant-api03-YOUR-KEY-HERE" local

# Add another one
just cred-add api-key OPENAI_API_KEY "sk-proj-YOUR-KEY-HERE" local

# ✅ Values are added immediately
```

#### Option C: Manual (Direct Edit)
```bash
# Open the file
nano .env.local

# Find the variable and add your value:
CLAUDE_API_KEY=sk-ant-api03-YOUR-ACTUAL-KEY-HERE
OPENAI_API_KEY=sk-proj-YOUR-ACTUAL-KEY-HERE

# Save (Ctrl+O, Enter, Ctrl+X)
```

### Step 3: Verify It Was Added

```bash
# Check if value exists
grep CLAUDE_API_KEY .env.local

# Should show:
# CLAUDE_API_KEY=sk-ant-api03-YOUR-KEY-HERE
```

### Step 4: Load the Environment

```bash
# Reload your environment
set -a; source .env.local; set +a

# Test it
echo $CLAUDE_API_KEY
# Should print your key
```

## 🎯 Working Example

Let me show you **EXACTLY** what to do:

```bash
# 1. Add your Claude API key
just cred-add api-key CLAUDE_API_KEY "sk-ant-api03-REPLACE-WITH-YOUR-KEY" local

# 2. Verify it was added
grep CLAUDE_API_KEY .env.local
# Output: CLAUDE_API_KEY=sk-ant-api03-REPLACE-WITH-YOUR-KEY

# 3. Load it
set -a; source .env.local; set +a

# 4. Test it
echo $CLAUDE_API_KEY
# Output: sk-ant-api03-REPLACE-WITH-YOUR-KEY
```

## 📝 What Each File Does

| File | Purpose | Should You Edit? |
|------|---------|------------------|
| `.env.template` | 📚 Documentation, examples, format guide | ❌ NO - Reference only |
| `.env.local` | 🔑 Your actual API keys and secrets | ✅ YES - Add your values |
| `.env.dev` | 🧪 Development server configuration | ✅ YES - Add dev values |
| `.env.prod` | 🚀 Production configuration | ✅ YES - Add prod values |

## ✅ Current Status Check

```bash
# Count empty vs filled variables
echo "Empty variables:"
grep "=$" .env.local | wc -l

echo "Filled variables:"
grep "=.." .env.local | wc -l

# Should see:
# Empty variables: 50
# Filled variables: 2
```

## 🔥 Quick Fix - Add Multiple Values

```bash
# Add all your keys in one go:
just cred-add api-key CLAUDE_API_KEY "your-claude-key" local
just cred-add api-key OPENAI_API_KEY "your-openai-key" local  
just cred-add api-key GITHUB_TOKEN "your-github-token" local
just cred-add secret DATABASE_PASSWORD "your-db-password" local
just cred-add port APP_PORT "8080" local
just cred-add url API_URL "https://api.example.com" local

# Verify all added
grep "=.." .env.local | grep -v "=test-value"
```

## 🚨 Common Mistakes

### ❌ WRONG: Editing .env.template
```bash
nano .env.template  # DON'T DO THIS!
```

### ❌ WRONG: Leaving values empty
```bash
CLAUDE_API_KEY=  # This doesn't work!
```

### ✅ RIGHT: Adding to .env.local
```bash
just cred-add api-key CLAUDE_API_KEY "sk-ant-api03-..." local
```

## 📊 Validation

After adding values, validate:

```bash
# Check your .env.local
just validate .env.local

# Should show:
# ✅ All required fields present
# ✅ Formats valid
```

## 💡 Pro Tips

1. **Use the interactive tool** - It has validation built-in
   ```bash
   just add-credentials-basic
   ```

2. **Never commit .env.local** - It's gitignored automatically

3. **Use .env.template as reference** - See what variables you need

4. **Check what's empty**:
   ```bash
   grep "=$" .env.local
   ```

5. **Reload after changes**:
   ```bash
   set -a; source .env.local; set +a
   ```

---

## 🎯 TL;DR - Just Do This

```bash
# 1. Add your first credential
just cred-add api-key CLAUDE_API_KEY "YOUR-ACTUAL-KEY-HERE" local

# 2. Verify it worked
grep CLAUDE_API_KEY .env.local

# 3. You should see your key there (not empty)
```

**That's it!** Now repeat for other variables you need.
