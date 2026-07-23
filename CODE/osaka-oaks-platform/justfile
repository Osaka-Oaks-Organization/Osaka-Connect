# Justfile for Environment Management System
# Install just: brew install just
# Usage: just <command>

# Default recipe - show available commands
default:
    @just --list

# === Environment Management ===

# Check git safety and validate environments
check:
    @echo "🔒 Checking Git Safety..."
    @python3 scripts/describe-env.py check
    @echo ""
    @echo "✅ Validating Security..."
    @python3 scripts/setup-env.py validate

# Initialize .env.local from .env.template (first time setup)
init-env:
    @python3 scripts/init_from_template.py

# Demo: Show how credentials system works
demo:
    @bash scripts/demo_credentials.sh

# Check for dead code (static analysis + git history + usage tracking)
check-dead-code:
    @bash scripts/check_dead_code.sh

# Install dead code detection tools (in venv to avoid PEP 668 issues)
install-dead-code-tools:
    @if [ ! -d ".venv" ]; then \
        echo "🔧 Creating virtual environment..."; \
        python3 -m venv .venv; \
    fi
    @echo "📦 Installing dead code detection tools..."
    @.venv/bin/pip install vulture autoflake pylint
    @echo "✅ Tools installed in .venv/"
    @echo "💡 Run 'just check-dead-code' to use them"

# Validate environment file (default validator, no dependencies)
validate file:
    @python3 scripts/validate-env-simple.py {{file}}

# === Advanced Validation (Optional) ===

# Setup virtual environment for advanced validation (one-time setup)
setup-venv:
    @echo "🔧 Creating virtual environment..."
    @python3 -m venv .venv
    @.venv/bin/pip install --upgrade pip
    @.venv/bin/pip install pydantic==2.5.0 'pydantic[email]==2.5.0'
    @echo "✅ Virtual environment created!"
    @echo "💡 Use 'just validate-zod <file>' for advanced validation"

# Validate with Zod-inspired schema (requires setup-venv first)
validate-zod file:
    @if [ -d ".venv" ]; then \
        .venv/bin/python3 scripts/validate-env.py {{file}}; \
    else \
        echo "❌ Virtual environment not found"; \
        echo "💡 Run 'just setup-venv' first"; \
        exit 1; \
    fi

# List all environments
list:
    @python3 scripts/setup-env.py list

# Add credentials with clear prompts and folder picker (RECOMMENDED)
add-creds:
    @python3 scripts/add-credentials-improved.py

# Add credentials interactively (EnvMan-inspired: validation, arrays, secrets)
add-credentials:
    @python3 scripts/add_credentials_enhanced.py

# Add credentials (basic version)
add-credentials-basic:
    @python3 scripts/add_credentials.py

# Add credential via CLI (Zod-style validation)
cred-add type name value env="local":
    @python3 scripts/add_credentials_cli.py add --type {{type}} --name {{name}} --value "{{value}}" --environment {{env}}

# Add credential interactively via CLI
cred-add-prompt type name env="local":
    @python3 scripts/add_credentials_cli.py add --type {{type}} --name {{name}} --environment {{env}}

# Search and list all credentials (use: just cred-list-filled to hide empty)
cred-list:
    @python3 scripts/search-credentials.py list

# List only credentials with values (hides empty ones)
cred-list-filled:
    @python3 scripts/search-credentials.py list --hide-empty

# Show full values (CAUTION: displays secrets!)
cred-list-full:
    @python3 scripts/search-credentials.py list --show-values

# Show credentials summary
cred-summary:
    @python3 scripts/search-credentials.py summary

# Group credentials by type
cred-by-type:
    @python3 scripts/search-credentials.py by-type

# Search for specific credential
cred-search QUERY:
    @python3 scripts/search-credentials.py search "{{QUERY}}"

# List empty/missing credentials
cred-empty:
    @python3 scripts/search-credentials.py empty

# Clean empty credentials from environment file (keeps required vars)
cred-clean file=".env.local":
    @python3 scripts/clean-empty-credentials.py {{file}}

# Preview what would be removed (dry run)
cred-clean-preview file=".env.local":
    @python3 scripts/clean-empty-credentials.py {{file}} --dry-run

