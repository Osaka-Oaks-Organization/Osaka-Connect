#!/bin/bash
# Hub orchestration script
# Usage: bash hub.sh <command>
# or: ./hub.sh <command>

set -euo pipefail

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Script lives in scripts/; hub root is parent directory
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
HUB_DIR="$( cd "$SCRIPT_DIR/.." && pwd )"
cd "$HUB_DIR"

# Help message
show_help() {
    echo ""
    echo "Hub Orchestration Script"
    echo "======================="
    echo ""
    echo "Usage: $0 <command> [args]"
    echo ""
    echo "Commands:"
    echo "  check              Check git safety and validate"
    echo "  list               List all environments"
    echo "  verify             Full system verification"
    echo "  verify-repos       Verify all repositories"
    echo "  morning            Morning routine"
    echo "  audit              Security audit"
    echo "  setup              Initial setup"
    echo "  status             Show system status"
    echo "  vault-stats        Vault statistics"
    echo "  obs-tasks          Daily tasks"
    echo "  obs-log <msg>      Log to daily note"
    echo "  shellcheck         Lint bash scripts"
    echo ""
    echo "Examples:"
    echo "  $0 check"
    echo "  $0 morning"
    echo "  $0 obs-log 'Started work on feature X'"
    echo ""
}

# Check git safety
cmd_check() {
    echo -e "${BLUE}🔒 Checking Git Safety...${NC}"
    python3 scripts/describe-env.py check
    echo ""
    python3 scripts/setup-env.py validate
}

# List environments
cmd_list() {
    python3 scripts/setup-env.py list
}

# Full verification
cmd_verify() {
    echo -e "${BLUE}✅ Running Full Verification...${NC}"
    echo ""
    cmd_check
    echo ""
    bash scripts/obsidian_verify.sh
    echo ""
    cmd_shellcheck
}

# Verify repositories
cmd_verify_repos() {
    echo -e "${BLUE}📦 Verifying Repositories...${NC}"
    echo ""
    
    # List tracked repos
    python3 scripts/bridge-repo.py list
    
    # Check if CODE is a git repo
    if [ -d .git ]; then
        echo "CODE repository:"
        git status --short
        echo ""
    fi
}

# Morning routine
cmd_morning() {
    echo -e "${YELLOW}☀️  Good Morning! Running checks...${NC}"
    echo ""
    
    echo -e "${BLUE}Vault Statistics:${NC}"
    python3 scripts/bridge-vault.py obs-stats
    
    echo ""
    echo -e "${BLUE}Environments:${NC}"
    python3 scripts/setup-env.py list
    
    echo ""
    echo -e "${BLUE}Daily Tasks:${NC}"
    python3 scripts/run-obsidian-cli.py tasks --daily --status todo
    
    echo ""
    echo -e "${BLUE}Safety Check:${NC}"
    python3 scripts/describe-env.py check
}

# Security audit
cmd_audit() {
    echo -e "${RED}🔒 Security Audit${NC}"
    echo "=================="
    python3 scripts/describe-env.py check
    echo ""
    
    for env in .env.local .env.dev .env.prod; do
        if [ -f "$env" ]; then
            echo "Validating $env..."
            python3 scripts/describe-env.py validate "$env" || true
            echo ""
        fi
    done
}

# Setup
cmd_setup() {
    echo -e "${GREEN}🚀 Setting up environment...${NC}"
    chmod +x scripts/*.py scripts/*.sh
    python3 scripts/bridge-vault.py link
    echo -e "${GREEN}✓ Setup complete${NC}"
}

# Status
cmd_status() {
    echo -e "${BLUE}📊 System Status${NC}"
    echo "================"
    echo ""
    echo "Environments:"
    python3 scripts/setup-env.py list
    echo ""
    echo "Vault:"
    python3 scripts/bridge-vault.py info
    echo ""
    echo "Obsidian:"
    obsidian version 2>/dev/null || echo "Obsidian CLI not available"
}

# Vault stats
cmd_vault_stats() {
    python3 scripts/bridge-vault.py obs-stats
}

# Obsidian tasks
cmd_obs_tasks() {
    python3 scripts/run-obsidian-cli.py tasks --daily --status todo
}

# Obsidian log
cmd_obs_log() {
    if [ $# -eq 0 ]; then
        echo "Error: Message required"
        echo "Usage: $0 obs-log 'your message'"
        exit 1
    fi
    python3 scripts/run-obsidian-cli.py log "$1"
}

# Shellcheck
cmd_shellcheck() {
    echo -e "${BLUE}🔍 Running shellcheck on bash scripts...${NC}"
    find scripts -name "*.sh" -type f -exec shellcheck {} \;
    echo -e "${GREEN}✓ Shellcheck complete${NC}"
}

# Main command dispatcher
case "${1:-help}" in
    check)
        cmd_check
        ;;
    list)
        cmd_list
        ;;
    verify)
        cmd_verify
        ;;
    verify-repos)
        cmd_verify_repos
        ;;
    morning)
        cmd_morning
        ;;
    audit)
        cmd_audit
        ;;
    setup)
        cmd_setup
        ;;
    status)
        cmd_status
        ;;
    vault-stats)
        cmd_vault_stats
        ;;
    obs-tasks)
        cmd_obs_tasks
        ;;
    obs-log)
        shift
        cmd_obs_log "$@"
        ;;
    shellcheck)
        cmd_shellcheck
        ;;
    help|--help|-h)
        show_help
        ;;
    *)
        echo "Error: Unknown command '$1'"
        show_help
        exit 1
        ;;
esac
