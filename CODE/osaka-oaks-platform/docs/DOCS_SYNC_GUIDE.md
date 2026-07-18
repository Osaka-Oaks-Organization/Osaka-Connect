v# 📚 Documentation Sync Guide

Bridge your documentation between IDE and Obsidian vault.

---

## 🎯 Quick Start

**Sync docs to Obsidian:**
```bash
just sync-docs
# or from anywhere:
sync-docs
```

**That's it!** Your docs are now in Obsidian.

---

## 📍 Where Are Files Synced?

### IDE (Source)
```
~/Documents/MYHOME/CODE/docs/
├── README.md
├── QUICK_START.md
├── ADD_CREDENTIALS_GUIDE.md
├── OBSIDIAN_CLI_GUIDE.md
└── ... (21 markdown files)
```

### Obsidian Vault (Destination)
```
~/Documents/MYHOME/VAULTS/Jarrel Knowledge Hub/05_Documentation/CODE/
├── README.md
├── QUICK_START.md
├── ADD_CREDENTIALS_GUIDE.md
├── OBSIDIAN_CLI_GUIDE.md
└── ... (21 markdown files)
```

---

## 🚀 Commands

### Just Commands (from CODE directory)

| Command | Description |
|---------|-------------|
| `just sync-docs` | Sync docs from IDE → Obsidian |
| `just sync-docs-preview` | Preview what will be synced (dry run) |
| `just sync-docs-from-vault` | Sync docs from Obsidian → IDE |
| `just sync-docs-status` | Check sync status |

### Shell Aliases (from anywhere)

| Alias | Description |
|-------|-------------|
| `sync-docs` | Sync docs from IDE → Obsidian |
| `sync-docs-preview` | Preview sync |
| `sync-docs-status` | Check status |

---

## 📝 Common Workflows

### 1. Edit Docs in IDE, Sync to Obsidian

**Scenario:** You update a guide in your IDE and want it in Obsidian.

```bash
# 1. Edit file in IDE
code docs/QUICK_START.md

# 2. Preview what will sync
sync-docs-preview

# 3. Sync to Obsidian
sync-docs
```

**Result:**
- ✅ Updated file copied to Obsidian
- ✅ Only changed files are updated
- ✅ Logs to Obsidian daily note

---

### 2. Check What Needs Syncing

```bash
sync-docs-status
```

**Shows:**
- Files in IDE vs Vault
- Which files are only in IDE
- Which files are only in vault
- Which files are in both

---

### 3. Edit in Obsidian, Sync Back to IDE

**Scenario:** You edited a doc in Obsidian and want it back in your IDE.

```bash
# Sync from vault to IDE
just sync-docs-from-vault
```

**Result:**
- ✅ Updated files copied from Obsidian → IDE
- ✅ Only newer files are copied

---

### 4. Preview Before Syncing

```bash
# See what will happen without making changes
sync-docs-preview
```

**Output:**
```
+ ADD_CREDENTIALS_GUIDE.md [copy]    ← New file
↻ QUICK_START.md           [update]  ← Updated file
○ README.md                [skip]    ← No changes
```

---

## ⚙️ How It Works

### Smart Sync
- **Only copies changed files** (checks modification time)
- **Preserves file timestamps**
- **Creates vault folder automatically**
- **Bidirectional** (can sync both ways)

### File Comparison
```
IDE File Modified: 2026-07-15 10:00
Vault File Modified: 2026-07-15 09:00
→ IDE file is newer, will UPDATE vault file

IDE File Modified: 2026-07-15 08:00
Vault File Modified: 2026-07-15 09:00
→ Vault file is newer, will SKIP (or update if syncing from vault)
```

### Actions
- **`+ [copy]`** - New file, will be copied
- **`↻ [update]`** - File changed, will be updated
- **`○ [skip]`** - File unchanged, will be skipped

---

## 🔄 Typical Workflow

```bash
# Morning: Check status
sync-docs-status

# During day: Edit docs in IDE
code docs/OBSIDIAN_CLI_GUIDE.md

# Save changes and sync
sync-docs

# Later: View in Obsidian
obs files | grep "OBSIDIAN_CLI"
```

---

## 📊 Example Output

### Sync Command
```bash
$ just sync-docs

============================================================
📚 Syncing Documentation: IDE → Obsidian
============================================================

Source:      /Users/m1876041/Documents/MYHOME/CODE/docs
Destination: /Users/.../VAULTS/Jarrel Knowledge Hub/05_Documentation/CODE

✓ Vault docs folder ready
+ NEW_GUIDE.md                             [copy]
↻ QUICK_START.md                           [update]
○ README.md                                [skip]
... (18 more files)

────────────────────────────────────────────────────────────
Summary:
  ✓ Copied:  1
  ↻ Updated: 1
  ○ Skipped: 19
  Total:     21

✅ Documentation synced to Obsidian vault!
```