# === 1Password Integration ===

# Setup 1Password vaults (creates Personal, Work, osakaoaks if missing)
op-setup-vaults:
    @bash scripts/setup-1password-vaults.sh

# List available 1Password vaults
op-vaults:
    @op vault list

# Migrate credentials from .env to 1Password (preview)
op-migrate-preview file=".env.local" vault="Personal":
    @python3 scripts/migrate-to-1password.py {{file}} --vault "{{vault}}" --dry-run

# Migrate credentials from .env to 1Password
op-migrate file=".env.local" vault="Personal":
    @python3 scripts/migrate-to-1password.py {{file}} --vault "{{vault}}"

# Migrate with exclusions (e.g., just op-migrate-exclude Personal DEMO_API_KEY TEST_KEY)
op-migrate-exclude vault *args:
    @python3 scripts/migrate-to-1password.py .env.local --vault "{{vault}}" --exclude {{args}}

# Preview migration with exclusions
op-migrate-exclude-preview vault *args:
    @python3 scripts/migrate-to-1password.py .env.local --vault "{{vault}}" --exclude {{args}} --dry-run

# Migrate to Work vault (excluding DEMO_API_KEY by default)
op-migrate-work:
    @python3 scripts/migrate-to-1password.py .env.local --vault "Work" --exclude DEMO_API_KEY

# Preview migration to Work vault
op-migrate-work-preview:
    @python3 scripts/migrate-to-1password.py .env.local --vault "Work" --exclude DEMO_API_KEY --dry-run

# Migrate to osakaoaks vault (excluding DEMO_API_KEY by default)
op-migrate-osakaoaks:
    @python3 scripts/migrate-to-1password.py .env.local --vault "osakaoaks" --exclude DEMO_API_KEY

# Preview migration to osakaoaks vault
op-migrate-osakaoaks-preview:
    @python3 scripts/migrate-to-1password.py .env.local --vault "osakaoaks" --exclude DEMO_API_KEY --dry-run

# Get credential from 1Password
op-get name vault="Personal":
    @python3 scripts/get-from-1password.py "{{name}}" --vault "{{vault}}"

# List all items in 1Password vault
op-list vault="Personal":
    @python3 scripts/get-from-1password.py --list --vault "{{vault}}"

# List items in Work vault
op-list-work:
    @python3 scripts/get-from-1password.py --list --vault "Work"

# List items in osakaoaks vault
op-list-osakaoaks:
    @python3 scripts/get-from-1password.py --list --vault "osakaoaks"

# === Firebase CLI ===
# Always pin --project. Never rely on whatever `firebase use` last set.

# Comprehensive project overview (auth + projects + targets)
firebase-projects:
    @bash scripts/list-firebase-projects.sh

# Show logged-in Firebase accounts
firebase-whoami:
    @firebase login:list

# Login to Firebase
firebase-login:
    @firebase login

# Re-authenticate Firebase (expired credentials)
firebase-reauth:
    @firebase login --reauth

# Show active Firebase project (platform/ = Nihongo)
firebase-use:
    @cd platform && firebase use

# Switch Firebase project (platform/)
firebase-use-project project:
    @cd platform && firebase use {{project}}

# Reset platform/ active project to Nihongo
firebase-use-nihongo:
    @cd platform && firebase use nihongo-quest-40b71

# Reset apps/ledgerlens active project
firebase-use-ledgerlens:
    @cd platform/apps/ledgerlens && firebase use osaka-oaks-ledgerlens

# List hosting / deploy targets (Nihongo project)
firebase-targets:
    @cd platform && firebase target --project nihongo-quest-40b71

# Deploy all Nihongo Hosting targets (builds out/ first)
firebase-deploy-hosting:
    @bash platform/scripts/build-nihongo-firebase.sh
    @cd platform && firebase deploy --only hosting --project nihongo-quest-40b71

# Build + deploy Nihongo production hosting target
firebase-deploy-nihongo:
    @bash platform/scripts/build-nihongo-firebase.sh
    @cd platform && firebase deploy --only hosting:nihongo --project nihongo-quest-40b71

