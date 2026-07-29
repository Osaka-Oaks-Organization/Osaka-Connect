# 📦 Project Inventory

> Complete inventory of tools, CLI packages, Git actions, security, secrets, and variables

**Last Updated:** 2026-07-16  
**Repository:** `/Users/m1876041/Documents/MYHOME/CODE`

---

## 📑 Table of Contents

1. [CLI Tools & Package Managers](#-cli-tools--package-managers)
2. [Python Scripts (31 files)](#-python-scripts)
3. [Environment Variables & Secrets](#-environment-variables--secrets)
4. [Security & Secrets Management](#-security--secrets-management)
5. [Third-Party Services](#-third-party-services)
6. [Git Actions & Workflows](#-git-actions--workflows)
7. [Just Commands (80+ recipes)](#-just-commands)
8. [Dependencies](#-dependencies)
9. [Integration Points](#-integration-points)
10. [Quick Reference](#-quick-reference)

---

## 🛠️ CLI Tools & Package Managers

### **Core Development Tools**

| Tool | Version | Purpose | Installation |
|------|---------|---------|--------------|
| **just** | Latest | Command runner | `brew install just` |
| **git** | Latest | Version control | `brew install git` |
| **gh** | Latest | GitHub CLI | `brew install gh` |
| **glab** | Latest | GitLab CLI | `brew install glab` |
| **python3** | Latest | Python runtime | `brew install python3` |
| **node** | v20 | Node.js runtime | `brew install node@20` |
| **npm** | Latest | Node package manager | (with Node.js) |

### **Security & Secrets Management**

| Tool | Version | Purpose | Installation |
|------|---------|---------|--------------|
| **1Password CLI (op)** | 2.35.0 | Password/secrets management | `brew install 1password-cli` |
| **gitleaks** | Latest | Secret scanning | `brew install gitleaks` |
| **auth0** | Latest | OAuth/authentication | `brew install auth0` |

### **Obsidian & Knowledge Management**

| Tool | Version | Purpose | Installation |
|------|---------|---------|--------------|
| **obsidian** | Latest | CLI for Obsidian vault | `npm install -g obsidian-cli` |

### **DevOps & CI/CD**

| Tool | Version | Purpose | Installation |
|------|---------|---------|--------------|
| **docker** | Latest | Containerization | `brew install docker` |
| **gitlab-runner** | Latest | GitLab CI runner | `brew install gitlab-runner` |
| **act** | Latest | Run GitHub Actions locally | `brew install act` |
| **actionlint** | Latest | GitHub Actions linter | `brew install actionlint` |

### **Utilities**

| Tool | Version | Purpose | Installation |
|------|---------|---------|--------------|
| **eza** | Latest | Modern `ls` replacement | `brew install eza` |
| **go** | Latest | Go runtime | `brew install go` |
| **dotnet** | v8 | .NET runtime | `brew install dotnet@8` |

---

## 🐍 Python Scripts

### **Location:** `/Users/m1876041/Documents/MYHOME/CODE/scripts/`

**Total:** 31 files (23 Python scripts, 8 shell scripts)

### **Credential Management (7 scripts)**

| Script | Purpose | Commands |
|--------|---------|----------|
| `add-credentials-improved.py` | Interactive credential manager with folder picker | `just add-creds` |
| `add_credentials.py` | Basic credential addition | `just add-credentials-basic` |
| `add_credentials_cli.py` | CLI-based credential manager (Zod validation) | `just cred-add` |
| `add_credentials_enhanced.py` | Enhanced credential manager (EnvMan-inspired) | `just add-credentials` |
| `search-credentials.py` | Search and list credentials across env files | `just cred-list`, `cred-summary` |
| `describe-env.py` | Describe and validate environment files | `just describe`, `check` |
| `validate-env.py` | Zod-inspired validation | `just validate-zod` |

### **Environment Management (4 scripts)**

| Script | Purpose | Commands |
|--------|---------|----------|
| `setup-env.py` | Create and manage environment files | `just create-local`, `list` |
| `init_from_template.py` | Initialize from .env.template | `just init-env` |
| `validate-env-simple.py` | Simple validation (no dependencies) | `just validate` |
| `manage-env.py` | General environment management | (utility) |

### **Obsidian Integration (6 scripts)**

| Script | Purpose | Commands |
|--------|---------|----------|
| `sync-docs-to-vault.py` | Sync docs between IDE and Obsidian | `just sync-docs` |
| `link-vault-to-ide.py` | Link Obsidian vault to IDE | `just link-vault` |
| `run-obsidian-cli.py` | Run Obsidian CLI commands | `just obs-stats`, `obs-daily` |
| `create-obsidian-note.py` | Create notes in Obsidian | (utility) |
| `bridge-vault.py` | Vault bridge utilities | (utility) |
| `obsidian_verify.sh` | Verify Obsidian CLI setup | `just verify-obsidian` |

### **Documentation & Runbooks (2 scripts)**

| Script | Purpose | Commands |
|--------|---------|----------|
| `create-doc.py` | Create documentation files | `just doc-guide`, `doc-reference` |
| `create-runbook.py` | Create operational runbooks | `just runbook-deploy`, `runbook-incident` |

### **Repository Management (4 scripts)**

| Script | Purpose | Commands |
|--------|---------|----------|
| `organize-repo.py` | Organize repository structure | `just organize-repo` |
| `check_dead_code.sh` | Detect dead code | `just check-dead-code` |
| `workspace-assistant.py` | Interactive workspace helper | `just assist`, `search` |
| `bridge-repo.py` | Repository bridge utilities | (utility) |

### **Deployment & Tracking (2 scripts)**

| Script | Purpose | Commands |
|--------|---------|----------|
| `deployment_tracker.py` | Track deployments in vault | `just deploy-log` |
| `_usage_tracker.py` | Track command usage | (internal) |

### **Shell Scripts (6 scripts)**

| Script | Purpose | Commands |
|--------|---------|----------|
| `demo_credentials.sh` | Demo credentials system | `just demo` |
| `fix-p10k-warning.sh` | Fix Powerlevel10k warnings | `just fix-shell` |
| `register.sh` | Register shell aliases | (setup) |
| `unregister.sh` | Unregister shell aliases | (cleanup) |
| `rename-to-kebab-case.sh` | Rename files to kebab-case | (utility) |
| `check_dead_code.sh` | Dead code detection | `just check-dead-code` |

---

## 🔐 Environment Variables & Secrets

### **Environment Files**

| File | Purpose | Status |
|------|---------|--------|
| `.env.template` | Master template (455 lines, 14 sections) | ✅ Tracked in git |
| `.env.local` | Local development | ❌ Gitignored |
| `.env.dev` | Development server | ❌ Gitignored |
| `.env.prod` | Production | ❌ Gitignored |
| `.env.metadata` | Metadata tracking | ❌ Gitignored |

### **Variable Categories (14 sections in template)**

#### **1. Application Settings (7 variables)**
- `APP_NAME` - Application name
- `APP_ENV` - Environment (local/dev/staging/prod)
- `DEBUG` - Debug mode (true/false)
- `PORT` - Application port (1024-65535)
- `HOST` - Bind address
- `LOG_LEVEL` - Logging verbosity

#### **2. Database Configuration (6 variables)**
- `DATABASE_URL` - Full connection string 🔒
- `DATABASE_HOST` - Database host
- `DATABASE_PORT` - Database port
- `DATABASE_NAME` - Database name
- `DATABASE_USER` - Database username
- `DATABASE_PASSWORD` - Database password 🔒

#### **3. API Keys & Tokens (6 variables)**
- `OPENAI_API_KEY` - OpenAI API key 🔒
- `CLAUDE_API_KEY` - Claude API key 🔒
- `GITHUB_TOKEN` - GitHub Personal Access Token 🔒
- `GITLAB_TOKEN` - GitLab Personal Access Token 🔒
- `API_KEY` - Generic API key 🔒
- `API_SECRET` - Generic API secret 🔒

#### **4. AWS Configuration (4 variables)**
- `AWS_ACCESS_KEY_ID` - AWS access key 🔒
- `AWS_SECRET_ACCESS_KEY` - AWS secret key 🔒
- `AWS_REGION` - AWS region
- `AWS_S3_BUCKET` - S3 bucket name

#### **5. SSH Keys & Certificates (3 variables)**
- `SSH_KEY_PATH` - Path to private key
- `SSH_PUBLIC_KEY_PATH` - Path to public key
- `DEPLOY_SSH_KEY` - Deploy key content 🔒

#### **6. Third-Party Services (6 variables)**
- `STRIPE_API_KEY` - Stripe payment API key 🔒
- `STRIPE_WEBHOOK_SECRET` - Stripe webhook secret 🔒
- `SENDGRID_API_KEY` - SendGrid email API key 🔒
- `TWILIO_ACCOUNT_SID` - Twilio account SID
- `TWILIO_AUTH_TOKEN` - Twilio auth token 🔒

#### **7. OAuth & Authentication (4 variables)**
- `OAUTH_CLIENT_ID` - OAuth client ID
- `OAUTH_CLIENT_SECRET` - OAuth client secret 🔒
- `JWT_SECRET` - JWT signing secret 🔒
- `SESSION_SECRET` - Session encryption secret 🔒

#### **8. Email Configuration (3 variables)**
- `ADMIN_EMAIL` - Admin email address
- `SUPPORT_EMAIL` - Support email address
- `FROM_EMAIL` - Sender email address

#### **9. URLs & Endpoints (3 variables)**
- `API_URL` - API base URL
- `FRONTEND_URL` - Frontend URL
- `WEBHOOK_URL` - Webhook endpoint

#### **10. Security & CORS (3 variables)**
- `ALLOWED_ORIGINS` - CORS allowed origins (comma-separated)
- `ALLOWED_IPS` - IP whitelist (comma-separated)
- `RATE_LIMIT` - Requests per minute

#### **11. Redis & Caching (4 variables)**
- `REDIS_URL` - Redis connection string
- `REDIS_HOST` - Redis host
- `REDIS_PORT` - Redis port
- `REDIS_PASSWORD` - Redis password 🔒

#### **12. Monitoring & Logging (2 variables)**
- `SENTRY_DSN` - Sentry error tracking DSN
- `NEW_RELIC_LICENSE_KEY` - New Relic APM key 🔒

#### **13. Feature Flags (1 variable)**
- `ENABLED_FEATURES` - Comma-separated feature list

#### **14. Custom Application Variables**
- User-defined variables

**Total Variables:** 52+ (14 sections)  
**Secrets (🔒):** 20 variables require secure handling

---

## 🔒 Security & Secrets Management

### **Secret Scanning & Validation**

| Tool | Purpose | Command |
|------|---------|---------|
| **Gitleaks** | Scan for committed secrets | `gitleaks detect` |
| **Git Check** | Verify gitignore patterns | `just check` |
| **Validation** | Validate environment files | `just validate`, `validate-zod` |

### **Secrets Storage**

| Method | Purpose | Status |
|--------|---------|--------|
| **1Password CLI** | Centralized secrets management | ✅ Installed (v2.35.0) |
| **Environment Files** | Local development secrets | ✅ Gitignored |
| **Vault Integration** | Obsidian vault sync (non-secret docs) | ✅ Active |

### **Gitignore Protection**

**Protected Files:**
```gitignore
# Environment files
.env*
!.env.template

# SSH Keys
*.pem
*.key
id_rsa*
*.ppk

# API Keys and Secrets
secrets/
*secret*
*token*
*.credentials

# Sensitive directories
sensitive/
private/

# History (contains env history)
.history/

# Virtual environments
.venv
venv/

# Obsidian vault symlinks
vault/

# Cursor IDE config
cursor-config.json

# Hub/GitHub CLI scripts
hub.sh
hub_aliases.sh
```

### **Security Commands**

```bash
# Check git safety
just check

# Security audit
just audit

# Scan for secrets
gitleaks detect

# List credentials (masked)
just cred-list

# Add credentials securely
just add-creds
```

---

## 🌐 Third-Party Services

### **Currently Integrated**

| Service | Purpose | Credentials Required | Runbook |
|---------|---------|---------------------|---------|
| **Firebase** | Backend as a service | Admin & Owner access | `FIREBASE_CLI_—_ADMIN_&_OWNER_RUNBOOK_RUNBOOK.md` |
| **Vercel** | Deployment platform | Admin & Owner access | `VERCEL_CLI_—_ADMIN_&_OWNER_RUNBOOK.md` |
| **Okta** | Identity & access management | Admin & Owner access | `OKTA_—_ADMIN_&_OWNER_RUNBOOK.md` |
| **AWS IAM** | AWS identity & access management | IAM credentials | `APPLICATION_IAM_—_RUNBOOK_RUNBOOK.md` |
| **GitHub** | Version control & CI/CD | Personal access token | Via `gh` CLI |
| **GitLab** | Version control & CI/CD | Personal access token | Via `glab` CLI |
| **1Password** | Secrets management | Account + master password | Via `op` CLI |
| **Obsidian** | Knowledge management | Local vault access | Via `obsidian` CLI |

### **Template Support (Not Yet Configured)**

| Service | Purpose | Variables in Template |
|---------|---------|----------------------|
| **OpenAI** | AI/GPT models | `OPENAI_API_KEY` |
| **Claude** | AI/Claude models | `CLAUDE_API_KEY` |
| **AWS S3** | File storage | `AWS_*` variables |
| **Stripe** | Payment processing | `STRIPE_API_KEY`, `STRIPE_WEBHOOK_SECRET` |
| **SendGrid** | Email sending | `SENDGRID_API_KEY` |
| **Twilio** | SMS/Voice | `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN` |
| **Redis** | Caching | `REDIS_*` variables |
| **Sentry** | Error tracking | `SENTRY_DSN` |
| **New Relic** | APM monitoring | `NEW_RELIC_LICENSE_KEY` |

---

## 🔄 Git Actions & Workflows

### **Git Configuration**

```bash
# Repository: /Users/m1876041/Documents/MYHOME/CODE
# Git root: .git exists
# Remote: (configure with gh/glab CLI)
```

### **Available Git Tools**

| Tool | Purpose | Commands |
|------|---------|----------|
| **git** | Version control | `git status`, `commit`, `push` |
| **gh** | GitHub CLI | `gh repo`, `pr`, `issue` |
| **glab** | GitLab CLI | `glab repo`, `mr`, `issue` |
| **act** | Run GitHub Actions locally | `act` |
| **actionlint** | Lint GitHub Actions | `actionlint` |
| **gitlab-runner** | Run GitLab CI locally | `gitlab-runner exec` |

### **Git Workflows**

#### **Pre-Commit Checks**
```bash
# Security audit before commit
just check              # Check git safety
just audit              # Full security audit
gitleaks detect         # Scan for secrets
```

#### **Pre-Push Checks**
```bash
# Verify before pushing
just verify-all         # Full system verification
just shellcheck         # Lint shell scripts
just check-dead-code    # Check for dead code
```

#### **Post-Deployment**
```bash
# Log deployment
just deploy-complete "v1.0.0" "production"
just obs-log "🚀 Deployed v1.0.0 to production"
```

### **GitHub Actions (Not Yet Configured)**

**Potential Actions:**
- Secret scanning with Gitleaks
- Environment validation
- Dead code detection
- Documentation sync

---

## ⚡ Just Commands

### **Categories (80+ commands)**

#### **🔐 Credential Management (14 commands)**
```bash
just add-creds              # Recommended: folder picker
just add-credentials        # Enhanced: EnvMan-inspired
just cred-list              # List all credentials
just cred-list-filled       # Hide empty credentials
just cred-summary           # Summary statistics
just cred-by-type           # Group by type
just cred-search "query"    # Search credentials
just cred-empty             # List empty/missing
```

#### **📝 Environment Management (10 commands)**
```bash
just init-env               # Initialize from template
just create-local           # Create .env.local
just create-dev             # Create .env.dev
just create-prod            # Create .env.prod
just validate <file>        # Validate env file
just validate-zod <file>    # Zod validation
just list                   # List environments
just describe <file>        # Describe variables
just check                  # Git safety check
just audit                  # Security audit
```

#### **📚 Obsidian Integration (18 commands)**
```bash
just sync-docs              # Sync docs to Obsidian
just sync-docs-preview      # Preview sync
just sync-docs-status       # Check sync status
just link-vault             # Link vault to IDE
just link-vault-status      # Check link status
just vault-info             # Show vault structure
just vault-stats            # Vault statistics
just obs-daily              # Open daily note
just obs-log "message"      # Log to daily note
just obs-stats              # Vault stats
just obs-search "query"     # Search vault
just obs-tasks              # List tasks
just obs-create             # Create note
just obs-quick              # Quick note
just verify-obsidian        # Verify setup
```

#### **📖 Documentation (8 commands)**
```bash
just doc-templates          # List templates
just doc-list               # List existing docs
just doc-guide "title"      # Create guide
just doc-reference "title"  # Create reference
just doc-howto "task"       # Create how-to
just runbook-deploy "title" # Deployment runbook
just runbook-incident       # Incident runbook
just runbook-troubleshoot   # Troubleshooting runbook
```

#### **🗂️ Repository Management (6 commands)**
```bash
just organize-repo          # Preview organization
just organize-repo-apply    # Apply organization
just check-repo             # Check structure
just clean-history          # Clean old history
just check-dead-code        # Detect dead code
just assist                 # Workspace assistant
```

#### **🔍 Code Quality (4 commands)**
```bash
just shellcheck             # Lint bash scripts
just format                 # Format Python code
just lint                   # Lint Python code
just verify-all             # Full verification
```

#### **🚀 Deployment (5 commands)**
```bash
just deploy-log             # Create deployment log
just deploy-notify          # Notify deployment
just deploy-complete        # Complete workflow
just deploy-check           # Pre-deployment checklist
```

#### **🌅 Combined Workflows (3 commands)**
```bash
just morning                # Morning routine
just status                 # System status
just setup                  # Initial setup
```

---

## 📦 Dependencies

### **Python Dependencies**

**File:** `requirements.txt`

```txt
pydantic==2.5.0          # Data validation
pydantic[email]==2.5.0   # Email validation

# Standard library (no install needed):
# - pathlib, subprocess, getpass, datetime, re, urllib
```

**Optional (in venv):**
```bash
vulture                  # Dead code detection
autoflake                # Remove unused imports
pylint                   # Python linting
black                    # Code formatting
```

### **System Dependencies**

**Installed via Homebrew:**
- just, git, gh, glab
- 1password-cli (op)
- gitleaks
- docker, gitlab-runner
- act, actionlint
- obsidian (npm)
- node@20, python3
- eza, go, dotnet@8

---

## 🔗 Integration Points

### **IDE ↔ Obsidian**

```
CODE/docs/ → VAULTS/Jarrel Knowledge Hub/05_Documentation/CODE/
CODE/vault/ → Symlinks to various Obsidian folders (gitignored)
```

**Sync Commands:**
- `just sync-docs` - IDE → Obsidian
- `just sync-docs-from-vault` - Obsidian → IDE

### **Environment Files ↔ 1Password**

```
.env.template → Initialize → .env.local
.env.local → Validate → Add to 1Password (op)
1Password → Retrieve → .env.local
```

**Commands:**
- `just add-creds` - Interactive credential addition
- `op signin` - Sign in to 1Password
- `op item get "Name"` - Retrieve credentials

### **Git ↔ Security**

```
Pre-commit → just check → Validate .env gitignore
Pre-push → gitleaks detect → Scan for secrets
Post-commit → just sync-docs → Update Obsidian
```

---

## 🎯 Quick Reference

### **Essential Commands**

```bash
# Setup
just setup                  # Initial setup
just init-env               # Initialize environment

# Daily Work
just morning                # Morning routine
just add-creds              # Add credentials
just sync-docs              # Sync to Obsidian
just obs-daily              # Open daily note

# Security
just check                  # Git safety check
just audit                  # Security audit
gitleaks detect             # Scan for secrets

# Verification
just verify-all             # Full verification
just status                 # System status
just cred-list              # List credentials
```

### **Documentation Locations**

| Document | Location |
|----------|----------|
| **Main README** | `README.md` |
| **Quick Start** | `docs/QUICK_START.md` |
| **Security Guide** | `docs/SECURITY.md` |
| **Credentials Guide** | `docs/CREDENTIALS_QUICK_START.md` |
| **Zod CLI Guide** | `docs/ZOD_CLI_GUIDE.md` |
| **Justfile Guide** | `docs/JUSTFILE_GUIDE.md` |
| **Firebase Runbook** | `docs/runbooks/FIREBASE_CLI_—_ADMIN_&_OWNER_RUNBOOK_RUNBOOK.md` |
| **Vercel Runbook** | `docs/runbooks/VERCEL_CLI_—_ADMIN_&_OWNER_RUNBOOK.md` |
| **Okta Runbook** | `docs/runbooks/OKTA_—_ADMIN_&_OWNER_RUNBOOK.md` |
| **IAM Runbook** | `docs/runbooks/APPLICATION_IAM_—_RUNBOOK_RUNBOOK.md` |

---

## 📊 Summary Statistics

| Category | Count |
|----------|-------|
| **Python Scripts** | 23 |
| **Shell Scripts** | 8 |
| **Just Commands** | 80+ |
| **Environment Variables** | 52+ |
| **Secret Variables** | 20 |
| **Installed Tools** | 25+ |
| **Third-Party Services** | 16 |
| **Documentation Files** | 30+ |
| **Runbooks** | 5 |

---

## 🔄 Next Steps

1. **Configure GitHub Actions** - Add CI/CD workflows
2. **Set up 1Password Integration** - Migrate secrets to 1Password
3. **Enable Third-Party Services** - Configure OpenAI, AWS, etc.
4. **Create More Runbooks** - Document additional services
5. **Implement Monitoring** - Set up Sentry, New Relic

---

**Generated:** 2026-07-16  
**Maintained by:** Credential Management System  
**Update Command:** `just status > docs/PROJECT_INVENTORY.md` (manual)
