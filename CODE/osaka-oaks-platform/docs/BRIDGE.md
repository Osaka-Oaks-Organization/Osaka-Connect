# Vault Bridge Integration Guide

Complete integration between CODE environment management and VAULTS knowledge hub.

## 🌉 Bridge Overview

The vault bridge connects your CODE scripts with your Obsidian vault, allowing seamless access to templates, scripts, and knowledge resources directly from your coding environment.

```
CODE/ (Environment Management)
  ↕️
VAULT/ (Knowledge Hub & Templates)
```

## 🚀 Quick Setup

### 1. Create Symbolic Links

```bash
python3 scripts/vault_bridge.py link
```

This creates:
- `vault-templates/` → VAULTS/_Templates
- `vault-scripts/` → VAULTS/scripts  
- `vault-runbooks/` → VAULTS/04_Runbooks

### 2. Verify Access

```bash
python3 scripts/vault_bridge.py info
```

Shows vault structure and verifies all paths are accessible.

## 📋 Available Commands

### View Vault Resources

```bash
# Show vault structure
python3 scripts/vault_bridge.py info

# List templates
python3 scripts/vault_bridge.py list templates

# List vault scripts
python3 scripts/vault_bridge.py list scripts
```

### Use Templates

```bash
# Copy a template to current directory
python3 scripts/vault_bridge.py template Daily.md

# Copy with custom name
python3 scripts/vault_bridge.py template Daily.md --output MyDaily.md
```

### Run Vault Scripts

```bash
# Run the onboard wizard
python3 scripts/vault_bridge.py run onboard.sh

# View Install documentation
python3 scripts/vault_bridge.py run Install.md
```

### Open in Cursor

```bash
# Open templates folder
python3 scripts/vault_bridge.py open templates

# Open scripts folder
python3 scripts/vault_bridge.py open scripts

# Open entire vault
python3 scripts/vault_bridge.py open vault

# Open projects/runbooks/resources
python3 scripts/vault_bridge.py open projects
python3 scripts/vault_bridge.py open runbooks
python3 scripts/vault_bridge.py open resources
```

### Search Vault

```bash
# Search for content across vault markdown files
python3 scripts/vault_bridge.py search "API key"
python3 scripts/vault_bridge.py search "environment"
python3 scripts/vault_bridge.py search "security"
```

### Quick Notes

```bash
# Create a quick note in vault inbox
python3 scripts/vault_bridge.py note "Meeting with team"
python3 scripts/vault_bridge.py note "Bug fix notes" "Fixed authentication issue"
```

### Sync Check

```bash
# Compare CODE and VAULT .env files
python3 scripts/vault_bridge.py sync
```

## 🔗 Integration Workflows

### Workflow 1: Start New Project from Template

```bash
# 1. See available templates
python3 scripts/vault_bridge.py list templates

# 2. Copy template
python3 scripts/vault_bridge.py template Daily.md

# 3. Create environment
python3 scripts/env_setup.py create --env local

# 4. Document in vault
python3 scripts/vault_bridge.py note "New project setup" "Created CODE env"
```

### Workflow 2: Use Vault Onboarding for New Repo

```bash
# 1. Create a new project directory
mkdir -p ~/Projects/myapp
cd ~/Projects/myapp

# 2. Run vault's onboard script
python3 /Users/m1876041/Documents/MYHOME/CODE/scripts/vault_bridge.py run onboard.sh

# 3. Or use CODE's env setup
python3 /Users/m1876041/Documents/MYHOME/CODE/scripts/env_setup.py create --env local
```

### Workflow 3: Search Vault for Procedures

```bash
# 1. Search for relevant runbooks
python3 scripts/vault_bridge.py search "deployment"
python3 scripts/vault_bridge.py search "secret rotation"

# 2. Open runbooks in Cursor
python3 scripts/vault_bridge.py open runbooks

# 3. Follow procedures while managing envs
envman --env prod list
```

### Workflow 4: Daily Development

```bash
# Morning: Check vault and environments
python3 scripts/vault_bridge.py info
python3 scripts/env_setup.py list

# During work: Quick notes to vault
python3 scripts/vault_bridge.py note "Found API rate limit issue" "Need to add retry logic"

# Evening: Document work
python3 scripts/vault_bridge.py open vault
# Update daily note in Obsidian
```

## 📁 Directory Structure After Linking

```
CODE/
├── scripts/
│   ├── env_manager.py
│   ├── env_setup.py
│   └── vault_bridge.py
├── vault-templates/     → symlink to VAULTS/_Templates
├── vault-scripts/       → symlink to VAULTS/scripts
├── vault-runbooks/      → symlink to VAULTS/04_Runbooks
├── .cursorrules         # Cursor AI configuration
└── cursor-config.json   # Quick commands config
```

## 🎯 Use Cases

### For Development

**Access templates directly:**
```bash
ls vault-templates/
cat vault-templates/Daily.md
```

**Reference vault scripts:**
```bash
ls vault-scripts/
bash vault-scripts/onboard.sh
```

### For Documentation

**Document environment setup:**
```bash
python3 scripts/vault_bridge.py note "Production Deploy" "Updated .env.prod with new API keys"
```

**Search for past procedures:**
```bash
python3 scripts/vault_bridge.py search "database migration"
```

### For Security