# Build + deploy Nihongo dev hosting target
firebase-deploy-nihongo-dev:
    @bash platform/scripts/build-nihongo-firebase.sh
    @cd platform && firebase deploy --only hosting:nihongo-dev --project nihongo-quest-40b71

# Build only (no deploy) — creates platform/apps/nihongo/out
firebase-build-nihongo:
    @bash platform/scripts/build-nihongo-firebase.sh

# Build + deploy LedgerLens Hosting ONLY (osaka-oaks-ledgerlens)
firebase-deploy-ledgerlens:
    @bash platform/scripts/build-ledgerlens-firebase.sh
    @cd platform/apps/ledgerlens && firebase deploy --only hosting --project osaka-oaks-ledgerlens

# Build + dry-run LedgerLens Hosting
firebase-deploy-ledgerlens-dry:
    @bash platform/scripts/build-ledgerlens-firebase.sh
    @cd platform/apps/ledgerlens && firebase deploy --dry-run --only hosting --project osaka-oaks-ledgerlens

# Preview channel for LedgerLens: just firebase-preview-ledgerlens preview-abc
firebase-preview-ledgerlens channel:
    @bash platform/scripts/build-ledgerlens-firebase.sh
    @cd platform/apps/ledgerlens && firebase hosting:channel:deploy {{channel}} --expires 7d --project osaka-oaks-ledgerlens

# Deploy arbitrary --only target on Nihongo project (e.g. hosting:nihongo)
firebase-deploy-only target:
    @cd platform && firebase deploy --only {{target}} --project nihongo-quest-40b71

# Dry-run deploy on Nihongo project
firebase-deploy-dry target:
    @cd platform && firebase deploy --dry-run --only {{target}} --project nihongo-quest-40b71

# Preview channel (Nihongo targets): just firebase-preview nihongo preview-abc
firebase-preview target channel:
    @cd platform && firebase hosting:channel:deploy {{channel}} --only {{target}} --expires 7d --project nihongo-quest-40b71

# List Nihongo Hosting channels
firebase-channels:
    @cd platform && firebase hosting:channel:list --project nihongo-quest-40b71

# List LedgerLens Hosting channels
firebase-channels-ledgerlens:
    @cd platform/apps/ledgerlens && firebase hosting:channel:list --project osaka-oaks-ledgerlens

# Start Firebase emulators (platform / Nihongo config)
firebase-emulators:
    @cd platform && firebase emulators:start --project nihongo-quest-40b71

# Hosting emulator only
firebase-emulators-hosting:
    @cd platform && firebase emulators:start --only hosting --project nihongo-quest-40b71

# Smoke-test a URL (expect HTTP 2xx) — pass the real channel URL
firebase-smoke url:
    @bash scripts/firebase-smoke.sh {{url}}

# Smoke-test JSON endpoint
firebase-smoke-json url:
    @bash scripts/firebase-smoke.sh --json {{url}}

# === Vercel CLI ===

# Comprehensive project overview
vercel-projects:
    @bash scripts/list-vercel-projects.sh

# List all Vercel projects
vercel-ls:
    @vercel project ls

# List deployments for current/linked project
vercel-list:
    @vercel list

# List deployments for specific project
vercel-list-project project:
    @vercel list {{project}}

# Show current Vercel account
vercel-whoami:
    @vercel whoami

# Login to Vercel
vercel-login:
    @vercel login

# Switch Vercel team/organization
vercel-switch team:
    @vercel switch {{team}}

# Inspect specific deployment
vercel-inspect url:
    @vercel inspect {{url}}

# Inspect with build logs
vercel-inspect-logs url:
    @vercel inspect {{url}} --logs

# === Vercel Logs ===

# View logs for deployment
vercel-logs url:
    @vercel logs {{url}}

# Stream logs in real-time
vercel-logs-follow url:
    @vercel logs {{url}} --follow

# View error logs (5xx)
vercel-logs-errors url:
    @vercel logs {{url}} --status-code 5xx

# View logs from last 30 minutes
vercel-logs-recent url:
    @vercel logs {{url}} --since 30m

