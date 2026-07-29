# Obsidian File Creation Guide

Complete guide for creating files in Obsidian with templates in specific folders, with verification.

## 🎯 Quick Reference

```bash
# 1. List available templates
just obs-templates

# 2. List folders in vault
just obs-folders

# 3. Create file with template
just obs-create "My Note" "Deployments" "Deployment-Log"

# 4. Create quick note (auto-dated for certain folders)
just obs-quick "Bug Fix" "Logs"

# 5. Verify file was created
just obs-verify "Deployments/2026-07-14-My-Note.md"

# 6. Check vault status
just obs-check
```

## 📋 Available Templates

Check current templates:
```bash
just obs-templates
# or
python3 scripts/obsidian_create.py list-templates
```

**Templates you have:**
- ✅ `Daily` - Daily note template
- ✅ `Deployment-Log` - Deployment tracking
- ✅ `Note_Composer` - General note template
- ✅ `Repo-Tracker` - Repository documentation

**Template location:** `/Users/m1876041/Documents/MYHOME/VAULTS/Jarrel Knowledge Hub/_Templates/`

## 📂 Available Folders

Check vault structure:
```bash
just obs-folders
# or
python3 scripts/obsidian_create.py list-folders
```

**Key folders:**
- `00_Inbox` - Quick capture
- `01_Daily` - Daily notes (auto-dated)
- `02_Projects` - Project documentation
- `04_Runbooks` - Procedures and guides
- `Deployments` - Deployment logs (auto-dated)
- `Repos` - Repository tracking
- `scripts` - Script documentation

## 🚀 Creating Files

### Method 1: With Template (Recommended)

**Syntax:**
```bash
just obs-create "FILENAME" "FOLDER" "TEMPLATE"
```

**Examples:**

**Deployment log:**
```bash
just obs-create "Deploy-v2.0.1" "Deployments" "Deployment-Log"
# Creates: Deployments/Deploy-v2.0.1.md
```

**Repository documentation:**
```bash
just obs-create "MyProject" "Repos" "Repo-Tracker"
# Creates: Repos/MyProject.md
```

**Daily note:**
```bash
just obs-create "2026-07-14" "01_Daily" "Daily"
# Creates: 01_Daily/2026-07-14.md
```

**Project note:**
```bash
just obs-create "New Feature" "02_Projects" "Note_Composer"
# Creates: 02_Projects/New-Feature.md
```

### Method 2: Quick Note (Auto-dated)

For folders like Deployments and Logs, notes are automatically prefixed with date:

```bash
just obs-quick "Bug Fix" "Deployments"
# Creates: Deployments/2026-07-14-Bug-Fix.md

just obs-quick "API Issue" "00_Inbox"
# Creates: 00_Inbox/API-Issue.md
```

**Auto-dated folders:**
- `Daily`
- `Logs`
- `Deployments`

### Method 3: Direct Python Command

Full control with Python script:

```bash
# Create with template
python3 scripts/obsidian_create.py create "My Note" \
  --folder "Deployments" \
  --template "Deployment-Log"

# Create with direct content
python3 scripts/obsidian_create.py create "Quick Note" \
  --folder "00_Inbox" \
  --content "# My Quick Note\n\nContent here"

# Quick note
python3 scripts/obsidian_create.py quick "Meeting Notes" \
  --folder "02_Projects"
```

### Method 4: Via Obsidian CLI (Opens in App)

Create and immediately open in Obsidian:

```bash
python3 scripts/obsidian_create.py cli-create "My Note" \
  --folder "02_Projects" \
  --template "Note_Composer"
```

Or directly:
```bash
obsidian vault="Jarrel Knowledge Hub" create \
  name="02_Projects/My Note" \
  template="Note_Composer" \
  open
```

## ✅ Verification

### Verify File Exists

```bash
# Via justfile
just obs-verify "Deployments/Deploy-v2.0.1.md"

# Via Python script
python3 scripts/obsidian_create.py verify "Deployments/Deploy-v2.0.1.md"
```

**Output shows:**
- ✓ File exists confirmation
- Path (relative to vault)
- File size
- Last modified date
- Preview of first 10 lines

### Check Vault Status

```bash
# Via justfile
just obs-check

# Via Python script
python3 scripts/obsidian_create.py check
```

**Checks:**
- ✓ Vault accessibility
- ✓ Templates directory (count)
- ✓ Total files and folders
- ✓ Obsidian CLI status

## 📝 Template Placeholders

Templates automatically replace these placeholders:

