# Setup Guide - Complete Installation

Quick setup guide for the Environment Management System with all integrations.

## 📋 Prerequisites

- macOS (for Obsidian CLI)
- Python 3.7+
- Git
- Obsidian app with CLI enabled (v1.12.7+)

## 🚀 Quick Setup (5 minutes)

### Step 1: Install Just

```bash
# macOS
brew install just

# Verify installation
just --version
```

### Step 2: Install Shellcheck (Optional but Recommended)

```bash
# macOS
brew install shellcheck

# Verify
shellcheck --version
```

### Step 3: Run Setup

```bash
# Navigate to project
cd /Users/m1876041/Documents/MYHOME/CODE

# Run automated setup
just setup
```

This will:
- Make all scripts executable
- Create symlinks to vault
- Verify permissions

### Step 4: Verify Obsidian CLI (Optional)

```bash
just verify-obsidian
```

### Step 5: Create Your First Environment

```bash
just create-local
```

## ✅ Verification

Run the morning routine to check everything:

```bash
just morning
```

You should see:
- ✓ Vault statistics
- ✓ Environment list
- ✓ Daily tasks
- ✓ Git safety check

## 🎯 Optional Enhancements

### 1. Add Shell Aliases

Edit `~/.zshrc` or `~/.bashrc`:

```bash
# Just shortcuts
alias jc='just check'
alias jl='just list'
alias js='just status'
alias morning='just morning'
alias jv='just vault-stats'
alias jo='just obs-stats'
alias jt='just obs-tasks'
alias jlog='just obs-log'
```

Then reload:
```bash
source ~/.zshrc
```

### 2. Enable Tab Completion

Add to `~/.zshrc`:
```bash
eval "$(just --completions zsh)"
```

### 3. Register envman Command

```bash
bash scripts/register.sh
```

Now you can use `envman` globally:
```bash
envman list
envman add API_KEY "value"
```

## 📦 What Was Installed

### Core Scripts
- ✅ `env_setup.py` - Interactive environment creator
- ✅ `env_manager.py` - Variable management
- ✅ `env_describe.py` - Descriptions & validation

### Integration Scripts
- ✅ `vault_bridge.py` - Vault file system bridge
- ✅ `repo_bridge.py` - Repository tracking (with frontmatter, date math, git API)
- ✅ `obsidian_cli.py` - Obsidian CLI wrapper
- ✅ `obsidian_verify.sh` - Obsidian CLI verification

### Configuration Files
- ✅ `justfile` - Modern task runner
- ✅ `.shellcheckrc` - Bash linting config
- ✅ `.gitignore` - Protected sensitive files
- ✅ `.cursorrules` - Cursor AI config

### Documentation
- ✅ `README.md` - Main documentation
- ✅ `JUSTFILE_GUIDE.md` - Task runner guide
- ✅ `OBSIDIAN_CLI_GUIDE.md` - Obsidian integration
- ✅ `BRIDGE.md` - Vault integration
- ✅ `SECURITY.md` - Security practices
- ✅ `scripts/ENV_DESCRIBE_GUIDE.md` - Variable descriptions

### Vault Resources
- ✅ Repo tracking template created in vault
- ✅ `Repos/` directory in vault
- ✅ Symlinks to vault templates/scripts

## 🎓 Next Steps

### 1. Create Environments

```bash
just create-local   # Local development
just create-dev     # Dev server
just create-prod    # Production
```

### 2. Validate Everything

```bash
just audit          # Security audit
just shellcheck     # Lint bash scripts
```

### 3. Link a Repository

```bash
just link-repo .
# or
python3 scripts/repo_bridge.py link-repo /path/to/repo
```

### 4. Start Your Daily Routine

```bash
just morning        # Morning checks
just obs-log "Started work on feature X"
just vault-search "deployment"
```

## 🔧 Troubleshooting

### "just: command not found"

Install just:
```bash
brew install just
```

Add to PATH if needed:
```bash
export PATH="$PATH:/opt/homebrew/bin"
```

### "obsidian: command not found"

1. Open Obsidian
2. Settings → General
3. Enable "Command line interface"
4. Restart terminal

### "Permission denied"

Make scripts executable:
```bash
chmod +x scripts/*.py scripts/*.sh
```

### "Vault not accessible"

Check vault path in scripts:
```bash
ls -la /Users/m1876041/Documents/MYHOME/VAULTS/Jarrel\ Knowledge\ Hub
```

## 📊 System Status

Check current status anytime:
```bash
just status
```

Shows:
- Environment files
- Vault info
- Obsidian version

## 🎯 Common Workflows

### Morning Routine
```bash
just morning
```

### Create & Validate Environment
```bash
just create-local
just validate .env.local
just describe .env.local
```

### Log Activity
```bash
just obs-log "Updated production config"
just log-repo-activity "MyRepo" "Fixed bug"
```

### Search & Reference
```bash
just vault-search "deployment"
just obs-search "API"
```

### Security Audit
```bash
just audit
just shellcheck
```

## 📝 Summary

**You now have:**

✅ **Environment Management**
- Multi-environment support (local/dev/prod)
- Git-safe by default
- Interactive setup with hidden input
- Variable descriptions & validation

✅ **Vault Integration**
- File system bridge
- Obsidian CLI wrapper
- Repository tracking with templates
- Daily note logging

✅ **Modern Tooling**
- Just task runner (replaces bash scripts)
- Shellcheck for bash validation
- Python for complex tasks (frontmatter, date math, API calls)
- Bash for simple tasks

✅ **Documentation**
- Complete guides for all features
- Quick reference commands
- Security best practices

**Start using:**
```bash
just morning        # Check everything
just create-local   # Create environment
just obs-log "msg"  # Log to daily note
just vault-stats    # Check vault
```

Enjoy your new development workflow! 🚀