# === Vercel Environment Variables ===

# List all environment variables
vercel-env-list:
    @vercel env ls

# List production env vars
vercel-env-list-prod:
    @vercel env ls production

# Add environment variable (interactive)
vercel-env-add:
    @vercel env add

# Pull environment variables to .env.local
vercel-env-pull:
    @vercel env pull

# Pull production env vars
vercel-env-pull-prod:
    @vercel env pull --environment=production

# Remove environment variable
vercel-env-rm key:
    @vercel env rm {{key}}

# === Vercel Domains ===

# List all domains
vercel-domains:
    @vercel domains ls

# Add domain to project
vercel-domain-add domain:
    @vercel domains add {{domain}}

# Remove domain
vercel-domain-rm domain:
    @vercel domains rm {{domain}}

# Inspect domain
vercel-domain-inspect domain:
    @vercel domains inspect {{domain}}

# === Vercel Deployments ===

# Deploy to production
vercel-deploy-prod:
    @vercel deploy --prod --yes

# Deploy preview
vercel-deploy-preview:
    @vercel deploy

# Promote deployment to production
vercel-promote url:
    @vercel promote {{url}}

# Rollback to previous deployment
vercel-rollback:
    @vercel rollback

# Rollback to specific deployment
vercel-rollback-to url:
    @vercel rollback {{url}}

# Remove/delete deployment
vercel-remove url:
    @vercel remove {{url}} --yes

# Redeploy existing deployment
vercel-redeploy url:
    @vercel redeploy {{url}}

# === Vercel Project Management ===

# Link current directory to Vercel project
vercel-link:
    @vercel link

# Pull project configuration and env vars
vercel-pull:
    @vercel pull --yes

# List available teams
vercel-teams:
    @vercel teams ls

# === Platform Setup ===

# Scaffold complete platform monorepo structure
scaffold-platform:
    @bash scripts/scaffold-platform.sh

# === Shell Setup ===

# Fix Powerlevel10k instant prompt warning
fix-shell:
    @bash scripts/fix-p10k-warning.sh

# Create local environment (interactive)
create-local:
    @python3 scripts/setup-env.py create --env local

# Create dev environment (interactive)
create-dev:
    @python3 scripts/setup-env.py create --env dev

# Create prod environment (interactive)
create-prod:
    @python3 scripts/setup-env.py create --env prod

# Describe variables in an environment file
describe file:
    @python3 scripts/describe-env.py describe {{file}}

# Validate an environment file (using describe-env.py)
validate-describe file:
    @python3 scripts/describe-env.py validate {{file}}

# Explain a specific variable
explain var:
    @python3 scripts/describe-env.py explain {{var}}

# === Vault Integration ===

# Show vault structure and info
vault-info:
    @python3 scripts/bridge-vault.py info

# List vault templates
vault-templates:
    @python3 scripts/bridge-vault.py list templates

# List vault scripts
vault-scripts:
    @python3 scripts/bridge-vault.py list scripts

# Create symlinks to vault
vault-link:
    @python3 scripts/bridge-vault.py link

# Search vault content
vault-search query:
    @python3 scripts/bridge-vault.py search "{{query}}"

# Sync documentation from IDE to Obsidian vault
sync-docs:
    @python3 scripts/sync-docs-to-vault.py

# Preview docs sync (dry run)
sync-docs-preview:
    @python3 scripts/sync-docs-to-vault.py --dry-run

# Sync documentation from vault back to IDE
sync-docs-from-vault:
    @python3 scripts/sync-docs-to-vault.py --from-vault

# Check documentation sync status
sync-docs-status:
    @python3 scripts/sync-docs-to-vault.py --status

# === Repository Organization ===

# Check repository organization and get recommendations
check-repo:
    @python3 scripts/organize-repo.py --check

# Preview repository organization (dry run)
organize-repo:
    @python3 scripts/organize-repo.py --all

# Apply repository organization
organize-repo-apply:
    @python3 scripts/organize-repo.py --all --apply

# Clean old history files (>7 days)
clean-history:
    @python3 scripts/organize-repo.py --clean-history --apply

# === Vault Linking ===