**Compare configurations:**
```bash
# Check what's in both locations
python3 scripts/vault_bridge.py sync

# Validate CODE security
python3 scripts/env_setup.py validate

# Check vault security patterns
python3 scripts/vault_bridge.py search "security checklist"
```

## 🔧 Cursor IDE Integration

### .cursorrules

The `.cursorrules` file tells Cursor AI about:
- Vault location and structure
- Security requirements
- Integration points
- Common workflows

### Quick Commands (cursor-config.json)

Access via Cursor's command palette:
- `listEnvs` - List all environments
- `checkSafety` - Git safety check
- `vaultInfo` - Show vault structure
- `listTemplates` - List available templates

### AI Context

When you ask Cursor AI questions, it knows about:
- Your vault structure
- Available templates
- Security patterns
- Integration workflows

## 🔐 Security Considerations

### What Gets Synced

✅ **Safe to sync:**
- `.env.example` (template only)
- Scripts and tools
- Documentation
- Templates

❌ **Never sync:**
- `.env.local` (actual secrets)
- `.env.dev` (actual secrets)
- `.env.prod` (actual secrets)
- `.env.metadata` (tracking data)

### Best Practices

1. **Keep secrets in CODE only** - Never in vault markdown files
2. **Document structure in vault** - What keys are needed, not their values
3. **Use vault for procedures** - How to rotate keys, not the keys themselves
4. **Reference, don't duplicate** - Link between systems, don't copy secrets

## 📊 Comparison: CODE vs VAULTS Scripts

| Feature | CODE Scripts | VAULTS Scripts |
|---------|-------------|----------------|
| **Purpose** | Environment management | Git security & onboarding |
| **Environment files** | Multi-env support (.local/.dev/.prod) | Single .env with layers |
| **Interactive setup** | Python prompts with hidden input | Bash wizard with questions |
| **Git protection** | .gitignore validation | Pre-commit hooks + gitleaks |
| **Tracking** | JSON metadata with timestamps | N/A |
| **Search/query** | Built-in search & view | Manual |
| **Use for** | Daily env variable CRUD | Initial project setup |

### When to Use Which

**Use CODE scripts for:**
- Managing environment variables day-to-day
- Switching between local/dev/prod
- Searching for specific variables
- Tracking who changed what and when
- Quick variable updates

**Use VAULTS scripts for:**
- Setting up a new repository from scratch
- Installing git hooks and scanners
- Initial project onboarding
- Setting up CI/CD secret scanning
- Following security runbooks

**Use Both:**
```bash
# Initial setup: Use vault onboard
cd ~/Projects/newapp
python3 /path/to/CODE/scripts/vault_bridge.py run onboard.sh

# Daily work: Use CODE scripts
envman --env local add NEW_API_KEY "dev-key-123"
envman --env prod add NEW_API_KEY "prod-key-456"

# Document in vault
python3 scripts/vault_bridge.py note "Added new API integration" "Keys configured in all environments"
```

## 🎓 Example Session

```bash
# Morning routine
cd ~/Documents/MYHOME/CODE

# Check vault connection
python3 scripts/vault_bridge.py info
# ✓ Vault accessible
# ✓ Templates (2 items)
# ✓ Scripts (4 items)

# See what templates are available
python3 scripts/vault_bridge.py list templates
# Daily.md
# Note_Composer.md

# Check current environments
python3 scripts/env_setup.py list
# .env.local
# .env.dev

# Need to update dev API key
envman --env dev edit API_KEY "new-dev-key-2024"

# Document the change
python3 scripts/vault_bridge.py note "Updated dev API key" "Rotated for Q3 2026"

# Search vault for related procedures
python3 scripts/vault_bridge.py search "API key rotation"

# Open runbooks for reference
python3 scripts/vault_bridge.py open runbooks
```

## 🚀 Advanced: Automation

Create aliases in your `~/.zshrc` or `~/.bashrc`:

```bash
# Quick vault access
alias vbridge='python3 ~/Documents/MYHOME/CODE/scripts/vault_bridge.py'
alias vinfo='vbridge info'
alias vsearch='vbridge search'
alias vnote='vbridge note'
alias vtemplates='vbridge list templates'

# Combined workflows
alias morning='vinfo && python3 scripts/env_setup.py list'
alias vnew='vbridge template Daily.md && echo "Template ready!"'
```

Then use:
```bash
vinfo
vsearch "deployment"
vnote "Quick thought" "Need to refactor auth module"
morning
```

## 📞 Troubleshooting

### Vault not found
```bash
python3 scripts/vault_bridge.py info
# ❌ Vault not found at: /path/to/vault
```

**Solution:** Edit `scripts/vault_bridge.py` line 11 to correct path:
```python
VAULT_PATH = Path("/your/actual/vault/path")
```

### Symlinks not working
```bash
ls -la vault-templates
# No such file or directory
```

**Solution:** Recreate symlinks:
```bash
python3 scripts/vault_bridge.py link
```

### Can't open in Cursor
```bash
python3 scripts/vault_bridge.py open vault
# cursor: command not found
```

**Solution:** Ensure Cursor is in PATH or use full path:
```bash
/Applications/Cursor.app/Contents/Resources/app/bin/cursor /path/to/vault
```

## 🎉 Summary

The vault bridge creates a seamless workflow between:
- **CODE scripts** - Technical environment management
- **VAULTS** - Knowledge, templates, and procedures
- **Cursor IDE** - Integrated development experience

All connected through simple commands, symlinks, and AI-aware configuration.