| Placeholder | Replaced With | Example |
|-------------|---------------|---------|
| `{{date}}` | Current date | `2026-07-14` |
| `{{time}}` | Current time | `14:30:45` |
| `{{datetime}}` | ISO datetime | `2026-07-14T14:30:45` |
| `{{title}}` | Filename (no extension) | `My-Note` |
| `{{year}}` | Current year | `2026` |
| `{{month}}` | Month (2-digit) | `07` |
| `{{day}}` | Day (2-digit) | `14` |

**Example template:**
```markdown
---
created: {{datetime}}
tags: []
---

# {{title}}

Date: {{date}}
Time: {{time}}
```

**Becomes:**
```markdown
---
created: 2026-07-14T14:30:45
tags: []
---

# My-Note

Date: 2026-07-14
Time: 14:30:45
```

## 🎯 Complete Workflows

### Workflow 1: Create Deployment Log

```bash
# 1. Check available templates
just obs-templates

# 2. Create deployment log with template
just obs-create "Deploy-v2.0.1-production" "Deployments" "Deployment-Log"

# 3. Verify it was created
just obs-verify "Deployments/Deploy-v2.0.1-production.md"

# 4. Log to daily note
just obs-log "Created deployment log for v2.0.1"
```

### Workflow 2: Document New Repository

```bash
# 1. Link repo to vault (creates docs with git info)
just link-repo /path/to/repo

# 2. Or manually create with template
just obs-create "MyProject" "Repos" "Repo-Tracker"

# 3. Verify
just obs-verify "Repos/MyProject.md"

# 4. Log activity
just log-repo-activity "MyProject" "Initial documentation"
```

### Workflow 3: Daily Note Creation

```bash
# 1. Create today's daily note
just obs-create "$(date +%Y-%m-%d)" "01_Daily" "Daily"

# 2. Or open in Obsidian directly
just obs-daily

# 3. Add tasks throughout the day
just obs-log "Completed feature X"
```

### Workflow 4: Project Documentation

```bash
# 1. Check folders
just obs-folders

# 2. Create project note
just obs-create "New API Integration" "02_Projects" "Note_Composer"

# 3. Link to repo if applicable
just link-repo .

# 4. Create related runbook
just obs-create "API Integration Runbook" "04_Runbooks" "Note_Composer"
```

### Workflow 5: Quick Capture

```bash
# 1. Quick idea or bug report
just obs-quick "API Rate Limiting Issue" "00_Inbox"

# 2. Review later with search
just obs-search "API"

# 3. Move to proper folder when ready
# (do in Obsidian UI or rename file)
```

## 🔧 Integration with Other Tools

### With Environment Management

```bash
# Document environment setup
just obs-create "Environment Setup" "04_Runbooks" "Note_Composer"

# Log environment changes
envman add API_KEY "new-key"
just obs-log "Updated API_KEY in production"
```

### With Deployment Tracking

```bash
# Create deployment log
just deploy-log v2.0.1 production
# This runs: python3 scripts/deployment_tracker.py create v2.0.1 production

# Verify it was created
just obs-verify "Deployments/Deploy-v2.0.1-production-$(date +%Y-%m-%d).md"

# Log to daily
just deploy-notify v2.0.1 production
```

### With Repository Tracking

```bash
# Link repo (auto-creates with git info)
python3 scripts/repo_bridge.py link-repo /path/to/repo

# Or create manually with template
just obs-create "MyRepo" "Repos" "Repo-Tracker"

# Log activity
python3 scripts/repo_bridge.py log-activity "MyRepo" "Deployed to staging"
```

## 📚 Advanced Usage

### Batch Create Multiple Files

```bash
# Create multiple deployment logs
for version in v2.0.1 v2.0.2 v2.0.3; do
    just obs-create "Deploy-$version" "Deployments" "Deployment-Log"
done
```

### Create with Custom Content

```bash
python3 scripts/obsidian_create.py create "Custom Note" \
  --folder "00_Inbox" \
  --content "$(cat << EOF
# Quick Note

- Item 1
- Item 2
- Item 3
EOF
)"
```

### Programmatic Creation

```python
# In Python script
from pathlib import Path
import subprocess

def create_note(title, folder, template):
    cmd = [
        'python3', 
        'scripts/obsidian_create.py',
        'create',
        title,
        '--folder', folder,
        '--template', template
    ]
    subprocess.run(cmd)

# Usage
create_note("My Note", "02_Projects", "Note_Composer")
```

### Using Shell Aliases

Add to `~/.zshrc`:
```bash
# Obsidian shortcuts
alias ocreate='just obs-create'
alias oquick='just obs-quick'
alias overtify='just obs-verify'

# Quick daily note
alias daily='just obs-daily'

# Quick inbox capture
oinbox() {
    just obs-quick "$1" "00_Inbox"
}
```

