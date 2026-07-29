# Hub Shell Functions and Aliases
# Source this file in your ~/.zshrc or ~/.bashrc:
#   source ~/Documents/MYHOME/CODE/hub_aliases.sh
#
# Or add this line to auto-load:
#   [ -f ~/Documents/MYHOME/CODE/hub_aliases.sh ] && source ~/Documents/MYHOME/CODE/hub_aliases.sh

# Hub base directory
export HUB_DIR="${HUB_DIR:-$HOME/Documents/MYHOME/CODE}"

# === Shell Functions (Recommended for daily use) ===

hub() {
    local cmd="$1"
    shift
    
    case "$cmd" in
        check)
            cd "$HUB_DIR" && python3 scripts/describe-env.py check
            ;;
        list)
            cd "$HUB_DIR" && python3 scripts/setup-env.py list
            ;;
        verify)
            cd "$HUB_DIR" && bash scripts/hub.sh verify
            ;;
        verify-repos)
            cd "$HUB_DIR" && bash scripts/hub.sh verify-repos
            ;;
        morning)
            cd "$HUB_DIR" && bash scripts/hub.sh morning
            ;;
        audit)
            cd "$HUB_DIR" && bash scripts/hub.sh audit
            ;;
        status)
            cd "$HUB_DIR" && bash scripts/hub.sh status
            ;;
        vault-stats)
            cd "$HUB_DIR" && python3 scripts/bridge-vault.py obs-stats
            ;;
        obs-tasks)
            cd "$HUB_DIR" && python3 scripts/run-obsidian-cli.py tasks --daily --status todo
            ;;
        obs-log)
            cd "$HUB_DIR" && python3 scripts/run-obsidian-cli.py log "$*"
            ;;
        help|--help|-h)
            echo "Hub commands:"
            echo "  hub check        - Check git safety"
            echo "  hub list         - List environments"
            echo "  hub verify       - Full verification"
            echo "  hub verify-repos - Verify repositories"
            echo "  hub morning      - Morning routine"
            echo "  hub audit        - Security audit"
            echo "  hub status       - System status"
            echo "  hub vault-stats  - Vault statistics"
            echo "  hub obs-tasks    - Daily tasks"
            echo "  hub obs-log MSG  - Log to daily note"
            ;;
        *)
            echo "Unknown command: $cmd"
            echo "Run 'hub help' for available commands"
            return 1
            ;;
    esac
}

# === Quick Aliases (For commands you run daily) ===

# Environment checks
alias hcheck='cd $HUB_DIR && python3 scripts/describe-env.py check'
alias hlist='cd $HUB_DIR && python3 scripts/setup-env.py list'
alias hstatus='cd $HUB_DIR && bash scripts/hub.sh status'

# Morning routine (use this daily!)
alias morning='cd $HUB_DIR && bash scripts/hub.sh morning'

# Vault operations
alias hvault='cd $HUB_DIR && python3 scripts/bridge-vault.py obs-stats'
alias hsearch='cd $HUB_DIR && python3 scripts/bridge-vault.py search'

# Obsidian operations
alias htasks='cd $HUB_DIR && python3 scripts/run-obsidian-cli.py tasks --daily --status todo'
alias hlog='cd $HUB_DIR && python3 scripts/run-obsidian-cli.py log'
alias hdaily='cd $HUB_DIR && python3 scripts/run-obsidian-cli.py daily'

# Verification
alias hverify='cd $HUB_DIR && bash scripts/hub.sh verify'
alias haudit='cd $HUB_DIR && bash scripts/hub.sh audit'

# === Just aliases (if you prefer just) ===

alias j='just'
alias jc='just check'
alias jl='just list'
alias jm='just morning'
alias jv='just verify-all'
alias js='just status'

# === Completion (Bash) ===
if [ -n "$BASH_VERSION" ]; then
    _hub_completion() {
        local cur="${COMP_WORDS[COMP_CWORD]}"
        local commands="check list verify verify-repos morning audit status vault-stats obs-tasks obs-log help"
        COMPREPLY=($(compgen -W "$commands" -- "$cur"))
    }
    complete -F _hub_completion hub
fi

# === Completion (Zsh) ===
if [ -n "$ZSH_VERSION" ] && command -v compdef >/dev/null 2>&1; then
    _hub_completion() {
        local -a commands
        commands=(
            'check:Check git safety'
            'list:List environments'
            'verify:Full verification'
            'verify-repos:Verify repositories'
            'morning:Morning routine'
            'audit:Security audit'
            'status:System status'
            'vault-stats:Vault statistics'
            'obs-tasks:Daily tasks'
            'obs-log:Log to daily note'
            'help:Show help'
        )
        _describe 'hub commands' commands
    }
    compdef _hub_completion hub
fi

# === Helper Functions ===

# Quick environment check
envcheck() {
    cd "$HUB_DIR"
    python3 scripts/describe-env.py validate "${1:-.env.local}"
}

# Quick log to daily note
log() {
    cd "$HUB_DIR"
    python3 scripts/run-obsidian-cli.py log "$*"
}

# Search vault from anywhere
vsearch() {
    cd "$HUB_DIR"
    python3 scripts/bridge-vault.py search "$*"
}

# Link current repo to vault
link-repo() {
    local repo_path="${1:-.}"
    cd "$HUB_DIR"
    python3 scripts/bridge-repo.py link-repo "$repo_path"
}

# Show installation status
hub-status() {
    echo "Hub Installation Status"
    echo "======================"
    echo ""
    
    echo -n "Hub directory: "
    if [ -d "$HUB_DIR" ]; then
        echo "✓ $HUB_DIR"
    else
        echo "✗ Not found"
    fi
    
    echo -n "Just: "
    if command -v just &> /dev/null; then
        echo "✓ $(just --version)"
    else
        echo "✗ Not installed"
    fi
    
    echo -n "Obsidian CLI: "
    if command -v obsidian &> /dev/null; then
        echo "✓ $(obsidian version)"
    else
        echo "✗ Not installed"
    fi
    
    echo -n "Shellcheck: "
    if command -v shellcheck &> /dev/null; then
        echo "✓ $(shellcheck --version | head -1)"
    else
        echo "✗ Not installed"
    fi
    
    echo ""
    echo "Available commands: hub, morning, hcheck, htasks, log, vsearch"
}

# Print welcome message
#echo "✓ Hub aliases loaded. Type 'hub help' or 'hub-status' for info."