# Link Obsidian vault to IDE for live editing
link-vault:
    @python3 scripts/link-vault-to-ide.py --setup

# Show vault link status
link-vault-status:
    @python3 scripts/link-vault-to-ide.py --status

# Remove vault links
unlink-vault:
    @python3 scripts/link-vault-to-ide.py --remove

# === Workspace Assistant ===

# Interactive workspace assistant (search, find, place files)
assist:
    @python3 scripts/workspace-assistant.py --interactive

# Search for files across workspace
search QUERY:
    @python3 scripts/workspace-assistant.py --search "{{QUERY}}"

# Find related docs/scripts/vault content
find TOPIC:
    @python3 scripts/workspace-assistant.py --find "{{TOPIC}}"

# Suggest where to place a file
place FILENAME:
    @python3 scripts/workspace-assistant.py --place "{{FILENAME}}"

# Get recommendations for a task/prompt
ask PROMPT:
    @python3 scripts/workspace-assistant.py --prompt "{{PROMPT}}"

# Show all searchable locations
locations:
    @python3 scripts/workspace-assistant.py --locations

# === Documentation Creation ===

# List available doc templates
doc-templates:
    @python3 scripts/create-doc.py list

# List existing docs
doc-list:
    @python3 scripts/create-doc.py ls

# Create guide document
doc-guide TITLE:
    @python3 scripts/create-doc.py guide "{{TITLE}}"

# Create reference document
doc-reference TITLE:
    @python3 scripts/create-doc.py reference "{{TITLE}}"

# Create how-to document
doc-howto TASK:
    @python3 scripts/create-doc.py howto "{{TASK}}"

# Create README document
doc-readme TITLE:
    @python3 scripts/create-doc.py readme "{{TITLE}}"

# === Runbook Creation ===

# List existing runbooks
runbook-list:
    @python3 scripts/create-runbook.py list

# Create deployment runbook
runbook-deploy TITLE:
    @python3 scripts/create-runbook.py deployment "{{TITLE}}"

# Create incident response runbook
runbook-incident TITLE:
    @python3 scripts/create-runbook.py incident "{{TITLE}}"

# Create maintenance runbook
runbook-maintenance TITLE:
    @python3 scripts/create-runbook.py maintenance "{{TITLE}}"

# Create troubleshooting runbook
runbook-troubleshoot TITLE:
    @python3 scripts/create-runbook.py troubleshoot "{{TITLE}}"

# Get vault stats via Obsidian CLI
vault-stats:
    @python3 scripts/bridge-vault.py obs-stats

# === Obsidian CLI ===

# Verify Obsidian CLI is working
verify-obsidian:
    @bash scripts/obsidian_verify.sh

# Show Obsidian vault statistics
obs-stats:
    @python3 scripts/run-obsidian-cli.py vault-stats

# List tasks from daily note
obs-tasks:
    @python3 scripts/run-obsidian-cli.py tasks --daily --status todo

# Open daily note
obs-daily:
    @python3 scripts/run-obsidian-cli.py daily

# Log message to daily note
obs-log msg:
    @python3 scripts/run-obsidian-cli.py log "{{msg}}"

# Search Obsidian vault
obs-search query:
    @python3 scripts/run-obsidian-cli.py search "{{query}}"

# === Obsidian File Creation ===

# List available templates
obs-templates:
    @python3 scripts/obsidian_create.py list-templates

# List vault folders
obs-folders:
    @python3 scripts/obsidian_create.py list-folders

# Create file with template in specific folder
obs-create filename folder template:
    @python3 scripts/obsidian_create.py create "{{filename}}" --folder "{{folder}}" --template "{{template}}"

# Create quick note
obs-quick title folder:
    @python3 scripts/obsidian_create.py quick "{{title}}" --folder "{{folder}}"

# Verify file exists
obs-verify filepath:
    @python3 scripts/obsidian_create.py verify "{{filepath}}"

# Check vault accessibility
obs-check:
    @python3 scripts/obsidian_create.py check

# === Repo Management ===

# Verify all repos (if hub.sh exists)
verify-repos:
    @if [ -f scripts/hub.sh ]; then bash scripts/hub.sh verify-repos; else echo "hub.sh not found"; fi

