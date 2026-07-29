# Justfile Guide - Modern Task Runner

Complete guide for using `just` instead of bash scripts for cleaner, more maintainable task running.

## 🚀 Why Justfile?

**Benefits over bash scripts:**
- ✅ Cleaner syntax than Makefiles
- ✅ Better error messages
- ✅ Tab completion support
- ✅ Built-in command listing
- ✅ Easy to read and maintain
- ✅ Cross-platform (works everywhere)

**Example:**
```bash
# Old way
bash scripts/hub.sh verify-repos

# New way (cleaner!)
just verify-repos
```

## 📦 Installation

### macOS
```bash
brew install just
```

### Linux
```bash
# Ubuntu/Debian
curl --proto '=https' --tlsv1.2 -sSf https://just.systems/install.sh | bash -s -- --to /usr/local/bin

# Arch
pacman -S just

# Cargo
cargo install just
```

### Verify Installation
```bash
just --version
```

## 🎯 Quick Start

### List All Available Commands
```bash
just
# or
just --list
```

### Run a Command
```bash
just check              # Check git safety
just vault-stats        # Show vault statistics
just morning            # Morning routine
```

### Get Help
```bash
just --help
```

## 📋 Available Commands

### Environment Management

```bash
just check              # Check git safety and validate
just list               # List all environments
just create-local       # Create local environment (interactive)
just create-dev         # Create dev environment
just create-prod        # Create prod environment
just describe FILE      # Describe variables in FILE
just validate FILE      # Validate FILE
just explain VAR        # Explain variable VAR
```

### Vault Integration

```bash
just vault-info         # Show vault structure
just vault-templates    # List vault templates
just vault-scripts      # List vault scripts
just vault-link         # Create symlinks to vault
just vault-search QUERY # Search vault content
just vault-stats        # Get vault stats via Obsidian CLI
```

### Obsidian CLI

```bash
just verify-obsidian    # Verify Obsidian CLI works
just obs-stats          # Show vault statistics
just obs-tasks          # List tasks from daily note
just obs-daily          # Open daily note
just obs-log MSG        # Log message to daily note
just obs-search QUERY   # Search Obsidian vault
```

### Repository Management

```bash
just verify-repos               # Verify all repos
just create-repo-template NAME  # Create tracking template
just link-repo PATH             # Link repo to vault
just log-repo-activity REPO MSG # Log repo activity
```

### Code Quality

```bash
just shellcheck         # Run shellcheck on bash scripts
just format             # Format Python code with black
just lint               # Lint Python code with pylint
```

### Combined Workflows

```bash
just morning            # Morning routine (stats + checks + tasks)
just audit              # Complete security audit
just setup              # One-time setup
just verify-all         # Full system verification
just status             # Show system status
```

### Documentation

```bash
just docs               # Open main README
just docs-obsidian      # Open Obsidian CLI guide
just docs-bridge        # Open bridge guide
just docs-security      # Open security guide
```

## 🔧 Setup PATH and Aliases

### Option 1: Add Just to PATH (Already Done)

Just is typically installed to a directory already in PATH:
- macOS Homebrew: `/opt/homebrew/bin/just`
- Linux: `/usr/local/bin/just`

Verify with:
```bash
which just
```

### Option 2: Create Shell Aliases

Add to your `~/.zshrc` or `~/.bashrc`:

```bash
# === Just Command Aliases ===

# Quick commands
alias jc='just check'
alias jl='just list'
alias js='just status'

# Morning routine
alias morning='just morning'

# Vault operations
alias jv='just vault-stats'
alias jvs='just vault-search'

# Obsidian operations
alias jo='just obs-stats'
alias jt='just obs-tasks'
alias jlog='just obs-log'

# Development
alias jsh='just shellcheck'
alias jf='just format'

# Help
alias jh='just --list'
```

Then reload:
```bash
source ~/.zshrc  # or ~/.bashrc
```

Usage after aliases:
```bash
morning         # Run morning routine
jc              # Check safety
jv              # Vault stats
jlog "message"  # Log to daily note
```