Usage:
```bash
ocreate "My Note" "02_Projects" "Note_Composer"
oquick "Bug Report" "00_Inbox"
oinbox "Quick idea"
```

## 🆘 Troubleshooting

### Template Not Found

```bash
# List available templates
just obs-templates

# Check template exists
ls -la "/Users/m1876041/Documents/MYHOME/VAULTS/Jarrel Knowledge Hub/_Templates/"

# Template must have .md extension
# Use: "Deployment-Log" not "Deployment-Log.md"
```

### Folder Not Found

```bash
# List folders
just obs-folders

# Folder will be created if it doesn't exist
# Use exact name as shown in list
```

### File Already Exists

Script will prompt:
```
⚠️  File already exists: My-Note.md
Overwrite? (y/n):
```

Type `y` to overwrite or `n` to cancel.

### Vault Not Accessible

```bash
# Check vault status
just obs-check

# Should show:
✓ Vault accessible: /Users/m1876041/Documents/MYHOME/VAULTS/Jarrel Knowledge Hub
✓ Templates directory: 4 templates
✓ Vault contents: 8 files, 18 folders
✓ Obsidian CLI: 1.12.7

# If not accessible, check path
ls -la "/Users/m1876041/Documents/MYHOME/VAULTS/Jarrel Knowledge Hub"
```

### Obsidian CLI Not Working

```bash
# Verify Obsidian CLI
just verify-obsidian

# or
bash scripts/obsidian_verify.sh

# Check if installed
which obsidian

# Check version
obsidian version
```

## 💡 Pro Tips

**1. Auto-date filenames:**
```bash
# For deployment logs (auto-dated)
just obs-quick "Hotfix" "Deployments"
# Creates: 2026-07-14-Hotfix.md
```

**2. Use templates consistently:**
```bash
# Always use templates for standard documents
just obs-create "Weekly Report" "02_Projects" "Note_Composer"
# Not: just obs-quick "Weekly Report" "02_Projects"
```

**3. Verify after creation:**
```bash
just obs-create "My Note" "02_Projects" "Note_Composer" && \
just obs-verify "02_Projects/My-Note.md"
```

**4. Log important file creations:**
```bash
just obs-create "Security Audit" "04_Runbooks" "Note_Composer"
just obs-log "Created security audit runbook"
```

**5. Search before creating:**
```bash
# Check if similar note exists
just obs-search "deployment"
# Then create if needed
just obs-create "New Deployment" "Deployments" "Deployment-Log"
```

## 📊 Command Summary

| Command | Purpose | Example |
|---------|---------|---------|
| `just obs-templates` | List templates | See all available templates |
| `just obs-folders` | List folders | See vault structure |
| `just obs-create FILE FOLDER TEMPLATE` | Create with template | Full control |
| `just obs-quick TITLE FOLDER` | Quick note | Auto-dated if applicable |
| `just obs-verify PATH` | Check file exists | Verify creation |
| `just obs-check` | Vault status | System check |

## 🔗 Related Commands

```bash
# Obsidian operations
just obs-stats          # Vault statistics
just obs-tasks          # Daily tasks
just obs-daily          # Open daily note
just obs-log "msg"      # Log to daily
just obs-search "query" # Search vault

# Deployment tracking
just deploy-log v2.0.1 production     # Auto-creates in Deployments/
just deploy-notify v2.0.1 production  # Log to daily

# Repository tracking
just link-repo /path/to/repo          # Auto-creates in Repos/
just log-repo-activity "repo" "msg"   # Log activity
```

## 📖 Full Documentation

- `OBSIDIAN_CLI_GUIDE.md` - Complete Obsidian CLI reference
- `PATH_TO_PROD_RUNBOOK.md` - Deployment workflows
- `BRIDGE.md` - Vault integration overview
- `README.md` - Main documentation

**Quick access:**
```bash
just docs-obsidian      # Open CLI guide
just docs-deploy        # Open deployment runbook
just docs               # Main README
```

---

## 🎯 Quick Start Checklist

1. **Check vault status:**
   ```bash
   just obs-check
   ```

2. **See what's available:**
   ```bash
   just obs-templates
   just obs-folders
   ```

3. **Create your first file:**
   ```bash
   just obs-create "Test Note" "00_Inbox" "Note_Composer"
   ```

4. **Verify it worked:**
   ```bash
   just obs-verify "00_Inbox/Test-Note.md"
   ```

5. **Start using in workflows:**
   ```bash
   just obs-quick "Daily Standup" "01_Daily"
   just obs-log "Created first vault file!"
   ```

You're ready to create files in Obsidian! 🎉