# Create repo tracking template in vault
create-repo-template name:
    @python3 scripts/repo_bridge.py create-template "{{name}}"

# Link repo to vault documentation
link-repo path:
    @python3 scripts/repo_bridge.py link-repo "{{path}}"

# Log repo activity to daily note
log-repo-activity repo msg:
    @python3 scripts/repo_bridge.py log-activity "{{repo}}" "{{msg}}"

# === Code Quality ===

# Run shellcheck on all bash scripts
shellcheck:
    @echo "🔍 Running shellcheck on bash scripts..."
    @find scripts -name "*.sh" -type f -exec shellcheck {} \;

# Format Python code
format:
    @echo "🎨 Formatting Python code..."
    @black scripts/*.py 2>/dev/null || echo "Install black: pip install black"

# Lint Python code
lint:
    @echo "🔍 Linting Python code..."
    @pylint scripts/*.py 2>/dev/null || echo "Install pylint: pip install pylint"

# === Combined Workflows ===

# Morning routine: check everything
morning:
    @echo "☀️  Good Morning! Running checks..."
    @echo ""
    @just vault-stats
    @echo ""
    @just list
    @echo ""
    @just obs-tasks
    @echo ""
    @just check

# Complete security audit
audit:
    @echo "🔒 Security Audit"
    @echo "=================="
    @python3 scripts/describe-env.py check
    @echo ""
    @python3 scripts/describe-env.py validate .env.local 2>/dev/null || true
    @python3 scripts/describe-env.py validate .env.dev 2>/dev/null || true
    @python3 scripts/describe-env.py validate .env.prod 2>/dev/null || true

# Setup: install dependencies and create symlinks
setup:
    @echo "🚀 Setting up environment..."
    @chmod +x scripts/*.py scripts/*.sh
    @python3 scripts/bridge-vault.py link
    @echo "✓ Setup complete"

# Full verification of all systems
verify-all:
    @echo "✅ Full System Verification"
    @echo "============================"
    @echo ""
    @just check
    @echo ""
    @just verify-obsidian
    @echo ""
    @just shellcheck

# Clean generated files (careful!)
clean:
    @echo "🧹 Cleaning..."
    @rm -f .DS_Store
    @echo "✓ Cleaned"

# Show system status
status:
    @echo "📊 System Status"
    @echo "================"
    @echo ""
    @echo "Environments:"
    @just list
    @echo ""
    @echo "Vault:"
    @python3 scripts/bridge-vault.py info
    @echo ""
    @echo "Obsidian:"
    @obsidian version 2>/dev/null || echo "Obsidian CLI not available"

# === Deployment Tracking ===

# Create deployment log in vault
deploy-log version environment:
    @python3 scripts/deployment_tracker.py create "{{version}}" "{{environment}}"

# Log deployment to daily note
deploy-notify version environment:
    @python3 scripts/run-obsidian-cli.py log "🚀 Deployed {{version}} to {{environment}}"

# Complete deployment workflow
deploy-complete version environment:
    @just deploy-log "{{version}}" "{{environment}}"
    @just deploy-notify "{{version}}" "{{environment}}"

# Pre-deployment checklist
deploy-check:
    @echo "🔍 Pre-Deployment Checklist"
    @echo "============================"
    @just check
    @just shellcheck
    @echo ""
    @echo "✓ Ready for deployment"

# === Documentation ===

# Open main README
docs:
    @open README.md 2>/dev/null || cat README.md

# Open deployment runbook
docs-deploy:
    @open PATH_TO_PROD_RUNBOOK.md 2>/dev/null || cat PATH_TO_PROD_RUNBOOK.md

# Open Obsidian CLI guide
docs-obsidian:
    @open OBSIDIAN_CLI_GUIDE.md 2>/dev/null || cat OBSIDIAN_CLI_GUIDE.md

# Open bridge guide
docs-bridge:
    @open BRIDGE.md 2>/dev/null || cat BRIDGE.md

# Open security guide
docs-security:
    @open SECURITY.md 2>/dev/null || cat SECURITY.md
