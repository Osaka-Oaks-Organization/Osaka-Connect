# Obsidian CLI Integration Guide

Complete integration between environment management tools and Obsidian CLI for automated vault operations.

## ✅ Verification Status

Obsidian CLI is **fully operational** and integrated with your environment management system.

```bash
# Quick verification
bash scripts/obsidian_verify.sh
```

**Current Status:**
- ✓ Obsidian CLI installed (v1.12.7)
- ✓ Symlink at `/usr/local/bin/obsidian`
- ✓ App running and accessible
- ✓ Vault "Jarrel Knowledge Hub" connected
- ✓ 10 files, 24 folders, 2 tags, 18 tasks

## 🚀 Quick Start

### Direct Obsidian CLI Commands

```bash
# Show version
obsidian version

# Get vault info
obsidian vault="Jarrel Knowledge Hub" vault

# List files
obsidian vault="Jarrel Knowledge Hub" files

# Search vault
obsidian vault="Jarrel Knowledge Hub" search query="API key"

# Open daily note
obsidian vault="Jarrel Knowledge Hub" daily

# List tasks
obsidian vault="Jarrel Knowledge Hub" tasks
```

### Using Integration Scripts

```bash
# Vault statistics via wrapper
python3 scripts/obsidian_cli.py vault-stats

# Via vault bridge
python3 scripts/vault_bridge.py obs-stats

# Search vault
python3 scripts/obsidian_cli.py search "environment"
python3 scripts/vault_bridge.py obs-search "deployment"

# List files
python3 scripts/obsidian_cli.py list-files

# List tags with counts
python3 scripts/obsidian_cli.py list-tags --counts

# Show tasks
python3 scripts/obsidian_cli.py tasks
python3 scripts/obsidian_cli.py tasks --daily --status todo
```

## 📚 Available Scripts

### 1. obsidian_verify.sh - Verification Tool

**Purpose:** Check Obsidian CLI installation and connectivity

```bash
bash scripts/obsidian_verify.sh
```

**What it checks:**
- ✓ CLI installation and PATH
- ✓ Symlink location (macOS)
- ✓ Obsidian version
- ✓ App running status
- ✓ Vault accessibility
- ✓ Basic command tests

### 2. obsidian_cli.py - Python Wrapper

**Purpose:** High-level Python interface to Obsidian CLI

```bash
# Vault operations
python3 scripts/obsidian_cli.py vault-stats
python3 scripts/obsidian_cli.py list-files --folder Templates
python3 scripts/obsidian_cli.py list-tags --counts

# Search operations
python3 scripts/obsidian_cli.py search "keyword"
python3 scripts/obsidian_cli.py search "API" --context

# Daily note operations
python3 scripts/obsidian_cli.py daily
python3 scripts/obsidian_cli.py daily --read
python3 scripts/obsidian_cli.py daily --path

# Task management
python3 scripts/obsidian_cli.py tasks
python3 scripts/obsidian_cli.py tasks --daily
python3 scripts/obsidian_cli.py tasks --status todo

# Templates
python3 scripts/obsidian_cli.py templates

# File operations
python3 scripts/obsidian_cli.py read "Note Name"
python3 scripts/obsidian_cli.py create "New Note" "Content here"

# Integration with env management
python3 scripts/obsidian_cli.py doc-env .env.local
python3 scripts/obsidian_cli.py log "Updated production API keys"
```

### 3. vault_bridge.py - Unified Bridge

**Purpose:** Access both file system and Obsidian CLI from one tool

```bash
# File system operations (existing)
python3 scripts/vault_bridge.py info
python3 scripts/vault_bridge.py list templates
python3 scripts/vault_bridge.py template Daily.md
python3 scripts/vault_bridge.py search "keyword"

# Obsidian CLI operations (new)
python3 scripts/vault_bridge.py obs-stats
python3 scripts/vault_bridge.py obs-search "deployment"
```

## 🔗 Integration Workflows

### Workflow 1: Document Environment Changes

**Scenario:** You updated environment variables and want to log it in Obsidian

```bash
# 1. Update environment
envman --env prod add NEW_API_KEY "secret-key-123"

# 2. Log to daily note via Obsidian CLI
python3 scripts/obsidian_cli.py log "Updated prod API key"

# 3. Or create detailed documentation note
python3 scripts/obsidian_cli.py doc-env .env.prod

# Result: Creates note "ENV-prod-20260714" with variable list
```

