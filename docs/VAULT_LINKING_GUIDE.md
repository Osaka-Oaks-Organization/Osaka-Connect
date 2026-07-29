# 🔗 Vault Linking Guide

Access and edit your Obsidian vault directly in your IDE with live syncing.

---

## 🎯 Quick Start

**Link your vault to IDE:**
```bash
just link-vault
```

**That's it!** Your vault is now in `vault/` folder.

**Edit files in IDE:**
```bash
code vault/projects/MyProject.md
code vault/runbooks/Deployment.md
```

**Changes sync instantly** to Obsidian! ⚡

---

## 🔗 How It Works

### Symlinks (Symbolic Links)

The tool creates **symlinks** from your Obsidian vault folders into your IDE workspace:

```
CODE/vault/                           Obsidian Vault/
├── daily-notes/   ──────────────►   01_Daily/
├── projects/      ──────────────►   02_Projects/
├── runbooks/      ──────────────►   04_Runbooks/
├── resources/     ──────────────►   03_Resources/
├── synced-docs/   ──────────────►   05_Documentation/CODE/
└── templates/     ──────────────►   _Templates/
```

**Not copies** - Direct links to the actual vault folders!

### Bidirectional Sync

- ✅ **Edit in IDE** → Changes appear in Obsidian
- ✅ **Edit in Obsidian** → Changes appear in IDE  
- ✅ **Instant sync** → No manual copying
- ✅ **One source of truth** → Vault is always current

---

## 📁 Linked Folders

### Available in IDE

| IDE Path | Obsidian Folder | Description |
|----------|-----------------|-------------|
| `vault/daily-notes/` | `01_Daily/` | Daily notes and journals |
| `vault/projects/` | `02_Projects/` | Project documentation |
| `vault/runbooks/` | `04_Runbooks/` | Operational runbooks |
| `vault/resources/` | `03_Resources/` | Learning resources |
| `vault/synced-docs/` | `05_Documentation/CODE/` | Synced CODE docs |
| `vault/templates/` | `_Templates/` | Obsidian templates |

Other vault folders can be added in `scripts/link-vault-to-ide.py`.

---

## 🚀 Commands

### Setup Commands

| Command | Description |
|---------|-------------|
| `just link-vault` | Link vault to IDE (create symlinks) |
| `just link-vault-status` | Check link status |
| `just unlink-vault` | Remove all links (vault safe) |

### Direct Usage

```bash
# Check status
python3 scripts/link-vault-to-ide.py --status

# Preview (dry run)
python3 scripts/link-vault-to-ide.py

# Create links
python3 scripts/link-vault-to-ide.py --setup

# Remove links
python3 scripts/link-vault-to-ide.py --remove
```

---

## 📝 Common Workflows

### 1. Edit Project Documentation in IDE

**Scenario:** You want better IDE features (IntelliSense, git diff, multi-cursor) for your Obsidian notes.

```bash
# Open project in IDE
code vault/projects/

# Edit any file
code vault/projects/Payments\ Service.md

# Changes instantly appear in Obsidian!
```

**Benefits:**
- ✅ Full IDE features (autocomplete, syntax highlighting)
- ✅ Git integration (track changes, commit notes)
- ✅ Better search and replace
- ✅ Multi-file editing

---

### 2. Edit Runbooks in IDE

**Scenario:** Updating deployment runbooks with code snippets.

```bash
# List runbooks
ls vault/runbooks/

# Edit runbook
code vault/runbooks/PATH_TO_PROD_RUNBOOK.md

# Add code blocks with syntax highlighting
# Save (Cmd+S)
# Switch to Obsidian - changes already there!
```

---

### 3. Bulk Find and Replace

**Scenario:** You need to update a term across many notes.

```bash
# Search across vault
grep -r "old-term" vault/

# Replace in multiple files (IDE)
# Use Find/Replace across files
# Save all changes
# All notes updated in Obsidian too!
```

---

### 4. View Synced Documentation

**Scenario:** Check what docs were synced from IDE to vault.

```bash
# View synced docs
ls vault/synced-docs/

# Compare with IDE docs
diff docs/QUICK_START.md vault/synced-docs/QUICK_START.md

# Edit in IDE
code vault/synced-docs/OBSIDIAN_CLI_GUIDE.md
```

---

### 5. Use Templates in IDE

**Scenario:** Copy Obsidian template to create new note.

```bash
# View templates
ls vault/templates/

# Copy template
cp vault/templates/Project\ Template.md vault/projects/New\ Project.md

# Edit in IDE
code vault/projects/New\ Project.md
```

---

## ✏️ Live Editing Examples

### Example 1: Edit Project Note

```bash
# Open in IDE
code vault/projects/Payments\ Service.md

# Make changes:
# - Add code snippets
# - Update architecture diagrams
# - Fix typos
# - Add TODOs

# Save (Cmd+S)

# Switch to Obsidian
# → Changes already visible!
# → Links still work!
# → Graph updated!
```

### Example 2: Batch Update

```bash
# Find all mentions of "API v1"
grep -r "API v1" vault/projects/

# Replace with "API v2" using IDE
# (Find in Files → Replace All)

# All files updated in Obsidian instantly
```

