# 🎯 Cursor IDE Guide

Optimize your Cursor setup for this project with vault integration, AI assistance, and productivity tips.

---

## 🚀 Quick Start

### Your Workspace

**Open either:**
- `MYHOME/` (this folder) — use Command Palette tasks (cwd is `CODE/`)
- `MYHOME/CODE/` — same tasks, relative to the repo root

**Cursor is already configured for this project!**

- ✅ `.cursorrules` - AI context rules
- ✅ `cursor-config.json` - Project settings
- ✅ `.vscode/tasks.json` - Command Palette tasks (`MYHOME/.vscode` and `CODE/.vscode`)
- ✅ `vault/` - Live Obsidian access (including daily-notes)
- ✅ All commands in justfile

---

## 📂 Folder Structure in Cursor

```
CODE/
├── 📄 docs/          ← All documentation
├── 🔗 vault/         ← Live link to Obsidian (edit here!)
│   ├── daily-notes/  → Obsidian: 01_Daily/
│   ├── projects/     → Obsidian: 02_Projects/
│   ├── runbooks/     → Obsidian: 04_Runbooks/
│   ├── resources/    → Obsidian: 03_Resources/
│   ├── synced-docs/  → Obsidian: 05_Documentation/CODE/
│   └── templates/    → Obsidian: _Templates/
├── ⚙️ .vscode/       ← Cursor tasks + debug configs
├── 🐍 scripts/       ← Python scripts
├── 📋 examples/      ← Sample configs
└── 📐 templates/     ← Reusable templates
```

---

## ⚡ Cursor Features You Have

### 1. **AI Context (.cursorrules)**

**Cursor AI knows about:**
- Security rules (never commit secrets)
- Project structure
- Vault integration
- Common commands
- Coding conventions

**Try asking:**
- "Add a new environment variable"
- "Create a deployment runbook"
- "How do I link the vault?"
- "Show me the security checks"

---

### 2. **Quick Commands (Command Palette)**

**How to run:** `Cmd+Shift+P` → type **Tasks: Run Task** → pick a task:

| Task | Runs |
|------|------|
| **Link Vault** | `just link-vault` |
| **Sync Docs** | `just sync-docs` |
| **Check Repo** | `just check-repo` |
| **Organize Repo** | `just organize-repo-apply` |
| **Vault Link Status** | `just link-vault-status` |

These live in `.vscode/tasks.json`. The names in `cursor-config.json` (`linkVault`, `syncDocs`, …) are a reference map only — use **Tasks: Run Task** or the terminal.

---

### 3. **Vault Integration**

**Edit Obsidian notes directly in Cursor:**

```bash
# In Cursor terminal
code vault/projects/MyProject.md

# Or use file explorer:
# vault/ → projects/ → MyProject.md
```

**Changes sync instantly to Obsidian!** ⚡

---

## 🎨 Recommended Cursor Settings

### Settings to Enable

**File: Preferences → Settings (Cmd+,)**

```json
{
  // Auto-save for instant Obsidian sync
  "files.autoSave": "afterDelay",
  "files.autoSaveDelay": 1000,
  
  // Markdown preview
  "markdown.preview.fontSize": 14,
  "markdown.preview.lineHeight": 1.6,
  
  // Git integration
  "git.enableSmartCommit": true,
  "git.confirmSync": false,
  
  // Terminal
  "terminal.integrated.fontSize": 13,
  "terminal.integrated.fontFamily": "MesloLGS NF",
  
  // Minimap (optional)
  "editor.minimap.enabled": true,
  
  // Auto-reload when files change (for Obsidian edits)
  "files.watcherExclude": {
    "**/.git/objects/**": true,
    "**/node_modules/**": true,
    "**/.venv/**": true
  }
}
```

---

## 🔧 Cursor Extensions to Install

### Recommended Extensions

**1. Markdown All in One**
- Better markdown editing
- Keyboard shortcuts
- Table of contents

