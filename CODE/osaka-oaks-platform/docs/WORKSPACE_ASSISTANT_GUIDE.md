# 🤖 Workspace Assistant Guide

Your intelligent helper for navigating docs, scripts, and vault content. Find the right file, place new files correctly, and get task-specific recommendations.

---

## 🎯 What It Does

**Workspace Assistant helps you:**
- ✅ Search across docs, scripts, and vault folders
- ✅ Find related documentation for any topic
- ✅ Discover relevant scripts for your task
- ✅ Get intelligent file placement suggestions
- ✅ Receive context-aware recommendations
- ✅ Navigate between IDE and Obsidian seamlessly

**Think of it as:** Your workspace knowledge base + intelligent search + placement assistant.

---

## 🚀 Quick Start

### Interactive Mode (Easiest)

```bash
just assist
```

**Opens interactive assistant:**
```
🤖 Workspace Assistant
======================================================================

I can help you:
  • Find documentation, scripts, and vault content
  • Suggest where to place files
  • Recommend relevant resources for your task

Commands:
  search <query>    - Search all locations
  find <topic>      - Find related docs/scripts/vault content
  place <filename>  - Suggest where to place a file
  prompt <question> - Get recommendations for your task
  locations         - Show all searchable locations
  help              - Show this help
  quit              - Exit

======================================================================

📝 What do you need? >
```

---

## 📋 Commands

### 1. **Search** - Find Files

**Find files by name or content:**

```bash
# Search for anything
just search "iam"
just search "deployment"
just search "obsidian"

# Or direct command
python3 scripts/workspace-assistant.py --search "vault"
```

**Output:**
```
🔍 Searching for: 'iam'...

✅ Found 3 results:

1. ADR-001 IAM Role Strategy.md
   📍 vault/projects
   📄 /Users/.../vault/projects/ADR-001 IAM Role Strategy.md
   ⭐ Score: 48

2. ADR_WORKFLOW_GUIDE.md
   📍 docs
   📄 /Users/.../docs/ADR_WORKFLOW_GUIDE.md
   ⭐ Score: 29
```

**Searches:**
- ✅ File names
- ✅ File contents
- ✅ All configured locations
- ✅ Ranks by relevance

---

### 2. **Find** - Discover Related Content

**Find all docs, scripts, and vault content for a topic:**

```bash
# Find everything related to a topic
just find "deployment"
just find "environment"
just find "security"

# Or direct command
python3 scripts/workspace-assistant.py --find "aws"
```

**Output:**
```
🔍 Finding related content for: 'deployment'...

📚 Related Documentation:
   • DEPLOY_QUICK_REF.md
     /Users/.../docs/DEPLOY_QUICK_REF.md
   • PATH_TO_PROD_RUNBOOK.md
     /Users/.../docs/PATH_TO_PROD_RUNBOOK.md

🔧 Related Scripts:
   • deployment_tracker.py
     /Users/.../scripts/deployment_tracker.py

📝 Related Vault Content:
   • Deployment Runbook.md
     /Users/.../vault/runbooks/Deployment Runbook.md
```

**Shows:**
- ✅ Top 5 related docs
- ✅ Top 5 related scripts
- ✅ Top 5 related vault items
- ✅ Full paths for each

---

### 3. **Place** - Get File Placement Suggestions

**Figure out where to put a new file:**

```bash
# Suggest placement for a file
just place "api-design-decisions.md"
just place "backup-database.sh"
just place "deployment-checklist.md"

# Or direct command
python3 scripts/workspace-assistant.py --place "my-script.py"
```

**Output:**
```
📂 Suggesting placement for: 'deployment-checklist.md'...

📝 Brief description (optional): operational procedure for deployment

✅ Placement Recommendations:

1. vault/runbooks/
   💡 Operational procedures belong in vault/runbooks/
   ⭐ Score: 8

2. vault/projects/
   💡 Project documentation belongs in vault/projects/
   ⭐ Score: 5

3. docs/
   💡 Project documentation belongs in docs/ folder
   ⭐ Score: 5
```

**Considers:**
- ✅ File extension
- ✅ Filename keywords
- ✅ Description
- ✅ Placement rules

---

### 4. **Ask** - Get Task Recommendations

**Ask what you need and get intelligent suggestions:**