### Workflow 2: Search Vault During Development

**Scenario:** Looking for deployment procedures while managing environments

```bash
# 1. Search for deployment docs
python3 scripts/obsidian_cli.py search "deployment" --context

# 2. Or use vault bridge
python3 scripts/vault_bridge.py obs-search "deployment"

# 3. Read a specific runbook
python3 scripts/obsidian_cli.py read "Deployment Checklist"

# 4. Meanwhile, check environment
envman --env prod list
```

### Workflow 3: Daily Development Routine

**Morning routine combining tools:**

```bash
# 1. Check vault stats
python3 scripts/vault_bridge.py obs-stats

# 2. Check environment safety
python3 scripts/env_describe.py check

# 3. Review today's tasks from Obsidian
python3 scripts/obsidian_cli.py tasks --daily --status todo

# 4. Open daily note
python3 scripts/obsidian_cli.py daily

# 5. List current environments
python3 scripts/env_setup.py list
```

### Workflow 4: Environment Audit & Documentation

**Comprehensive audit with Obsidian logging:**

```bash
# 1. Validate all environments
for env in local dev prod; do
  echo "Checking .env.$env..."
  python3 scripts/env_describe.py validate .env.$env
done

# 2. Create audit note in Obsidian
python3 scripts/obsidian_cli.py create "ENV-Audit-$(date +%Y%m%d)" \
  "# Environment Audit\\n\\n$(date)\\n\\nAll environments validated."

# 3. Log completion
python3 scripts/obsidian_cli.py log "Completed environment audit"

# 4. Search for previous audits
python3 scripts/obsidian_cli.py search "ENV-Audit"
```

## 🎯 Common Use Cases

### Use Case 1: Track API Key Rotations

```bash
# 1. Rotate the key
envman --env prod edit STRIPE_API_KEY "sk_live_new_key"

# 2. Document in Obsidian
python3 scripts/obsidian_cli.py log "Rotated Stripe API key in production"

# 3. Create detailed note
python3 scripts/obsidian_cli.py create "API-Key-Rotation-$(date +%Y%m%d)" \
  "# API Key Rotation\\n\\n- Service: Stripe\\n- Environment: Production\\n- Date: $(date)"

# 4. Later, search for rotation history
python3 scripts/obsidian_cli.py search "API-Key-Rotation"
```

### Use Case 2: Pre-Deployment Checklist

```bash
# 1. Search for deployment checklist in vault
python3 scripts/obsidian_cli.py search "deployment checklist"

# 2. Validate production environment
python3 scripts/env_describe.py validate .env.prod

# 3. Check for missing required fields
python3 scripts/env_describe.py describe .env.prod

# 4. Log deployment in daily note
python3 scripts/obsidian_cli.py log "Starting production deployment"

# 5. After deployment, document
python3 scripts/obsidian_cli.py log "✓ Deployment completed successfully"
```

### Use Case 3: Onboarding New Developer

```bash
# 1. Show them vault structure
python3 scripts/vault_bridge.py info
python3 scripts/vault_bridge.py obs-stats

# 2. Show available templates
python3 scripts/obsidian_cli.py templates

# 3. Help them set up environment
python3 scripts/env_describe.py fill .env.example --output .env.local

# 4. Document their setup in Obsidian
python3 scripts/obsidian_cli.py create "Onboarding-NewDev" \
  "# Developer Onboarding\\n\\n- Setup date: $(date)\\n- Environment: local\\n- Status: ✓ Complete"
```

### Use Case 4: Security Audit Trail

```bash
# 1. Check gitignore safety
python3 scripts/env_describe.py check > audit_gitignore.txt

# 2. Validate all environments
python3 scripts/env_describe.py validate .env.local > audit_local.txt
python3 scripts/env_describe.py validate .env.dev > audit_dev.txt
python3 scripts/env_describe.py validate .env.prod > audit_prod.txt

# 3. Create audit note in Obsidian
python3 scripts/obsidian_cli.py create "Security-Audit-$(date +%Y%m%d)" \
  "# Security Audit\\n\\n$(cat audit_*.txt)"

# 4. Log completion
python3 scripts/obsidian_cli.py log "✓ Security audit completed"

# 5. Clean up temporary files
rm audit_*.txt
```

## 🎨 Advanced Features

### Feature 1: Automated Task Tracking