**2. Markdown Preview Enhanced**
- Better preview
- Mermaid diagrams
- Math equations

**3. GitLens**
- Supercharged git
- Blame annotations
- History view

**4. Python**
- IntelliSense
- Debugging
- Linting

**5. Shell Script (bash)**
- Syntax highlighting
- Shellcheck integration

**6. Rainbow CSV**
- Better .env file viewing

**7. Todo Tree**
- Find TODO comments
- Task tracking

---

## 💡 Cursor-Specific Workflows

### 1. **Edit Vault Notes with AI**

**Workflow:**
```
1. Open vault note in Cursor
   code vault/projects/MyProject.md

2. Select text

3. Ask Cursor AI (Cmd+K):
   "Improve this documentation"
   "Add code examples"
   "Create a mermaid diagram"

4. Save (Cmd+S)

5. View in Obsidian → Changes already there!
```

---

### 2. **Use AI to Generate Scripts**

**Workflow:**
```
1. Open new Python file
   code scripts/new-script.py

2. Type comment:
   # Create a script to export env vars to JSON

3. Press Cmd+K

4. Cursor AI generates the script using:
   - .cursorrules context
   - Project patterns
   - Security rules

5. Review and save
```

---

### 3. **Multi-File Editing**

**Edit multiple files simultaneously:**

```
1. Cmd+P → Search files
   
2. Open multiple files:
   - vault/projects/Project1.md
   - vault/projects/Project2.md
   - vault/runbooks/Deployment.md

3. Split editors (Cmd+\)

4. Edit all at once

5. All changes sync to Obsidian
```

---

### 4. **Terminal Integration**

