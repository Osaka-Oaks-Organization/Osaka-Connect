# Environment Management System

A secure, multi-environment configuration management system with interactive setup, git protection, and comprehensive CLI tools.

## 🎯 Key Features

- ✅ **Multi-environment support**: Separate configs for local, dev, and prod
- 🔒 **Git-safe by default**: Automatic `.gitignore` protection for sensitive files
- 🔐 **Secure input**: Hidden password/token entry during setup
- 📝 **Interactive setup**: Guided prompts with smart defaults
- ⏰ **Change tracking**: Timestamps and user tracking for all edits
- 🔍 **Search & query**: Fast variable lookup across environments
- 📍 **Location tracking**: Always know which file you're editing
- 🌉 **Vault integration**: Bridge to VAULTS templates and knowledge hub
- ⚡ **Modern task runner**: Justfile for clean, maintainable command execution
- 🔗 **Repo tracking**: Link repositories to Obsidian vault with templates

## 📁 Project Structure

```
.
├── README.md                    # This file
├── BRIDGE.md                    # Vault integration guide
├── SECURITY.md                  # Security best practices
├── JUSTFILE_GUIDE.md            # Task runner guide
├── OBSIDIAN_CLI_GUIDE.md        # Obsidian CLI integration
├── ORCHESTRATION_GUIDE.md       # All command methods comparison
├── justfile                     # Modern task runner (recommended)
├── Makefile                     # Standard make targets
├── hub.sh                       # Bash orchestration script
├── hub_aliases.sh               # Shell functions & aliases
├── .env.example                 # Template (safe to commit)
├── .gitignore                   # Protects sensitive files
├── .shellcheckrc                # Bash script linting config
├── .cursorrules                 # Cursor IDE AI configuration
├── cursor-config.json           # Quick commands for Cursor
│
├── scripts/
│   ├── README.md               # Full script documentation
│   ├── QUICK_START.md          # Quick reference guide
│   ├── ENV_DESCRIBE_GUIDE.md   # Variable descriptions guide
│   ├── env_setup.py            # Interactive environment creator
│   ├── env_manager.py          # Variable management tool
│   ├── env_describe.py         # Variable descriptions & validation
│   ├── vault_bridge.py         # Bridge to VAULTS
│   ├── repo_bridge.py          # Repository tracking & templates
│   ├── obsidian_cli.py         # Obsidian CLI wrapper
│   ├── obsidian_verify.sh      # Verify Obsidian CLI
│   ├── register.sh             # Register 'envman' command
│   └── unregister.sh           # Unregister 'envman' command
│
├── vault-templates/             # Symlink to VAULTS/_Templates
├── vault-scripts/               # Symlink to VAULTS/scripts
├── vault-runbooks/              # Symlink to VAULTS/04_Runbooks
│
└── (Generated files - never commit these)
    ├── .env                    # Default environment
    ├── .env.local              # Local development
    ├── .env.dev                # Development server
    ├── .env.prod               # Production
    └── .env.metadata           # Tracking metadata
```

## 🚀 Quick Start

### 1. One-Time Setup

```bash
# Install just (modern task runner)
brew install just

# Make scripts executable and setup vault links
just setup

# Register 'envman' command globally (optional)
bash scripts/register.sh
```

### 2. Check Git Safety

```bash
# New way (recommended)
just check

# Or direct command
python3 scripts/env_setup.py check
```

### 3. Create Your First Environment

```bash
# New way (recommended)
just create-local

# Or direct command
python3 scripts/env_setup.py create --env local
```

Follow the prompts to configure:
- Application settings
- Database credentials (passwords hidden)
- API keys and tokens (hidden input)
- AWS credentials
- SSH key paths
- Custom variables

### 4. Choose Your Orchestration Method

**All methods available - pick your favorite:**