### Option 3: Fish Shell Aliases

Add to `~/.config/fish/config.fish`:

```fish
# Just command aliases
alias jc='just check'
alias jl='just list'
alias js='just status'
alias morning='just morning'
alias jv='just vault-stats'
alias jo='just obs-stats'
alias jt='just obs-tasks'
```

## 🎨 Tab Completion

### Zsh Completion

Add to `~/.zshrc`:
```bash
# Just completion
eval "$(just --completions zsh)"
```

### Bash Completion

Add to `~/.bashrc`:
```bash
# Just completion
eval "$(just --completions bash)"
```

### Fish Completion

Add to `~/.config/fish/config.fish`:
```fish
# Just completion
just --completions fish | source
```

Then restart your shell and try:
```bash
just <TAB>  # Shows all available commands
```

## 💡 Usage Examples

### Example 1: Morning Routine

```bash
# Old way - multiple commands
python3 scripts/vault_bridge.py obs-stats
python3 scripts/env_setup.py list
python3 scripts/obsidian_cli.py tasks --daily
python3 scripts/env_describe.py check

# New way - one command!
just morning
```

### Example 2: Environment Setup

```bash
# Check safety first
just check

# Create local environment
just create-local

# Validate it
just validate .env.local

# Describe variables
just describe .env.local
```

### Example 3: Repo Tracking

```bash
# Link current repo to vault
just link-repo .

# Log activity
just log-repo-activity "CODE" "Added justfile support"

# Verify all repos
just verify-repos
```

### Example 4: Daily Development

```bash
# Morning: Check everything
just morning

# During day: Log activities
just obs-log "Fixed authentication bug"
just obs-log "Updated production config"

# Search for reference
just vault-search "deployment"

# Evening: Status check
just status
```

### Example 5: Security Audit

```bash
# Run complete audit
just audit

# Or step by step
just check
just validate .env.local
just validate .env.dev
just validate .env.prod
just shellcheck
```

## 🔀 Converting Bash Scripts to Just

### When to Convert to Python

Only convert bash scripts to Python when they need:

1. **Frontmatter parsing**
   ```python
   # YAML frontmatter in markdown files
   frontmatter = parse_yaml(content)
   ```

2. **Date math**
   ```python
   from datetime import datetime, timedelta
   next_week = datetime.now() + timedelta(days=7)
   ```

3. **API calls**
   ```python
   import requests
   response = requests.get('https://api.example.com')
   ```

4. **Complex data structures**
   ```python
   repos = {
       'name': 'repo1',
       'commits': 150,
       'last_update': datetime.now()
   }
   ```

### Keep as Bash When

Scripts that do simple tasks:
- File operations (`cp`, `mv`, `rm`)
- Running other commands
- Simple string manipulation
- System checks

**Example: Stay in bash**
```bash
#!/bin/bash
# Simple verification script
for file in *.sh; do
    shellcheck "$file"
done
```

**Example: Move to Python**
```python
#!/usr/bin/env python3
# Parse frontmatter and update dates
import yaml
from datetime import datetime

def update_note(path):
    with open(path, 'r') as f:
        content = f.read()
    
    # Parse frontmatter
    frontmatter = yaml.safe_load(content)
    frontmatter['updated'] = datetime.now().isoformat()
    
    # Write back
    ...
```

## 🛠️ Maintaining Your Justfile

### Adding New Commands

Edit `justfile` and add:

```makefile
# Description of what this does
command-name arg1 arg2:
    @echo "Running command..."
    @python3 scripts/your_script.py {{arg1}} {{arg2}}
```

### Command Naming Conventions

- Use kebab-case: `verify-repos` not `verify_repos`
- Be descriptive: `create-local` not just `create`
- Group related commands with prefixes:
  - `vault-*` for vault operations
  - `obs-*` for Obsidian CLI
  - `repo-*` for repository management

### Best Practices

1. **Always use `@` for cleaner output**
   ```makefile
   # Bad - shows command
   check:
       python3 scripts/check.py
   
   # Good - only shows output
   check:
       @python3 scripts/check.py
   ```