**Use integrated terminal (Ctrl+`):**

```bash
# Quick commands (no cd needed)
just link-vault
just sync-docs
just check-repo

# Shell aliases work too
sync-docs
morning
obs-tasks

# Python scripts
py scripts/organize-repo.py --check
```

---

### 5. **Search Across Vault**

**Find anything in Obsidian:**

```
1. Cmd+Shift+F (Find in Files)

2. Search location: vault/

3. Search term: "deployment"

4. Results show all vault notes

5. Click to open and edit
```

---

## 🎯 Cursor AI Prompts to Try

### Documentation

```
"Create a deployment runbook in vault/runbooks/ 
 for deploying this application"
```

```
"Update vault/projects/MyProject.md with:
 - Current status
 - Next steps
 - Technical decisions"
```

### Code Generation

```
"Create a script to backup environment files
 following the project patterns in scripts/"
```

```
"Add validation to scripts/add-credentials.py
 for email format and URL format"
```

### Analysis

```
"Analyze scripts/organize-repo.py and suggest
 improvements for error handling"
```

```
"Review .cursorrules and suggest additional
 context for AI to know"
```

### Refactoring

```
"Refactor scripts/setup-env.py to use
 the _usage_tracker.py module"
```

```
"Extract common validation logic from
 all scripts into a shared module"
```

---

## 🔥 Cursor Shortcuts

### Essential Shortcuts

| Shortcut | Action |
|----------|--------|
| **Cmd+K** | AI chat/edit |
| **Cmd+L** | AI chat in sidebar |
| **Cmd+Shift+P** | Command palette |
| **Cmd+P** | Quick file open |
| **Cmd+Shift+F** | Find in files |
| **Cmd+Shift+H** | Replace in files |
| **Cmd+B** | Toggle sidebar |
| **Cmd+J** | Toggle terminal |
| **Ctrl+`** | New terminal |
| **Cmd+\\** | Split editor |
| **Cmd+W** | Close tab |
| **Cmd+Shift+T** | Reopen closed tab |
| **Cmd+Shift+V** | Markdown preview |

### Multi-Cursor

| Shortcut | Action |
|----------|--------|
| **Cmd+D** | Select next occurrence |
| **Cmd+Shift+L** | Select all occurrences |
| **Opt+Click** | Add cursor |
| **Opt+Shift+↑/↓** | Add cursor above/below |
| **Cmd+U** | Undo last cursor |

---

## 🔗 Vault Editing in Cursor

### Best Practices

**1. Edit in Cursor when:**
- ✅ Writing code in markdown
- ✅ Bulk find/replace
- ✅ Multi-file edits
- ✅ Need git tracking
- ✅ Using AI for generation

**2. Edit in Obsidian when:**
- ✅ Quick notes
- ✅ Using graph view
- ✅ Creating links
- ✅ Using Obsidian plugins
- ✅ Mobile editing

---

## 🎨 Cursor Theme Setup

### Recommended Themes

**Dark Themes:**
- Dark+ (default)
- One Dark Pro
- Dracula

**Light Themes:**
- Light+ (default)
- Quiet Light
- Solarized Light

**Font:**
```json
{
  "editor.fontFamily": "MesloLGS NF, Monaco, 'Courier New', monospace",
  "editor.fontSize": 13,
  "editor.lineHeight": 22
}
```

---

## 📊 Project Dashboard in Cursor

### Quick Access Panel (already configured)

**File:** `.vscode/tasks.json` (committed; appears in Command Palette)

**Run:** `Cmd+Shift+P` → **Tasks: Run Task** → choose:

- Link Vault
- Sync Docs
- Check Repo
- Organize Repo
- Vault Link Status

Or from the menu: **Terminal → Run Task…**

---

## 🐛 Debugging in Cursor

### Python Debugging

**File:** `.vscode/launch.json` (already configured)

Use **Run and Debug** (or F5) with:

- **Python: Current File** — debug the open script
- **Python: Script with Args** — pick a script under `scripts/`

Example config (already in the repo):

```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "name": "Python: Current File",
      "type": "debugpy",
      "request": "launch",
      "program": "${file}",
      "console": "integratedTerminal"
    },
    {
      "name": "Python: Script with Args",
      "type": "debugpy",
      "request": "launch",
      "program": "${workspaceFolder}/scripts/${input:scriptName}",
      "args": [],
      "console": "integratedTerminal"
    }
  ],
  "inputs": [
    {
      "id": "scriptName",
      "type": "promptString",
      "description": "Script name (e.g., organize-repo.py)"
    }
  ]
}
```

---

## 💬 Cursor AI Best Practices

### Effective Prompts

**Good prompts:**
```
✓ "Following the project's security rules, add a new env var"
✓ "Create a runbook in vault/runbooks/ for database backup"
✓ "Refactor this to use the _usage_tracker module"
✓ "Add error handling following patterns in other scripts"
```

**Less effective:**
```
✗ "Make it better"
✗ "Fix this"
✗ "Add features"
```

### Using Context

**Cursor AI has context from:**
1. `.cursorrules` - Project rules
2. `cursor-config.json` - Configuration
3. Open files - Current work
4. File tree - Project structure
5. Git history - Changes

**Leverage this:**
```
"Look at scripts/add-credentials.py and create a similar
 script for managing API keys"
```

---

## 🔄 Sync Workflow

### Daily Workflow

**Morning:**
```bash
# 1. Open Cursor
cursor ~/Documents/MYHOME/CODE

# 2. Check vault links
just link-vault-status

# 3. Sync docs
just sync-docs

# 4. Check organization
just check-repo

# 5. Run morning routine
morning
```

**During work:**
```
- Edit files in vault/ → Obsidian updates
- Edit files in docs/ → Run sync-docs
- Create scripts → Follow naming convention
- Commit often → Git integration
```

**End of day:**
```bash
# Sync final changes
just sync-docs

# Check status
git status

# Commit work
git add -A
git commit -m "Daily updates"

# Optional: organize
just check-repo
```

---

## 🛠️ Troubleshooting

### Cursor-Specific Issues

**Issue 1: AI not responding**
```
Fix: Reload Cursor (Cmd+Shift+P → "Reload Window")
```

**Issue 2: Vault files not updating**
```
Fix: Check auto-save is enabled
Settings → "files.autoSave": "afterDelay"
```

**Issue 3: Terminal command not found**
```
Fix: Reload shell
Ctrl+` → Type: source ~/.zshrc
```

**Issue 4: Git integration not working**
```
Fix: Check git is initialized
Terminal → git status
If error: git init
```

---

## 📚 Quick Reference

### File Locations

| What | Where |
|------|-------|
| **Documentation** | `docs/` |
| **Vault notes** | `vault/` |
| **Scripts** | `scripts/` |
| **Cursor config** | `cursor-config.json` |
| **Cursor rules** | `.cursorrules` |
| **Commands** | `justfile` |

### Quick Commands

| Command | What |
|---------|------|
| `just link-vault` | Link Obsidian |
| `just sync-docs` | Sync documentation |
| `just check-repo` | Check organization |
| `sync-docs` | (alias) Sync docs |
| `morning` | (alias) Morning routine |

### Cursor AI

| Shortcut | What |
|----------|------|
| **Cmd+K** | Inline AI edit |
| **Cmd+L** | AI chat sidebar |
| **Tab** | Accept suggestion |
| **Esc** | Dismiss suggestion |

---

## 🎯 Pro Tips

### 1. **Use Cursor Composer**

**Cmd+Shift+I** - Multi-file AI editing
- Edit multiple files at once
- Refactor across project
- Generate related files

---

### 2. **Code Reviews with AI**

```
1. Select code
2. Cmd+K
3. "Review this for security issues"
4. Get feedback based on .cursorrules
```

---

### 3. **Documentation Generation**

```
1. Select function/script
2. Cmd+K
3. "Add comprehensive docstring"
4. AI uses project conventions
```

---

### 4. **Quick File Navigation**

```
Cmd+P → Type partial name:
- "org" → organize-repo.py
- "vault link" → VAULT_LINKING_GUIDE.md
- "curse" → cursor-config.json
```

---

### 5. **Integrated Terminal Tips**

```bash
# Split terminal: Cmd+\
# New terminal: Ctrl+Shift+`
# Clear: Cmd+K
# Select all: Cmd+A
# Copy: Cmd+C (in terminal)
```

---

## 📖 Learning Resources

### Cursor-Specific

- **Docs:** https://cursor.sh/docs
- **Forum:** https://forum.cursor.sh
- **Discord:** https://discord.gg/cursor

### This Project

- [`README.md`](../README.md) - Project overview
- [`docs/README.md`](README.md) - All documentation
- [`VAULT_LINKING_GUIDE.md`](VAULT_LINKING_GUIDE.md) - Vault integration
- [`QUICK_START.md`](QUICK_START.md) - Get started

---

## ✅ Checklist: Optimize Your Cursor

**Configuration:**
- [ ] Reviewed `.cursorrules`
- [ ] Updated `cursor-config.json`
- [ ] Enabled auto-save
- [ ] Set up git integration
- [ ] Configured terminal

**Extensions:**
- [ ] Installed Markdown extensions
- [ ] Installed GitLens
- [ ] Installed Python extension
- [ ] Installed Shell Script support

**Workflow:**
- [ ] Linked vault (`just link-vault`)
- [ ] Synced docs (`just sync-docs`)
- [ ] Tested AI prompts (Cmd+K)
- [ ] Set up shortcuts
- [ ] Configured theme/font

**Practice:**
- [ ] Edited vault file in Cursor
- [ ] Used multi-cursor editing
- [ ] Tried AI code generation
- [ ] Searched across files
- [ ] Committed with git

---

**Your Cursor is now optimized for this project!** 🎯

**Key features:**
- ✅ AI understands project context
- ✅ Vault integrated for live editing (6/6 links)
- ✅ Command Palette tasks via `.vscode/tasks.json`
- ✅ All tools accessible via `just`

**Happy coding in Cursor!** 🚀

**Last updated:** 2026-07-15 (daily-notes fix + Command Palette tasks)