```bash
# Justfile (recommended) - clean, modern
just morning

# Shell aliases (fastest for daily use)
source hub_aliases.sh
morning                    # Alias for morning routine

# Makefile (standard on all machines)
make morning

# Bash script (no dependencies)
./hub.sh morning

# Direct (full control)
python3 scripts/env_setup.py list
```

**See `ORCHESTRATION_GUIDE.md` for complete comparison and setup.**

### 5. Manage Variables

```bash
# List all variables
envman list

# Add a variable
envman add API_KEY "your-key-here"

# View details
envman view API_KEY

# Search
envman search database

# Edit
envman edit API_KEY "new-key"

# Delete
envman delete OLD_VAR
```

### 6. Add Credentials (EnvMan-Inspired)

Interactive tool with validation, arrays, and secret tracking:

```bash
# Add credentials with validation
just add-credentials
```

**✨ EnvMan-Inspired Features:**
- ✅ **8 credential types** - API keys, SSH keys, tokens, URLs, emails, ports, arrays, secrets
- ✅ **Validation** - Port ranges, URL format, email format, API key length
- ✅ **Array support** - `ALLOWED_IPS=192.168.1.1,192.168.1.2,192.168.1.3`
- ✅ **Secret marking** - Tracks secrets in `.env.metadata`
- ✅ **Enhanced errors** - Detailed validation messages
- ✅ **Auto-suggestions** - Variable naming with auto-suffix

**Example validations:**
```bash
PORT=80         → ❌ Reserved (must be >= 1024)
URL=example.com → ❌ Must include scheme
EMAIL=admin@    → ❌ Invalid format
PORT=8080       → ✓ Validated
```

**Array support:**
```bash
# Comma-separated values
ALLOWED_IPS=192.168.1.1,192.168.1.2,192.168.1.3
TAGS=production,api,backend
```

**See `ENVMAN_FEATURES.md` for complete guide.**

## 🌍 Multi-Environment Usage

Work with different environments using the `--env` flag:

```bash
# Local development
envman --env local list
envman --env local add DATABASE_URL "postgresql://localhost/myapp"

# Development server
envman --env dev list
envman --env dev add API_KEY "dev-key-123"

# Production
envman --env prod list
envman --env prod add API_KEY "prod-key-456"
```

## 🌉 Vault Integration

Connect with your Obsidian VAULTS for templates, scripts, and knowledge management:

```bash
# Set up vault integration (create symlinks)
python3 scripts/vault_bridge.py link

# View vault structure
python3 scripts/vault_bridge.py info

# List available templates
python3 scripts/vault_bridge.py list templates

# Copy a template
python3 scripts/vault_bridge.py template Daily.md

# Search vault content
python3 scripts/vault_bridge.py search "deployment"

# Create quick note in vault inbox
python3 scripts/vault_bridge.py note "New feature" "Added OAuth support"

# Open vault in Cursor
python3 scripts/vault_bridge.py open vault
```

**See `BRIDGE.md` for complete integration guide and workflows.**

## � Obsidian CLI Integration

Fully integrated with Obsidian CLI for automated vault operations:

```bash
# Verify Obsidian CLI is working
bash scripts/obsidian_verify.sh

# Get vault statistics
python3 scripts/obsidian_cli.py vault-stats
python3 scripts/vault_bridge.py obs-stats

# Search vault via CLI
python3 scripts/obsidian_cli.py search "deployment"

# List tasks from daily note
python3 scripts/obsidian_cli.py tasks --daily --status todo

# Log environment changes to daily note
python3 scripts/obsidian_cli.py log "Updated production API keys"

# Document env file in vault
python3 scripts/obsidian_cli.py doc-env .env.prod

# Open daily note
python3 scripts/obsidian_cli.py daily
```

**See `OBSIDIAN_CLI_GUIDE.md` for complete CLI integration documentation.**

## 📝 Obsidian File Creation

Create files in Obsidian with templates in specific folders:

```bash
# List available templates and folders
just obs-templates      # Show all templates
just obs-folders        # Show vault structure

# Create file with template in specific folder
just obs-create "My Note" "Deployments" "Deployment-Log"
just obs-create "Project Docs" "02_Projects" "Note_Composer"

# Quick note (auto-dated for Deployments/Logs/Daily)
just obs-quick "Bug Fix" "Deployments"
# Creates: 2026-07-14-Bug-Fix.md

# Verify file was created
just obs-verify "Deployments/2026-07-14-Bug-Fix.md"

# Check vault status
just obs-check
```

**Available Templates:**
- `Daily` - Daily note format
- `Deployment-Log` - Deployment tracking
- `Note_Composer` - General notes
- `Repo-Tracker` - Repository documentation

**Auto-dated Folders:**
- `Deployments` - Deployment logs
- `Logs` - Activity logs
- `01_Daily` - Daily notes

**Template Placeholders:**
- `{{date}}` → `2026-07-14`
- `{{time}}` → `14:30:45`
- `{{title}}` → Filename
- `{{datetime}}` → ISO format

**See `OBSIDIAN_FILE_CREATION.md` for complete guide with workflows and examples.**

## ⚡ Modern Task Runner (Justfile)

Use `just` instead of bash scripts for cleaner command execution:

```bash
# List all available commands
just

# Morning routine (stats + checks + tasks)
just morning

# Quick commands
just check              # Git safety check
just list               # List environments
just vault-stats        # Vault statistics
just obs-tasks          # Daily tasks

# Create environments
just create-local       # Create local env
just create-dev         # Create dev env
just create-prod        # Create prod env

# Validation
just validate .env.local
just describe .env.local
just explain API_KEY

# Code quality
just shellcheck         # Lint bash scripts
just format             # Format Python code

# Full verification
just verify-all         # Verify everything
just audit              # Security audit
```

**Benefits over bash scripts:**
- ✅ Cleaner syntax: `just check` vs `bash scripts/hub.sh verify-repos`
- ✅ Self-documenting with `just --list`
- ✅ Tab completion support
- ✅ Better error messages

**See `JUSTFILE_GUIDE.md` for installation, setup, and complete reference.**

## 🔗 Repository Tracking

Link repositories to Obsidian vault for centralized documentation:

```bash
# Create repo tracking template
python3 scripts/repo_bridge.py create-template "MyRepo"

# Link a repository to vault
python3 scripts/repo_bridge.py link-repo /path/to/repo

# Log repository activity
python3 scripts/repo_bridge.py log-activity "MyRepo" "Fixed auth bug"

# List all tracked repos
python3 scripts/repo_bridge.py list

# Get Obsidian wiki links
python3 scripts/repo_bridge.py get-links /path/to/repo

# Via justfile
just link-repo /path/to/repo
just log-repo-activity "MyRepo" "Deployed to prod"
```

**Features:**
- 📝 Automatic git info extraction (commits, branch, last update)
- 🏷️ Frontmatter with metadata (dates, tags, status)
- 🔗 Wiki links for cross-referencing
- 📅 Activity logging to daily note
- 🎯 Template-based documentation

**Python only for:**
- ✅ Frontmatter parsing (YAML)
- ✅ Date math (last commit, days ago)
- ✅ Git API calls (branch, commits, status)
- ✅ Complex data structures

**Bash for simple tasks** - kept in separate scripts with shellcheck validation.

## � Path to Production

Complete GitLab CI/CD pipeline with security scanning and approval gates:

```bash
# Pre-deployment checklist
just deploy-check

# Create deployment log in Obsidian vault
just deploy-log v2.0.1 production

# Complete deployment workflow (log + notify)
just deploy-complete v2.0.1 production

# List deployments
python3 scripts/deployment_tracker.py list
python3 scripts/deployment_tracker.py list --env production

# Update deployment status
python3 scripts/deployment_tracker.py update Deploy-v2.0.1.md success

# Log to daily note
just obs-log "🚀 Deployed v2.0.1 to production"
```

