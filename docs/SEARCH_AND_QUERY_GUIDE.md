# 🔍 Search and Query Guide

> Find anything in your workspace: docs, scripts, credentials, vault content

**Last Updated:** 2026-07-16

---

## 🎯 Quick Reference

| What to Find | Command | Example |
|--------------|---------|---------|
| **Any file** | `just search "query"` | `just search "1password"` |
| **Related docs/scripts** | `just find "topic"` | `just find "credentials"` |
| **Ask for help** | `just ask "what I need"` | `just ask "deploy to vercel"` |
| **Interactive mode** | `just assist` | Opens interactive assistant |
| **Vault content** | `just vault-search "query"` | `just vault-search "deployment"` |
| **Obsidian notes** | `just obs-search "query"` | `just obs-search "firebase"` |
| **Credentials** | `just cred-search "name"` | `just cred-search "OPENAI"` |
| **Show all locations** | `just locations` | Lists searchable areas |

---

## 📋 Table of Contents

1. [Workspace Assistant](#workspace-assistant)
2. [Vault Search](#vault-search)
3. [Credential Search](#credential-search)
4. [Documentation Search](#documentation-search)
5. [Script Discovery](#script-discovery)
6. [Examples & Use Cases](#examples--use-cases)

---

## 🤖 Workspace Assistant

**The main tool for finding docs, scripts, and getting recommendations.**

### **Interactive Mode (Recommended)**

```bash
just assist
```

**Opens interactive menu with options:**
- 🔍 Search for files
- 📁 Find related content
- 📍 Get file placement suggestions
- 💡 Ask for help with tasks
- 📊 View searchable locations

---

### **Search for Files**

```bash
just search "query"
```

**Searches across:**
- 📁 `docs/` - All documentation
- 📁 `scripts/` - All Python/shell scripts
- 📁 `vault/` - Obsidian vault content (via symlinks)

**Examples:**
```bash
# Find 1Password docs
just search "1password"

# Find credential-related files
just search "credentials"

# Find deployment docs
just search "deploy"

# Find Firebase-related content
just search "firebase"
```

**Output:**
```
🔍 Searching for: "1password"

📁 docs/
  ✓ 1PASSWORD_MIGRATION_GUIDE.md
  ✓ 1PASSWORD_VAULTS_GUIDE.md
  ✓ 1PASSWORD_VAULT_SETUP.md

📁 scripts/
  ✓ migrate-to-1password.py
  ✓ get-from-1password.py

Found 5 matches
```

---

### **Find Related Content**

```bash
just find "topic"
```

**Finds related docs, scripts, and vault content for a topic.**

**Examples:**
```bash
# Find everything about credentials
just find "credentials"

# Find Obsidian-related content
just find "obsidian"

# Find deployment content
just find "deployment"
```

**Output:**
```
🎯 Finding content related to: "credentials"

📚 Documentation:
  • CREDENTIALS_QUICK_START.md
  • ADD_CREDENTIALS_GUIDE.md
  • ENVMAN_FEATURES.md

🔧 Scripts:
  • add-credentials-improved.py
  • search-credentials.py
  • clean-empty-credentials.py

📖 Vault:
  • vault/synced-docs/CREDENTIALS_QUICK_START.md
```

---

### **Get Recommendations**

```bash
just ask "what I need help with"
```

**Get file/script recommendations for your task.**

**Examples:**
```bash
# Get deployment help
just ask "how to deploy to vercel"

# Get credential help
just ask "add new API key"

# Get documentation help
just ask "create a runbook"

# Get vault help
just ask "sync documentation to obsidian"
```

**Output:**
```
💡 Recommendations for: "add new API key"

📚 Relevant Docs:
  1. docs/CREDENTIALS_QUICK_START.md
     "Quick guide for adding credentials"
  
  2. docs/ADD_CREDENTIALS_GUIDE.md
     "Detailed credential management guide"

🔧 Scripts to Use:
  1. scripts/add-credentials-improved.py
     Command: just add-creds
  
  2. scripts/migrate-to-1password.py
     Command: just op-migrate

💡 Suggested Workflow:
  1. Run: just add-creds
  2. Or migrate to 1Password: just op-migrate-preview
```

---

### **Show All Searchable Locations**

```bash
just locations
```

**Shows all areas you can search:**

```
📂 Searchable Locations:

docs/
  Purpose: Project documentation and guides
  Types: .md files
  When to use: Looking for how-to guides, references, documentation

scripts/
  Purpose: Automation scripts and tools
  Types: .py, .sh files
  When to use: Need to run a command or automate a task

vault/
  Purpose: Live link to Obsidian vault (all folders)
  Types: .md files
  When to use: Browse vault structure or access any vault folder

vault/projects/
  Purpose: Project documentation and ADRs
  Types: .md files
  When to use: Working on projects, ADRs, project planning

vault/daily-notes/
  Purpose: Daily notes and journals
  Types: .md files
  When to use: Daily journaling, tracking work, meeting notes

vault/runbooks/
  Purpose: Operational runbooks and procedures
  Types: .md files
  When to use: Deployment, incident response, operations
```

---

### **File Placement Suggestions**

```bash
just place "filename"
```

**Get suggestions on where to place a new file.**

**Examples:**
```bash
# Where to put a new guide?
just place "docker-setup-guide.md"

# Where to put a script?
just place "backup-database.sh"

# Where to put a runbook?
just place "deployment-runbook.md"
```

**Output:**
```
📍 Placement suggestion for: "docker-setup-guide.md"

Recommended: docs/
Reasoning: Project documentation belongs in docs/ folder

Alternative locations:
  • vault/synced-docs/ (if you want it in Obsidian too)
  • vault/resources/ (if it's a learning resource)
```

---

## 🗃️ Vault Search

**Search your Obsidian vault content.**

### **Search Vault via Bridge**

```bash
just vault-search "query"
```

**Searches vault content through bridge script.**

**Examples:**
```bash
just vault-search "deployment"
just vault-search "firebase"
just vault-search "API"
```

---

### **Search Vault via Obsidian CLI**

```bash
just obs-search "query"
```

**Searches using Obsidian CLI (if configured).**

**Examples:**
```bash
just obs-search "meeting notes"
just obs-search "TODO"
just obs-search "project alpha"
```

---

## 🔐 Credential Search

**Find and query credentials in environment files.**

### **Search Credentials**

```bash
just cred-search "query"
```

**Searches credential names.**

**Examples:**
```bash
# Find OpenAI credentials
just cred-search "OPENAI"

# Find AWS credentials
just cred-search "AWS"

# Find database credentials
just cred-search "DATABASE"
```

**Output:**
```
🔍 Searching for: "OPENAI"

📁 .env.local
  ✓ OPENAI_API_KEY
     Line: 16
     Value: sk-proj-********************... (164 chars)
```

---

### **List All Credentials**

```bash
just cred-list           # Show all (including empty)
just cred-list-filled    # Show only filled
just cred-summary        # Show summary
just cred-by-type        # Group by type
just cred-empty          # Show only empty
```

---

## 📚 Documentation Search

**Find specific documentation files.**

### **Using find Command**

```bash
# Find all markdown files
find docs -name "*.md"

# Find specific doc
find docs -name "*1password*"

# Find runbooks
find docs/runbooks -name "*.md"
```

---

### **Using grep**

```bash
# Search content in docs
grep -r "1password" docs/

# Search for specific term
grep -r "deployment" docs/

# Search in specific folder
grep -r "firebase" docs/runbooks/
```

---

### **Using Workspace Assistant**

```bash
# Best option - intelligent search
just search "1password"

# Find related docs
just find "deployment"
```

---

## 🔧 Script Discovery

**Find scripts for specific tasks.**

### **List All Scripts**

```bash
# List scripts directory
ls -la scripts/

# Find Python scripts
find scripts -name "*.py"

# Find shell scripts
find scripts -name "*.sh"
```

---

### **Search Scripts by Purpose**

```bash
# Find credential scripts
just search "credentials"

# Find vault scripts
just search "vault"

# Find deployment scripts
just search "deploy"
```

---

### **Using Workspace Assistant**

```bash
# Ask for script recommendations
just ask "add credentials"
just ask "sync docs"
just ask "migrate to 1password"
```

---

## 💡 Examples & Use Cases

### **Example 1: "I need to add a new API key"**

```bash
# Option 1: Ask for help
just ask "add new API key"

# Option 2: Search for credentials
just search "credentials"

# Option 3: Find credential docs
just find "credentials"

# Result: Recommended commands shown
# → just add-creds
```

---

### **Example 2: "How do I deploy to Firebase?"**

```bash
# Search for Firebase content
just search "firebase"

# Find related docs
just find "firebase"

# Ask for help
just ask "deploy to firebase"

# Result: Firebase runbook found
# → docs/runbooks/FIREBASE_CLI_—_ADMIN_&_OWNER_RUNBOOK_RUNBOOK.md
```

---

### **Example 3: "Where is the 1Password migration guide?"**

```bash
# Search for 1Password docs
just search "1password"

# Result: Found
# → docs/1PASSWORD_MIGRATION_GUIDE.md
# → docs/1PASSWORD_VAULTS_GUIDE.md
# → docs/1PASSWORD_VAULT_SETUP.md
```

---

### **Example 4: "What scripts exist for Obsidian?"**

```bash
# Search for Obsidian scripts
just search "obsidian"

# Or find related content
just find "obsidian"

# Result: Shows all Obsidian scripts
# → sync-docs-to-vault.py
# → link-vault-to-ide.py
# → run-obsidian-cli.py
```

---

### **Example 5: "Where should I put a new deployment guide?"**

```bash
# Get placement suggestion
just place "kubernetes-deployment-guide.md"

# Result: Recommends docs/ or vault/runbooks/
```

---

### **Example 6: "Find all empty credentials"**

```bash
# List empty credentials
just cred-empty

# Result: Shows credentials without values
```

---

## 🎯 Search Cheat Sheet

### **Quick Commands**

| I want to... | Command |
|--------------|---------|
| Find a doc | `just search "topic"` |
| Find a script | `just search "script-name"` |
| Get help with task | `just ask "what I need"` |
| Search vault | `just vault-search "query"` |
| Find credentials | `just cred-search "name"` |
| Interactive mode | `just assist` |
| Show locations | `just locations` |
| Find related content | `just find "topic"` |
| Place new file | `just place "filename"` |

---

### **Search Scope**

| Command | Searches Where |
|---------|----------------|
| `just search` | docs/, scripts/, vault/ |
| `just find` | docs/, scripts/, vault/ (related content) |
| `just vault-search` | Obsidian vault only |
| `just obs-search` | Obsidian vault (via CLI) |
| `just cred-search` | .env files only |

---

## 🚀 Best Practices

### **1. Start with Interactive Mode**

```bash
just assist
```

Most user-friendly option with guided interface.

---

### **2. Use Specific Commands**

```bash
# For docs → just search
# For credentials → just cred-search
# For vault → just vault-search
# For help → just ask
```

---

### **3. Combine Commands**

```bash
# Find and then ask
just find "deployment"
just ask "how to deploy"

# Search and then explore
just search "1password"
# Then open the found file
```

---

### **4. Check Locations First**

```bash
just locations
```

Know where things are before searching.

---

## 📊 All Search-Related Commands

```bash
# Workspace Assistant
just assist                          # Interactive mode
just search "query"                  # Search files
just find "topic"                    # Find related content
just ask "prompt"                    # Get recommendations
just place "filename"                # Placement suggestions
just locations                       # Show searchable locations

# Vault Search
just vault-search "query"            # Search vault (bridge)
just obs-search "query"              # Search vault (Obsidian CLI)

# Credential Search
just cred-search "query"             # Search credentials
just cred-list                       # List all credentials
just cred-list-filled                # List filled credentials
just cred-summary                    # Credential summary
just cred-by-type                    # Group by type
just cred-empty                      # List empty credentials

# File Discovery
ls docs/                             # List documentation
ls scripts/                          # List scripts
find docs -name "*.md"               # Find markdown files
grep -r "term" docs/                 # Search in docs
```

---

## 🎓 Learning Path

**New users - start here:**

1. **Interactive Mode**
   ```bash
   just assist
   ```

2. **Learn Locations**
   ```bash
   just locations
   ```

3. **Try Searching**
   ```bash
   just search "credentials"
   ```

4. **Ask for Help**
   ```bash
   just ask "add API key"
   ```

5. **Find Related Content**
   ```bash
   just find "deployment"
   ```

---

## 📚 Related Docs

- **Workspace Organization:** `docs/REPOSITORY_STRUCTURE.md`
- **Vault Linking:** `docs/VAULT_LINKING_GUIDE.md`
- **Documentation Sync:** `docs/DOCS_SYNC_GUIDE.md`
- **Justfile Guide:** `docs/JUSTFILE_GUIDE.md`

---

**Questions? Run `just assist` for interactive help!** 🔍✨