### Status Command
```bash
$ sync-docs-status

============================================================
📊 Documentation Sync Status
============================================================

Paths:
  IDE:    /Users/m1876041/Documents/MYHOME/CODE/docs
  Vault:  /Users/.../05_Documentation/CODE

IDE Documentation:
  Files: 21

Vault Documentation:
  Files: 21

Comparison:
  In both:        21
  Only in IDE:    0
  Only in vault:  0
```

---

## 🎨 Use Cases

### 1. Documentation Development
- Write docs in IDE (better editing tools)
- Sync to Obsidian (better reading/linking)
- Best of both worlds!

### 2. Knowledge Base
- Keep technical docs in IDE repo
- Mirror to Obsidian for knowledge management
- Link to other notes in vault

### 3. Team Collaboration
- IDE: Source of truth (version controlled)
- Obsidian: Personal knowledge hub
- Sync keeps both in sync

### 4. Quick Reference
- Edit guide in IDE
- Run `sync-docs`
- View in Obsidian immediately
- Create links to other vault notes

---

## 🔗 Integration with Obsidian

### After Syncing

**In Obsidian, you can:**
- Link docs to project notes: `[[QUICK_START]]`
- Tag docs: Add `#documentation #code` to files
- Create MOCs (Maps of Content) linking to docs
- Search across all docs
- Use graph view to see connections

**Example Obsidian note:**
```markdown
# My Project

## Documentation
- Setup: [[QUICK_START]]
- Credentials: [[ADD_CREDENTIALS_GUIDE]]
- Deployment: [[PATH_TO_PROD_RUNBOOK]]

## Status
Last synced: 2026-07-15

#project #documentation
```

---

## 💡 Pro Tips

### 1. Sync After Major Updates
```bash
# After editing multiple docs
sync-docs-preview    # Check what changed
sync-docs            # Apply changes
```

### 2. Keep Both Updated
```bash
# IDE → Vault (usually)
sync-docs

# Vault → IDE (if you edited in Obsidian)
just sync-docs-from-vault
```

### 3. Use in Git Hooks
```bash
# .git/hooks/post-commit
#!/bin/bash
if git diff-tree --no-commit-id --name-only -r HEAD | grep -q "^docs/"; then
    echo "📚 Docs changed, syncing to Obsidian..."
    just sync-docs
fi
```

### 4. Scheduled Sync
```bash
# Add to crontab for automatic sync
# crontab -e
0 */2 * * * cd ~/Documents/MYHOME/CODE && just sync-docs
```

---

## ⚠️ Important Notes

### What Gets Synced
- ✅ All `.md` files in `docs/` folder
- ✅ File modification times preserved
- ✅ Only changed files are copied
- ❌ Other file types are ignored

### Conflict Resolution
- **Newer file wins** (based on modification time)
- Preview with `--dry-run` to see what will happen
- Can sync both directions independently

### Safety
- Non-destructive (only copies, never deletes)
- Dry-run option available
- Creates backups via git (in IDE)
- Logs to Obsidian daily note

---

## 🛠️ Troubleshooting

### Vault Not Found
```bash
$ sync-docs
❌ Vault not found at: /Users/.../VAULTS/Jarrel Knowledge Hub
```

**Fix:** Check vault path in `scripts/sync-docs-to-vault.py`

### No Files Synced
```bash
○ All files skipped
```

**Reason:** Files in vault are already up-to-date
**Solution:** This is normal! Only changed files sync.

### Permission Denied
```bash
❌ Permission denied
```

**Fix:** Check folder permissions:
```bash
ls -ld ~/Documents/MYHOME/VAULTS/
chmod 755 ~/Documents/MYHOME/VAULTS/
```

---

## 📚 Related Commands

### Documentation
```bash
cat docs/README.md              # View doc index
ls docs/                        # List all docs
```

### Obsidian
```bash
obs files                       # List vault files
obs search "docs"               # Search in vault
obs-daily                       # Open daily note
```

### Git
```bash
git status docs/                # Check doc changes
git diff docs/QUICK_START.md   # See what changed
git commit -am "Update docs"    # Commit doc updates
```

---

## 📊 Summary

| Task | Command |
|------|---------|
| **Sync to Obsidian** | `sync-docs` |
| **Preview sync** | `sync-docs-preview` |
| **Check status** | `sync-docs-status` |
| **Sync from vault** | `just sync-docs-from-vault` |
| **View docs** | `ls docs/` |
| **Open in Obsidian** | `obs files` |

---

## 🎯 Quick Reference Card

```bash
# EDIT → SYNC → VIEW workflow

# 1. Edit in IDE
code docs/GUIDE.md

# 2. Sync to Obsidian
sync-docs

# 3. View in Obsidian
obs files | grep GUIDE
```

---

**Your documentation now bridges seamlessly between IDE and Obsidian!** 🎉

**Location in Obsidian:**
`05_Documentation/CODE/` folder

**Last updated:** 2026-07-15