**Pipeline Stages:**
1. **Build** - Compile/build artifacts
2. **Test** - Unit, integration, lint
3. **Scan** - SAST, dependency, container, DAST (security gates)
4. **Staging** - Auto-deploy + smoke tests
5. **Production** - Manual deploy with 2-person approval

**Security Scans:**
- ✅ SAST (Static Application Security Testing)
- ✅ Secret Detection
- ✅ Dependency Scanning
- ✅ Container Scanning (Trivy)
- ✅ DAST (Dynamic Application Security Testing)

**Approval Gates:**
- **Code Review:** 2 approvers minimum (before merge)
- **Deployment Approval:** 2 approvers minimum (before production)

**See `PATH_TO_PROD_RUNBOOK.md` for complete deployment guide.**  
**See `DEPLOY_QUICK_REF.md` for one-page cheat sheet.**  
**See `.gitlab-ci.yml.template` for ready-to-use pipeline.**

## � Documentation

| Document | Description |
|----------|-------------|
| `scripts/QUICK_START.md` | Quick reference and common workflows |
| `scripts/README.md` | Detailed tool documentation |
| `scripts/ENV_DESCRIBE_GUIDE.md` | Variable descriptions and validation logic |
| `JUSTFILE_GUIDE.md` | Modern task runner (just) installation & usage |
| `ORCHESTRATION_GUIDE.md` | Complete comparison of all command methods |
| `SETUP.md` | Quick 5-minute installation guide |
| `PATH_TO_PROD_RUNBOOK.md` | Complete deployment runbook with security gates |
| `DEPLOY_QUICK_REF.md` | One-page deployment cheat sheet |
| `.gitlab-ci.yml.template` | Ready-to-use GitLab CI/CD pipeline |
| `SECURITY.md` | Security best practices and guidelines |
| `BRIDGE.md` | Vault integration guide and workflows |
| `OBSIDIAN_CLI_GUIDE.md` | Obsidian CLI integration and automation |
| `OBSIDIAN_FILE_CREATION.md` | Create files with templates in specific folders |
| `.env.example` | Template showing all required variables |
| `.cursorrules` | Cursor IDE AI configuration |
| `.shellcheckrc` | Bash script linting configuration |

## 🔧 Available Commands

### Environment Setup (`env_setup.py`)

```bash
# Create new environment (interactive)
python3 scripts/env_setup.py create --env [local|dev|prod]

# List all environment files
python3 scripts/env_setup.py list

# Check git safety
python3 scripts/env_setup.py check

# Validate security
python3 scripts/env_setup.py validate
```

### Environment Manager (`env_manager.py` or `envman`)

```bash
# List variables
envman list
envman --env prod list

# Search for variables
envman search database
envman --env dev search api

# View variable details
envman view API_KEY
envman --env prod view DATABASE_URL

# Add new variable
envman add KEY "value"
envman --env prod add API_KEY "secret"

# Edit existing variable
envman edit KEY "new-value"
envman --env dev edit DEBUG "true"

# Delete variable
envman delete OLD_KEY
envman --env prod delete DEPRECATED

# Show file location
envman location
envman --env prod location
```

### Vault Bridge (`vault_bridge.py`)

```bash
# Show vault info and structure
python3 scripts/vault_bridge.py info

# List templates or scripts
python3 scripts/vault_bridge.py list templates
python3 scripts/vault_bridge.py list scripts

# Copy template from vault
python3 scripts/vault_bridge.py template Daily.md

# Create symlinks to vault
python3 scripts/vault_bridge.py link

# Search vault content
python3 scripts/vault_bridge.py search "keyword"

# Create note in vault inbox
python3 scripts/vault_bridge.py note "Title" "Content"

# Open vault location in Cursor
python3 scripts/vault_bridge.py open vault
python3 scripts/vault_bridge.py open templates
python3 scripts/vault_bridge.py open scripts
```

