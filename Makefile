# Makefile - Alternative to justfile
# Usage: make <target>
# Standard on most dev machines

.PHONY: help check list verify morning audit setup status

# Default target - show help
help:
	@echo "Available targets:"
	@echo "  make check        - Check git safety and validate"
	@echo "  make list         - List all environments"
	@echo "  make verify       - Full system verification"
	@echo "  make morning      - Morning routine"
	@echo "  make audit        - Security audit"
	@echo "  make setup        - Initial setup"
	@echo "  make status       - Show system status"
	@echo "  make vault-stats  - Vault statistics"
	@echo "  make obs-tasks    - Daily tasks"
	@echo "  make shellcheck   - Lint bash scripts"

# Environment Management
check:
	@echo "🔒 Checking Git Safety..."
	@python3 scripts/env_describe.py check
	@echo ""
	@python3 scripts/env_setup.py validate

list:
	@python3 scripts/env_setup.py list

# Verification
verify: check
	@echo ""
	@echo "✅ Running Full Verification..."
	@bash scripts/obsidian_verify.sh
	@echo ""
	@find scripts -name "*.sh" -type f -exec shellcheck {} \;

# Workflows
morning:
	@echo "☀️  Good Morning! Running checks..."
	@echo ""
	@python3 scripts/vault_bridge.py obs-stats
	@echo ""
	@python3 scripts/env_setup.py list
	@echo ""
	@python3 scripts/obsidian_cli.py tasks --daily --status todo
	@echo ""
	@python3 scripts/env_describe.py check

audit:
	@echo "🔒 Security Audit"
	@echo "=================="
	@python3 scripts/env_describe.py check
	@echo ""
	@python3 scripts/env_describe.py validate .env.local 2>/dev/null || true
	@python3 scripts/env_describe.py validate .env.dev 2>/dev/null || true
	@python3 scripts/env_describe.py validate .env.prod 2>/dev/null || true

# Setup
setup:
	@echo "🚀 Setting up environment..."
	@chmod +x scripts/*.py scripts/*.sh
	@python3 scripts/vault_bridge.py link
	@echo "✓ Setup complete"

# Status
status:
	@echo "📊 System Status"
	@echo "================"
	@echo ""
	@echo "Environments:"
	@python3 scripts/env_setup.py list
	@echo ""
	@echo "Vault:"
	@python3 scripts/vault_bridge.py info

# Vault
vault-stats:
	@python3 scripts/vault_bridge.py obs-stats

# Obsidian
obs-tasks:
	@python3 scripts/obsidian_cli.py tasks --daily --status todo

obs-log:
	@python3 scripts/obsidian_cli.py log "$(MSG)"

# Code Quality
shellcheck:
	@echo "🔍 Running shellcheck on bash scripts..."
	@find scripts -name "*.sh" -type f -exec shellcheck {} \;