### Example 3: Create New Note

```bash
# Create new note in IDE
echo "# New Feature\n\nDetails here..." > vault/projects/New\ Feature.md

# Open in IDE
code vault/projects/New\ Feature.md

# Edit with full IDE features

# Note appears in Obsidian immediately
```

---

## 🎨 IDE Features You Get

### VS Code / Cursor Benefits

1. **Syntax Highlighting**
   - Better markdown rendering
   - Code block syntax highlighting
   - YAML frontmatter highlighting

2. **IntelliSense**
   - Auto-complete file links
   - Snippet suggestions
   - Path completion

3. **Git Integration**
   - Track note changes
   - Commit note versions
   - View note history
   - Blame annotations

4. **Powerful Search**
   - Regex search
   - Find in files
   - Replace across files
   - Case-sensitive/insensitive

5. **Multi-Cursor Editing**
   - Edit multiple lines
   - Column selection
   - Batch edits

6. **Extensions**
   - Markdown preview
   - Mermaid diagrams
   - Spell check
   - Word count

---

## 🔄 Sync Behavior

### Instant Changes

**When you edit in IDE:**
```
1. Save file in IDE (Cmd+S)
2. File immediately updates on disk
3. Obsidian detects change (file watcher)
4. Obsidian auto-refreshes view
```

**When you edit in Obsidian:**
```
1. Type in Obsidian (auto-saves)
2. File immediately updates on disk
3. IDE detects change (file watcher)
4. IDE shows "file changed" notification
5. Click "Reload" or enable auto-reload
```

### Conflict Resolution

**If you edit the same file in both:**
- ⚠️ **Last save wins**
- Obsidian auto-saves frequently (every few seconds)
- IDE saves on Cmd+S
- **Best practice:** Edit in one place at a time

**Safe workflow:**
1. Edit in IDE or Obsidian (pick one)
2. Save and close
3. Switch to other tool
4. Changes already there

---

## ⚙️ Configuration

### Linked Folders Configuration

The script links these folders by default:

```python
link_config = {
    '02_Projects': {
        'link_name': 'projects',
        'description': 'Project documentation',
    },
    '04_Runbooks': {
        'link_name': 'runbooks',
        'description': 'Operational runbooks',
    },
    '03_Resources': {
        'link_name': 'resources',
        'description': 'Learning resources',
    },
    '05_Documentation/CODE': {
        'link_name': 'synced-docs',
        'description': 'Synced CODE documentation',
    },
    '_Templates': {
        'link_name': 'templates',
        'description': 'Obsidian templates',
    }
}
```

### Add More Folders

Edit `scripts/link-vault-to-ide.py` to add more:

```python
'06_Archive': {
    'link_name': 'archive',
    'description': 'Archived notes',
    'watch': False
}
```

Then run: `just link-vault`

---

## 📊 Status Check

### Check Link Health

```bash
just link-vault-status
```

**Output:**
```
======================================================================
🔗 Vault Link Status
======================================================================

Vault Location:
  /Users/.../VAULTS/Jarrel Knowledge Hub

Links Location:
  /Users/.../CODE/vault

Link Status:

  projects             ✓ linked
  resources            ✓ linked
  runbooks             ✓ linked
  synced-docs          ✓ linked
  templates            ✓ linked

────────────────────────────────────────────────────────────────────
Summary:
  Total: 5
  Working: 5

✅ All links working!
```

### Check Individual Link

```bash
# Check if link is valid
ls -la vault/projects

# Should show: vault/projects -> /Users/.../02_Projects
```

---

## 🛠️ Troubleshooting

### Link Not Working

**Problem:**
```bash
$ ls vault/projects
ls: vault/projects: No such file or directory
```

**Fix:**
```bash
# Recreate links
just link-vault

# Check status
just link-vault-status
```

---

### Changes Not Appearing

**Problem:** Edit file in IDE, don't see changes in Obsidian

**Solutions:**

1. **Check auto-save:**
   ```bash
   # Make sure you saved (Cmd+S)
   ```

2. **Refresh Obsidian:**
   ```
   - In Obsidian, press Cmd+R
   - Or close and reopen the note
   ```

3. **Check file path:**
   ```bash
   # Make sure you're editing the linked file
   pwd  # Should show .../CODE/vault/...
   ```

---

### Permission Denied

**Problem:**
```bash
$ code vault/projects/note.md
Permission denied
```

**Fix:**
```bash
# Check permissions
ls -la vault/projects/

# Fix permissions
chmod 644 vault/projects/*.md
```

---

### Broken Symlink

**Problem:**
```bash
$ ls vault/
projects -> /path/that/doesnt/exist (red)
```

**Fix:**
```bash
# Remove and recreate
just unlink-vault
just link-vault
```

---

### Vault Path Changed

**Problem:** Moved vault to different location

**Fix:**
Edit `scripts/link-vault-to-ide.py`:
```python
self.vault_path = Path("/New/Path/To/Vault")
```

Then:
```bash
just unlink-vault
just link-vault
```