## 🔒 Security Features

### Automatic Protection

- All `.env*` files automatically gitignored
- SSH keys (`*.pem`, `*.key`) automatically gitignored
- Sensitive data (`*secret*`, `*token*`) automatically gitignored

### Interactive Security

- Passwords use hidden input (no echo)
- API keys use hidden input
- Automatic detection of sensitive field names
- Git safety validation before creating files

### Tracking & Audit

- Every change timestamped
- User tracking for all modifications
- Action history (added/edited/deleted)
- Metadata stored separately from values

## ⚠️ Important Security Notes

1. **Never commit `.env` files** - They're gitignored by default
2. **Use different credentials per environment** - Don't reuse prod keys in dev
3. **Rotate secrets regularly** - Change API keys and passwords periodically
4. **If exposed, rotate immediately** - If you accidentally commit secrets, rotate them
5. **Store SSH keys as paths** - Don't put actual key content in `.env`
6. **Use strong, unique credentials** - Especially for production

## 💡 Common Use Cases

### Setting Up a New Developer

```bash
# 1. They clone the repo
git clone <repo-url>

# 2. Create their local environment
python3 scripts/env_setup.py create --env local

# 3. Start coding!
```

### Deploying to Production

```bash
# 1. Create production config on server
python3 scripts/env_setup.py create --env prod

# 2. Validate security
python3 scripts/env_setup.py validate

# 3. Start application with production config
```

### Comparing Environments

```bash
# List variables side by side
envman --env local list
envman --env prod list

# Search across environments
envman --env local search DATABASE
envman --env prod search DATABASE
```

## 🛠️ Requirements

- Python 3.6+
- macOS, Linux, or WSL
- Git (for safety checks, optional)

## 📞 Getting Help

```bash
# Script help
python3 scripts/env_setup.py --help
envman --help

# Documentation
cat scripts/QUICK_START.md
cat SECURITY.md
```

## 🎓 Examples

### Example: Full Project Setup

```bash
# 1. Check safety
python3 scripts/env_setup.py check

# 2. Create local environment
python3 scripts/env_setup.py create --env local
# Follow prompts to enter:
#   - App name: MyApp
#   - Database: localhost, port 5432
#   - API keys for development
#   - Debug: true

# 3. Add variables as you code
envman --env local add REDIS_URL "redis://localhost:6379"
envman --env local add LOG_LEVEL "DEBUG"

# 4. Create production (different values!)
python3 scripts/env_setup.py create --env prod
# Production values:
#   - Database: prod-db.example.com
#   - API keys for production
#   - Debug: false

# 5. Validate
python3 scripts/env_setup.py validate
```

## 📊 Status

Current implementation includes:
- ✅ Multi-environment support (local, dev, prod)
- ✅ Interactive setup with hidden input
- ✅ Git safety validation
- ✅ Variable management (add, edit, delete, search, view)
- ✅ Timestamp and user tracking
- ✅ Command registration (`envman`)
- ✅ Comprehensive documentation

## 🔄 Workflow Integration

### With Git

```bash
# .env files are already gitignored
git add .
git commit -m "Add feature"
# .env files won't be committed
```

### With CI/CD

Store secrets in your CI/CD platform:
- GitHub Actions: Repository Secrets
- GitLab CI: CI/CD Variables
- Jenkins: Credentials Plugin

Then create `.env` files in CI:
```bash
echo "API_KEY=${{ secrets.API_KEY }}" >> .env.prod
```

### With Docker

```dockerfile
# In your Dockerfile
COPY .env.prod .env
# Or use docker-compose with env_file
```

```yaml
# docker-compose.yml
services:
  app:
    env_file:
      - .env.prod
```

## 📝 License

Feel free to use and modify for your projects.

---

**Remember**: Security is not just about tools, it's about practices. Always validate, never commit secrets, and rotate credentials regularly.