```bash
# Get recommendations for your task
just ask "how do I deploy to production"
just ask "need to create an ADR"
just ask "want to learn about AWS"

# Or direct command
python3 scripts/workspace-assistant.py --prompt "how do I sync docs to obsidian"
```

**Output:**
```
🤖 Analyzing: 'how do I deploy to production'...

💡 Suggestions:
   • Search documentation
     📍 docs/
     💬 Your prompt suggests you need a guide or reference
   
   • Search runbooks
     📍 vault/runbooks/
     💬 Your prompt relates to operational procedures

📚 Relevant Documentation:
   • DEPLOY_QUICK_REF.md
   • PATH_TO_PROD_RUNBOOK.md

🔧 Relevant Scripts:
   • deployment_tracker.py

📝 Relevant Vault Content:
   • Deployment Runbook.md
```

**Analyzes intent:**
- ✅ Detects what you're trying to do
- ✅ Suggests where to look
- ✅ Finds related content
- ✅ Gives actionable next steps

---

### 5. **Locations** - See All Searchable Locations

**View all locations the assistant searches:**

```bash
just locations

# Or direct command
python3 scripts/workspace-assistant.py --locations
```

**Output:**
```
📂 Searchable Locations:

📍 docs
   Path: /Users/.../CODE/docs
   Purpose: Reference guides, setup instructions, workflows
   When: Looking for how-to guides, references, or documentation

📍 scripts
   Path: /Users/.../CODE/scripts
   Purpose: Executable scripts for automation and workflows
   When: Need to run a command or automate a task

📍 vault/projects
   Path: /Users/.../CODE/vault/projects
   Purpose: Project-specific docs, architecture decisions, planning
   When: Working on projects, ADRs, or project planning

... (and more)
```

---

## 💡 Real-World Use Cases

### Use Case 1: Starting a New Task

**Scenario:** You need to deploy something but don't know where to start.

```bash
just ask "how do I deploy to production"
```

**Assistant shows you:**
- 📚 `DEPLOY_QUICK_REF.md` - Quick reference
- 📚 `PATH_TO_PROD_RUNBOOK.md` - Step-by-step guide
- 🔧 `deployment_tracker.py` - Deployment script
- 📝 `Deployment Runbook.md` - Detailed procedures

**You learn:** Read the quick ref, follow the runbook, use the script!

---

### Use Case 2: Finding Documentation

**Scenario:** You remember there's a guide about environment variables but can't find it.

```bash
just search "environment"
```

**Assistant finds:**
- `ENVMAN_FEATURES.md`
- `ENV_TEMPLATE_GUIDE.md`
- `env_manager.py`
- `env_setup.py`

**You get:** All environment-related docs and scripts instantly!

---

### Use Case 3: Creating a New File

**Scenario:** You wrote a new script and don't know where to put it.

```bash
just place "backup-postgres.sh"
```

**Assistant suggests:**
1. `scripts/` - Executable scripts belong here (score: 8)
2. `vault/runbooks/` - If it's a procedure (score: 5)

**You decide:** Put it in `scripts/` since it's a utility script!

---

### Use Case 4: Learning New Topic

**Scenario:** Want to learn about Obsidian integration.

```bash
just find "obsidian"
```

**Assistant shows:**
- 📚 `OBSIDIAN_CLI_GUIDE.md`
- 📚 `OBSIDIAN_FILE_CREATION.md`
- 📚 `VAULT_LINKING_GUIDE.md`
- 🔧 `create-obsidian-note.py`
- 🔧 `obsidian_verify.sh`

**You discover:** Complete learning path with docs and tools!

---

### Use Case 5: Architecture Decision

**Scenario:** Need to find existing ADRs and create a new one.

```bash
just find "adr"
```

**Assistant finds:**
- 📚 `ADR_WORKFLOW_GUIDE.md` - How to create ADRs
- 📝 `ADR Template.md` - Template to use
- 📝 `ADR-001 IAM Role Strategy.md` - Example

**Then:**
```bash
just place "ADR-002-Database-Choice.md"
```

**Assistant suggests:** `vault/projects/` for ADRs!

---

## 🔍 Interactive Mode Examples

### Example Session 1: Finding Info