```bash
# Add task to daily note from command line
obsidian vault="Jarrel Knowledge Hub" daily:append \
  content="- [ ] Review production environment variables"

# Check tasks via CLI
python3 scripts/obsidian_cli.py tasks --daily --status todo

# Mark task complete (requires line number)
obsidian vault="Jarrel Knowledge Hub" task daily line=5 done
```

### Feature 2: Template-Based Documentation

```bash
# 1. List available templates
python3 scripts/obsidian_cli.py templates

# 2. Create note from template
python3 scripts/obsidian_cli.py create "Weekly-Report" --template Weekly

# 3. Or via native CLI with template
obsidian vault="Jarrel Knowledge Hub" create \
  name="Project-Update" template=ProjectUpdate open
```

### Feature 3: Bulk Operations

```bash
# Document all environment files
for env in .env.local .env.dev .env.prod; do
  python3 scripts/obsidian_cli.py doc-env $env
done

# List all environment-related notes
python3 scripts/obsidian_cli.py search "ENV-"

# Count environment documentation notes
obsidian vault="Jarrel Knowledge Hub" search query="ENV-" total
```

### Feature 4: Integration with Git Workflows

```bash
# Pre-commit hook integration
# In .git/hooks/pre-commit:

#!/bin/bash
# Check environment safety before commit
python3 scripts/env_describe.py check || exit 1

# Log commit to Obsidian
python3 scripts/obsidian_cli.py log "Commit: $(git log -1 --oneline)"
```

## 📊 Available Obsidian CLI Commands

### Vault Operations
```bash
obsidian vault="Jarrel Knowledge Hub" vault          # Info
obsidian vault="Jarrel Knowledge Hub" vaults         # List all
obsidian vault="Jarrel Knowledge Hub" files          # List files
obsidian vault="Jarrel Knowledge Hub" folders        # List folders
obsidian vault="Jarrel Knowledge Hub" wordcount      # Count words
```

### Search & Discovery
```bash
obsidian vault="Jarrel Knowledge Hub" search query="text"         # Search
obsidian vault="Jarrel Knowledge Hub" search:context query="text" # With context
obsidian vault="Jarrel Knowledge Hub" tags                        # List tags
obsidian vault="Jarrel Knowledge Hub" tags counts                 # With counts
obsidian vault="Jarrel Knowledge Hub" backlinks file=Note         # Show backlinks
obsidian vault="Jarrel Knowledge Hub" links                       # Outgoing links
```

### Daily Notes
```bash
obsidian vault="Jarrel Knowledge Hub" daily                       # Open
obsidian vault="Jarrel Knowledge Hub" daily:path                  # Show path
obsidian vault="Jarrel Knowledge Hub" daily:read                  # Read content
obsidian vault="Jarrel Knowledge Hub" daily:append content="..."  # Append
obsidian vault="Jarrel Knowledge Hub" daily:prepend content="..." # Prepend
```

### Tasks
```bash
obsidian vault="Jarrel Knowledge Hub" tasks              # All tasks
obsidian vault="Jarrel Knowledge Hub" tasks todo         # Incomplete
obsidian vault="Jarrel Knowledge Hub" tasks done         # Complete
obsidian vault="Jarrel Knowledge Hub" tasks daily        # From daily note
obsidian vault="Jarrel Knowledge Hub" tasks verbose      # With file/line
obsidian vault="Jarrel Knowledge Hub" task daily line=3 toggle  # Toggle task
```

### File Operations
```bash
obsidian vault="Jarrel Knowledge Hub" create name=Note content="..."  # Create
obsidian vault="Jarrel Knowledge Hub" read file=Note                   # Read
obsidian vault="Jarrel Knowledge Hub" append file=Note content="..."   # Append
obsidian vault="Jarrel Knowledge Hub" move file=Note to=NewFolder      # Move
obsidian vault="Jarrel Knowledge Hub" delete file=Note                 # Delete
```

### Templates
```bash
obsidian vault="Jarrel Knowledge Hub" templates                        # List
obsidian vault="Jarrel Knowledge Hub" template:read name=Daily        # Read
obsidian vault="Jarrel Knowledge Hub" template:insert name=Daily      # Insert
```

## 🔧 Configuration

### Environment Variables for Scripts

```bash
# Optional: Set default vault
export OBSIDIAN_VAULT="Jarrel Knowledge Hub"

# Then you can omit vault parameter
python3 scripts/obsidian_cli.py vault-stats
```