2. **Add descriptions**
   ```makefile
   # Check git safety and validate environments
   check:
       @python3 scripts/check.py
   ```

3. **Use parameters**
   ```makefile
   # With parameter
   validate file:
       @python3 scripts/validate.py {{file}}
   
   # Usage: just validate .env.local
   ```

4. **Group related commands**
   ```makefile
   # === Environment Management ===
   check:
       ...
   validate:
       ...
   
   # === Vault Integration ===
   vault-info:
       ...
   ```

## 🎓 Advanced Features

### Default Arguments

```makefile
# Optional argument with default
greet name="World":
    @echo "Hello, {{name}}!"

# Usage:
# just greet          → Hello, World!
# just greet Alice    → Hello, Alice!
```

### Conditional Logic

```makefile
check:
    @if [ -f .env ]; then \
        echo "✓ .env exists"; \
    else \
        echo "✗ .env missing"; \
    fi
```

### Dependencies

```makefile
# Run setup before check
check: setup
    @python3 scripts/check.py

setup:
    @python3 scripts/setup.py
```

### Multi-line Commands

```makefile
audit:
    @python3 scripts/audit.py
    @python3 scripts/validate.py .env.local
    @python3 scripts/validate.py .env.prod
    @echo "✓ Audit complete"
```

## 📊 Comparison: Bash vs Just

### Before (Bash Script)

```bash
#!/bin/bash
# scripts/hub.sh

case "$1" in
    verify-repos)
        for repo in repos/*; do
            cd "$repo" && git status
        done
        ;;
    check)
        python3 scripts/check.py
        ;;
    *)
        echo "Usage: $0 {verify-repos|check}"
        exit 1
        ;;
esac
```

**Issues:**
- Verbose case statement
- Poor error handling
- No parameter validation
- Hard to discover commands

### After (Justfile)

```makefile
# Verify all repositories
verify-repos:
    @for repo in repos/*; do cd "$repo" && git status; done

# Check git safety
check:
    @python3 scripts/check.py
```

**Benefits:**
- Self-documenting
- `just --list` shows commands
- Better error messages
- Cleaner syntax

## 🆘 Troubleshooting

### "just: command not found"

Install just:
```bash
brew install just  # macOS
```

Or add to PATH:
```bash
export PATH="$PATH:$HOME/.cargo/bin"
```

### "justfile not found"

Make sure you're in the project directory:
```bash
cd /Users/m1876041/Documents/MYHOME/CODE
just --list
```

### Command Fails Silently

Remove `@` to see the actual command:
```makefile
# Debug version
check:
    python3 scripts/check.py  # Will show command
```

### Tab Completion Not Working

Reload shell after adding completion:
```bash
source ~/.zshrc
```

Or restart terminal.

## 🎯 Quick Reference

| Old Command | New Command | Description |
|-------------|-------------|-------------|
| `bash scripts/hub.sh verify-repos` | `just verify-repos` | Verify repos |
| `python3 scripts/env_describe.py check` | `just check` | Safety check |
| `python3 scripts/vault_bridge.py obs-stats` | `just vault-stats` | Vault stats |
| `python3 scripts/obsidian_cli.py tasks --daily` | `just obs-tasks` | Daily tasks |
| Multiple commands | `just morning` | Morning routine |

## 📝 Summary

**Setup:**
```bash
# Install
brew install just

# Add aliases (optional)
echo 'alias jc="just check"' >> ~/.zshrc
echo 'alias morning="just morning"' >> ~/.zshrc

# Enable completion
echo 'eval "$(just --completions zsh)"' >> ~/.zshrc

# Reload
source ~/.zshrc
```

**Daily Use:**
```bash
just morning        # Start day
just obs-log "msg"  # Log activity
just vault-search   # Search vault
just check          # Verify safety
```

**Benefits:**
- ✅ Cleaner than bash scripts
- ✅ Self-documenting
- ✅ Tab completion
- ✅ Better error messages
- ✅ Easy to maintain

Now use `just` instead of bash scripts for a better development experience!