```
📝 What do you need? > search vault

🔍 Searching for: 'vault'...

✅ Found 15 results:

1. VAULT_LINKING_GUIDE.md
   📍 docs
   📄 /Users/.../docs/VAULT_LINKING_GUIDE.md
   ⭐ Score: 85

... (more results)

📝 What do you need? > find vault

🔍 Finding related content for: 'vault'...

📚 Related Documentation:
   • VAULT_LINKING_GUIDE.md
   • DOCS_SYNC_GUIDE.md

... (more content)

📝 What do you need? > quit

✅ Goodbye!
```

---

### Example Session 2: File Placement

```
📝 What do you need? > place deployment-guide.md

📂 Suggesting placement for: 'deployment-guide.md'...

📝 Brief description (optional): step by step deployment procedure

✅ Placement Recommendations:

1. vault/runbooks/
   💡 Operational procedures belong in vault/runbooks/
   ⭐ Score: 11

2. docs/
   💡 Project documentation belongs in docs/ folder
   ⭐ Score: 8

📝 What do you need? > quit

✅ Goodbye!
```

---

### Example Session 3: Task Help

```
📝 What do you need? > how do I create an adr

🤖 Analyzing: 'how do I create an adr'...

💡 Suggestions:
   • Search documentation
     📍 docs/
     💬 Your prompt suggests you need a guide or reference
   
   • Search project ADRs
     📍 vault/projects/
     💬 Your prompt relates to architecture decisions

📚 Relevant Documentation:
   • ADR_WORKFLOW_GUIDE.md

📝 Relevant Vault Content:
   • ADR Template.md
   • ADR-001 IAM Role Strategy.md

📝 What do you need? > quit

✅ Goodbye!
```

---

## 📂 Searchable Locations

### What the Assistant Searches