### Alias Setup

Add to `~/.zshrc` or `~/.bashrc`:

```bash
# Obsidian CLI shortcuts
alias obs='obsidian vault="Jarrel Knowledge Hub"'
alias obs-stats='python3 ~/Documents/MYHOME/CODE/scripts/obsidian_cli.py vault-stats'
alias obs-daily='obs daily'
alias obs-tasks='python3 ~/Documents/MYHOME/CODE/scripts/obsidian_cli.py tasks --daily'
alias obs-log='python3 ~/Documents/MYHOME/CODE/scripts/obsidian_cli.py log'

# Combined workflows
alias morning='obs-stats && python3 scripts/env_setup.py list && obs-tasks'
```

Then use:
```bash
obs files              # List files
obs-daily              # Open daily note
obs-log "message"      # Log to daily
morning                # Morning routine
```

## 🆘 Troubleshooting

### Issue: "obsidian: command not found"

**Solution:**
```bash
# Verify installation
which obsidian

# If not found, check registration
ls -l /usr/local/bin/obsidian

# Re-register if needed
# Settings → General → Toggle CLI off/on
```

### Issue: "Connection failed" or "App not running"

**Solution:**
```bash
# Make sure Obsidian is running
pgrep -x "Obsidian"

# If not running, start Obsidian app
open -a Obsidian

# Wait a few seconds, then retry command
```

### Issue: "Vault not found"

**Solution:**
```bash
# List available vaults
obsidian vaults

# Use exact vault name
obsidian vault="Exact Vault Name" vault

# Or check path
ls -d /Users/*/Documents/*/VAULTS/*
```

### Issue: Integration scripts error

**Solution:**
```bash
# Run verification
bash scripts/obsidian_verify.sh

# Check Python path
which python3

# Make scripts executable
chmod +x scripts/*.py scripts/*.sh

# Test basic command first
obsidian version
```

## 📈 Statistics & Monitoring

### Daily Stats Check

```bash
#!/bin/bash
# daily_stats.sh

echo "📊 Daily Statistics - $(date)"
echo ""

echo "Vault:"
python3 scripts/vault_bridge.py obs-stats

echo ""
echo "Environments:"
python3 scripts/env_setup.py list

echo ""
echo "Safety:"
python3 scripts/env_describe.py check

echo ""
echo "Tasks:"
python3 scripts/obsidian_cli.py tasks --daily --status todo
```

### Health Check Script

```bash
#!/bin/bash
# health_check.sh

echo "🏥 System Health Check"
echo ""

# Obsidian CLI
echo -n "Obsidian CLI: "
obsidian version > /dev/null 2>&1 && echo "✓" || echo "✗"

# Obsidian App
echo -n "Obsidian App: "
pgrep -x "Obsidian" > /dev/null && echo "✓" || echo "✗"

# Vault Access
echo -n "Vault Access: "
obsidian vault="Jarrel Knowledge Hub" vault > /dev/null 2>&1 && echo "✓" || echo "✗"

# Gitignore Safety
echo -n "Gitignore Safety: "
python3 scripts/env_describe.py check 2>&1 | grep -q "9/9" && echo "✓" || echo "✗"

echo ""
```

## 🎓 Best Practices

1. **Always verify before bulk operations**
   ```bash
   bash scripts/obsidian_verify.sh
   ```

2. **Use integration scripts for logging**
   ```bash
   python3 scripts/obsidian_cli.py log "Action taken"
   ```

3. **Document environment changes**
   ```bash
   python3 scripts/obsidian_cli.py doc-env .env.prod
   ```

4. **Search before creating**
   ```bash
   python3 scripts/obsidian_cli.py search "keyword"
   ```

5. **Regular health checks**
   ```bash
   bash health_check.sh
   ```

## 📝 Summary

Obsidian CLI is **fully integrated** and operational. You can now:

✅ Use native Obsidian CLI commands directly
✅ Use Python wrapper (`obsidian_cli.py`) for high-level operations  
✅ Use vault bridge (`vault_bridge.py`) for unified access
✅ Document environment changes in Obsidian
✅ Search vault during development
✅ Track tasks and daily notes
✅ Create automated workflows combining env management + Obsidian

**Next Steps:**
1. Try the example workflows above
2. Set up aliases for frequent commands
3. Integrate with your daily development routine
4. Create custom scripts combining tools