---

## ⚠️ Important Notes

### Git Considerations

**Do:**
- ✅ Edit vault notes in IDE
- ✅ Use git for CODE repo
- ✅ Keep vault separate

**Don't:**
- ❌ Commit vault/ symlinks (already gitignored)
- ❌ Commit vault content to CODE repo
- ❌ Delete vault through CODE repo

### Safety

**Safe operations:**
- ✅ Edit files inside `vault/*`
- ✅ Create new files
- ✅ Delete symlinks (`rm vault/projects`)

**Dangerous operations:**
- ⚠️ `rm -rf vault/projects/*` (deletes vault content!)
- ⚠️ `mv vault/projects/` (could break link)
- ⚠️ Editing with root permissions

**Protection:**
```bash
# If you accidentally delete files
# Check Obsidian's .trash folder
ls ~/Documents/MYHOME/VAULTS/Jarrel\ Knowledge\ Hub/.trash/
```

### Obsidian Plugins

Some Obsidian plugins might behave differently:
- **Dataview:** Works fine
- **Templater:** Works fine  
- **Graph view:** Updates automatically
- **Backlinks:** Update automatically

---

## 💡 Pro Tips

### 1. Auto-Reload in IDE

**VS Code/Cursor:**
```json
// settings.json
{
  "files.autoSave": "afterDelay",
  "files.autoSaveDelay": 1000
}
```

### 2. Quick Open Files

```bash
# Open recent project note
code vault/projects/$(ls -t vault/projects/*.md | head -1)

# Search and open
find vault/ -name "*payment*" -type f
```

### 3. Git Track Vault Changes

```bash
# Initialize git in vault (separate repo)
cd ~/Documents/MYHOME/VAULTS/Jarrel\ Knowledge\ Hub/
git init
git add .
git commit -m "Initial vault snapshot"

# Now you can track note history
```

### 4. Use IDE Terminal

```bash
# Search vault from IDE terminal
grep -r "TODO" vault/

# Count notes
find vault/ -name "*.md" | wc -l

# Find large files
find vault/ -name "*.md" -size +100k
```

### 5. Snippets for Obsidian

**VS Code/Cursor snippets:**
```json
// markdown.json
{
  "Obsidian Link": {
    "prefix": "oblink",
    "body": "[[${1:note}]]"
  },
  "Obsidian Tag": {
    "prefix": "obtag",
    "body": "#${1:tag}"
  }
}
```

### 6. Watch for Changes

```bash
# Watch vault changes in real-time
watch -n 1 'ls -lht vault/projects/*.md | head -5'

# Or use fswatch
fswatch vault/ | xargs -n1 echo "Changed:"
```

---

## 🎯 Use Cases

### 1. **Technical Documentation**
- Write runbooks in IDE with code highlighting
- Test code snippets as you write
- Use git to track runbook versions

### 2. **Project Management**
- Edit project notes with multi-cursor
- Bulk update project statuses
- Search across all projects

### 3. **Learning Resources**
- Organize study notes in Obsidian
- Edit in IDE with better markdown tools
- Link between code examples and notes

### 4. **Code Documentation**
- Keep code docs in Obsidian (graph view!)
- Edit in IDE (syntax highlighting)
- Link docs to actual code files

### 5. **Team Collaboration**
- Share vault via git/sync
- Team edits in IDE or Obsidian
- All changes sync automatically

---

## 📊 Summary

| Feature | IDE | Obsidian | Both |
|---------|-----|----------|------|
| **Editing** | ✓ | ✓ | ✓ |
| **Syntax highlighting** | ✓✓ | ✓ | - |
| **Graph view** | - | ✓✓ | - |
| **Git integration** | ✓✓ | - | - |
| **Backlinks** | - | ✓✓ | - |
| **Find/Replace** | ✓✓ | ✓ | - |
| **Live preview** | ✓ | ✓✓ | - |
| **Extensions** | ✓✓ | ✓✓ | - |

**Best of both worlds!** 🎉

---

## 🚀 Quick Reference

```bash
# SETUP
just link-vault                 # Link vault to IDE

# EDIT
code vault/projects/note.md     # Edit in IDE
open -a Obsidian                # View in Obsidian

# STATUS
just link-vault-status          # Check links
ls -la vault/                   # List links

# SEARCH
grep -r "term" vault/           # Search vault
find vault/ -name "*.md"        # Find all notes

# CLEANUP
just unlink-vault               # Remove links
```

---

## 📚 Related Guides

- [`DOCS_SYNC_GUIDE.md`](DOCS_SYNC_GUIDE.md) - Sync docs to vault
- [`OBSIDIAN_CLI_GUIDE.md`](OBSIDIAN_CLI_GUIDE.md) - Obsidian CLI commands
- [`BRIDGE.md`](BRIDGE.md) - Bridge overview

---

**Your Obsidian vault is now live in your IDE!** 🔗✨

**Access:** `vault/` folder in workspace
**Changes:** Sync instantly between IDE and Obsidian
**Safety:** Symlinks only, vault always safe

**Last updated:** 2026-07-15