| Location | Purpose | When to Use |
|----------|---------|-------------|
| **docs/** | Project documentation | Need guides, references, setup instructions |
| **scripts/** | Automation scripts | Need to run a command or automate |
| **vault/** | All vault content | Browse vault or access any vault folder |
| **vault/projects/** | Project docs, ADRs | Working on projects, architecture decisions |
| **vault/daily-notes/** | Daily journals | Daily work tracking, meeting notes |
| **vault/runbooks/** | Operational procedures | Deployment, incidents, operations |
| **vault/resources/** | Learning materials | Learning new tech, keeping references |
| **vault/synced-docs/** | Mirrored CODE docs | View CODE docs in Obsidian |
| **vault/templates/** | Reusable templates | Starting new documents from templates |

---

## 🎯 File Placement Rules

### Where the Assistant Suggests Files Go

**Documentation** (`.md` with guide/readme/doc keywords)
→ `docs/` - Project documentation belongs here

**Scripts** (`.py`, `.sh` with script/automation keywords)
→ `scripts/` - Executable scripts belong here

**ADRs** (`.md` with adr/architecture/decision keywords)
→ `vault/projects/` - Architecture decisions belong here

**Projects** (`.md` with project/planning/design keywords)
→ `vault/projects/` - Project documentation belongs here

**Runbooks** (`.md` with runbook/procedure/deployment keywords)
→ `vault/runbooks/` - Operational procedures belong here

**Daily Notes** (`.md` with daily/journal/log keywords)
→ `vault/daily-notes/` - Daily notes belong here

**Templates** (`.md` with template keyword)
→ `vault/templates/` - Reusable templates belong here

**Learning** (`.md` with tutorial/learning/course keywords)
→ `vault/resources/` - Learning materials belong here

---

## 💡 Pro Tips

### 1. **Use in Your Workflow**

**Before creating a file:**
```bash
just place "my-new-file.md"
# Get suggestion, then create in right place
```

**When stuck on a task:**
```bash
just ask "how do I [your task]"
# Get relevant docs, scripts, and next steps
```

**Exploring a topic:**
```bash
just find "[topic]"
# Discover all related content
```

---

### 2. **Combine with Cursor**

**Find in assistant, open in Cursor:**
```bash
just search "deployment"
# → Shows: PATH_TO_PROD_RUNBOOK.md

code docs/PATH_TO_PROD_RUNBOOK.md
```

---

### 3. **Quick Searches**

**Search from anywhere:**
```bash
cd ~/Downloads
just --working-directory ~/Documents/MYHOME/CODE search "topic"
```

**Or create alias:**
```bash
# In ~/.zshrc
alias ws-search='just --working-directory ~/Documents/MYHOME/CODE search'
alias ws-find='just --working-directory ~/Documents/MYHOME/CODE find'
alias ws-assist='just --working-directory ~/Documents/MYHOME/CODE assist'

# Then:
ws-search "deployment"
ws-find "vault"
```

---

### 4. **Chain Commands**

**Search then open:**
```bash
just search "deployment" && code docs/DEPLOY_QUICK_REF.md
```

**Find related then read:**
```bash
just find "obsidian"
# Review output, then:
code docs/OBSIDIAN_CLI_GUIDE.md
```

---

### 5. **Use for Onboarding**

**New team member? Start here:**
```bash
just assist

# Then:
> search project
> find setup
> find workflow
> locations
```

Shows them the entire workspace structure!

---

## 🤔 Common Questions

### Q: What's the difference between `search` and `find`?

**`search`** - Finds files matching a query (name or content)
- Use when: You know what you're looking for
- Example: `just search "deployment"`
- Returns: Ranked list of matching files

**`find`** - Finds related docs, scripts, AND vault content for a topic
- Use when: You want to explore a topic
- Example: `just find "deployment"`
- Returns: Related content from all three categories

---

### Q: How does file placement scoring work?

**Scoring factors:**
1. **Extension match** (+5 points)
   - `.md` files match doc/vault rules
   - `.py`, `.sh` match script rules

2. **Keyword match** (+3 points each)
   - Filename contains relevant keywords
   - Description contains relevant keywords

**Example:**
```
File: "deploy-to-production.md"
Description: "deployment runbook"

Matches:
- runbook keyword (+3)
- deployment keyword (+3)
- .md extension (+5)
- Total: 11 points → Suggests vault/runbooks/
```

---

### Q: Can I add more locations to search?

**Yes!** Edit `scripts/workspace-assistant.py`:

```python
self.locations = {
    # ... existing locations
    'my-custom-folder': {
        'path': self.code_path / 'custom',
        'description': 'My custom content',
        'file_types': ['.md', '.txt'],
        'purpose': 'Custom files',
        'when_to_use': 'When you need custom content'
    }
}
```

---

### Q: Does it search file contents?

**Yes!** The assistant searches both:
- ✅ File names (fast, always works)
- ✅ File contents (slower, more comprehensive)

Rankings prioritize:
1. Query in filename (score +10)
2. Query in content (score +5)
3. Number of occurrences (score +1 each)

---

### Q: Can I use it from outside the CODE directory?

**Yes!** Use full `just` path:

```bash
just --working-directory ~/Documents/MYHOME/CODE search "query"

# Or create aliases (see Pro Tips above)
```

---

## 🛠️ Advanced Usage

### Direct Python Access

**Use the Python API directly:**

```python
from scripts.workspace_assistant import WorkspaceAssistant

assistant = WorkspaceAssistant()

# Search
results = assistant.search_files("deployment")

# Find related
related = assistant.find_related("obsidian")

# Placement
suggestions = assistant.suggest_placement("my-file.md", "deployment guide")

# Recommendations
recommendations = assistant.get_recommendations("how do I deploy")
```

---

### Custom Queries

**Filter by location:**

```python
# Search only docs
results = assistant.search_files("topic", locations=['docs'])

# Search only vault
results = assistant.search_files("topic", locations=['vault/projects', 'vault/runbooks'])
```

---

## 📊 Summary

| Command | What It Does | Example |
|---------|-------------|---------|
| **`just assist`** | Interactive mode | Guided experience |
| **`just search <query>`** | Find files | `just search "iam"` |
| **`just find <topic>`** | Find related content | `just find "deployment"` |
| **`just place <file>`** | Suggest placement | `just place "my-script.py"` |
| **`just ask <prompt>`** | Get recommendations | `just ask "how do I deploy"` |
| **`just locations`** | Show all locations | View searchable folders |

---

## 🎯 Quick Reference

### Most Common Commands

```bash
# Start interactive assistant
just assist

# Search for anything
just search "deployment"

# Find related content
just find "obsidian"

# Get file placement suggestion
just place "my-new-file.md"

# Ask for help with a task
just ask "how do I create an ADR"
```

---

**Your intelligent workspace navigation is ready!** 🤖

**Try it:**
```bash
just assist
```

**Then:**
- Search for docs
- Find related scripts
- Get file placement suggestions
- Discover vault content

**Your workspace just got smarter!** ✨

**Last updated:** 2026-07-15
