# Command Orchestration Guide

Complete guide to all available command orchestration methods with comparisons and recommendations.

## 📊 Comparison Table

| Method | Command Example | Best For | Cross-Platform | Status |
|--------|----------------|----------|----------------|--------|
| **bash hub.sh** | `bash hub.sh verify-repos` | File/git orchestration | Only WSL/Git Bash | ✅ Installed |
| **justfile** ⭐ | `just verify` | Memorable command names | ✅ Yes | ✅ Installed |
| **Makefile** | `make verify` | Standard dev machines | ✅ Yes-ish | ✅ Installed |
| **Shell function** | `hub verify` | Daily commands (1-2) | Shell-dependent | ✅ Available |
| **Python script** | `python hub.py` | Parsing, data, API calls | ✅ Yes | ⚠️ Use repo_bridge.py |
| **Node script** | `node hub.mjs` | JS / Obsidian plugins | ✅ Yes | Not needed |
| **Compiled binary** | `hub verify` | Distribute, no deps | ✅ Yes | Not needed |

⭐ **Recommended: justfile** - Best balance of simplicity, power, and cross-platform support.

## 🚀 Quick Install

### All Methods in 2 Minutes

```bash
cd /Users/m1876041/Documents/MYHOME/CODE

# 1. Just (recommended) - already installed!
just --version  # v1.56.0

# 2. Make (standard on macOS)
make help

# 3. Bash script
./hub.sh help

# 4. Shell functions/aliases
source hub_aliases.sh
hub help
```

## 🎯 Detailed Setup by Method

### Method 1: Justfile (⭐ RECOMMENDED)

**Installation:**
```bash
# Already installed!
just --version  # v1.56.0
```

**Usage:**
```bash
just                 # List all commands
just check           # Run check
just morning         # Morning routine
just verify-repos    # Verify repositories
```

**Pros:**
- ✅ Clean, readable syntax
- ✅ Self-documenting (`just --list`)
- ✅ Tab completion
- ✅ Better error messages than Make
- ✅ Cross-platform (Windows, macOS, Linux)
- ✅ No weird Make quirks

**Cons:**
- ⚠️ Requires installation (but you have it!)

**Best for:**
- Daily development tasks
- Team environments
- Modern projects
- Cross-platform work

**Setup completion:**
```bash
# Zsh
echo 'eval "$(just --completions zsh)"' >> ~/.zshrc
source ~/.zshrc

# Bash
echo 'eval "$(just --completions bash)"' >> ~/.bashrc
source ~/.bashrc
```

**All 47 commands available:**
```bash
just check              just vault-stats
just list               just obs-tasks
just morning            just obs-log "message"
just verify-all         just link-repo .
just audit              just shellcheck
```

---

### Method 2: Makefile (Standard)

**Installation:**
```bash
# Already installed on macOS
make --version
```

**Usage:**
```bash
make help            # Show available targets
make check           # Run check
make morning         # Morning routine
make verify          # Full verification
make MSG="text" obs-log  # With arguments
```

**Pros:**
- ✅ Standard on most dev machines
- ✅ No installation needed
- ✅ Familiar to most developers
- ✅ Works everywhere

**Cons:**
- ⚠️ Weird syntax (tabs required, not spaces!)
- ⚠️ Poor error messages
- ⚠️ Confusing variable passing
- ⚠️ File-based (confuses with build systems)

**Best for:**
- CI/CD environments
- Legacy projects
- When you can't install just
- Build systems integration

---

### Method 3: Bash Script (hub.sh)

**Installation:**
```bash
# Already installed and executable
chmod +x hub.sh
```

**Usage:**
```bash
./hub.sh check           # Run check
./hub.sh morning         # Morning routine
./hub.sh verify-repos    # Verify repositories
./hub.sh obs-log "msg"   # Log message
bash hub.sh check        # Alternative syntax
```

**Pros:**
- ✅ Simple, no dependencies
- ✅ Easy to understand
- ✅ Git-friendly (track in repo)
- ✅ Portable (works in WSL, Git Bash)
- ✅ Colored output

**Cons:**
- ⚠️ Requires bash
- ⚠️ Need to type `./` or `bash`
- ⚠️ No tab completion (unless setup)
- ⚠️ Windows needs WSL/Git Bash

**Best for:**
- Git orchestration
- CI/CD scripts
- When you want no dependencies
- Sharing with others (everyone has bash)

---

### Method 4: Shell Functions/Aliases (Daily Use)

**Installation:**
```bash
# Add to ~/.zshrc or ~/.bashrc
source ~/Documents/MYHOME/CODE/hub_aliases.sh

# Or add auto-load:
echo 'source ~/Documents/MYHOME/CODE/hub_aliases.sh' >> ~/.zshrc
source ~/.zshrc
```

**Usage:**
```bash
hub check           # Via function
hub morning         # Morning routine
hub verify-repos    # Verify repos

# Quick aliases
morning             # Morning routine (most common!)
hcheck              # Quick check
htasks              # Daily tasks
log "message"       # Log to daily
vsearch "keyword"   # Search vault

# Just aliases
j                   # just
jm                  # just morning
jc                  # just check
```

**Pros:**
- ✅ Fastest to type (`morning` vs `just morning`)
- ✅ Available from any directory
- ✅ Tab completion included
- ✅ Perfect for 1-2 daily commands
- ✅ Customizable

**Cons:**
- ⚠️ Shell-dependent (zsh/bash)
- ⚠️ Need to source file
- ⚠️ Not available in new terminals (unless in .zshrc)
- ⚠️ Can't share easily

**Best for:**
- Commands you run 10+ times per day
- Personal workflow optimization
- Quick shortcuts
- When you're always in terminal

**Available commands:**
```bash
# Shell function
hub check            hub status           hub obs-tasks
hub list             hub vault-stats      hub obs-log
hub verify           hub morning          hub verify-repos

# Quick aliases
morning              htasks               log
hcheck               hdaily               vsearch
hlist                hlog                 link-repo
hvault               haudit

# Just shortcuts
j                    jl (just list)       jv (just verify-all)
jc (just check)      jm (just morning)    js (just status)
```

---

### Method 5: Python Scripts (Complex Operations)

**Already implemented in:**
- `scripts/repo_bridge.py` - Frontmatter parsing, date math, git API
- `scripts/obsidian_cli.py` - API calls, data structures
- `scripts/env_describe.py` - Complex validation logic

**Usage:**
```bash
python3 scripts/repo_bridge.py link-repo .
python3 scripts/obsidian_cli.py vault-stats
```

**When to use Python (vs bash):**
- ✅ Frontmatter parsing (YAML in markdown)
- ✅ Date math (calculating days, dates)
- ✅ API calls (REST APIs, git commands)
- ✅ Complex data structures (JSON, dicts, lists)
- ✅ String manipulation (regex, parsing)

**When to keep bash:**
- ✅ Simple file operations
- ✅ Command chaining
- ✅ System checks
- ✅ Orchestration (calling other tools)

---

### Method 6: Node Script (Not Implemented)

**Would use for:**
- Obsidian plugin development
- JavaScript-heavy workflows
- npm ecosystem integration

**Not needed because:**
- ❌ Python handles our API calls
- ❌ No JS in current workflow
- ❌ Adds dependency (node_modules)

---

### Method 7: Compiled Binary (Not Implemented)

**Would use for:**
- Distribution to end users
- Performance-critical operations
- No dependencies requirement

**Not needed because:**
- ❌ Team has Python/bash
- ❌ Scripts are fast enough
- ❌ Need to maintain code

---

## 🎯 Recommendation by Use Case

### Use Case: Daily Developer Workflow

**Best: Shell Functions + Justfile**

```bash
# Setup once
source ~/Documents/MYHOME/CODE/hub_aliases.sh

# Daily use
morning              # Start your day (alias)
htasks               # Check tasks (alias)
log "Fixed bug"      # Log work (alias)

# Less frequent
just create-local    # Create environment
just verify-all      # Full verification
just link-repo .     # Link repo
```

**Why:**
- Most common commands are quick aliases
- Just for everything else
- Best of both worlds

---

### Use Case: CI/CD Pipeline

**Best: Makefile or bash hub.sh**

```bash
# In .github/workflows/ci.yml
- run: make verify
- run: make audit

# Or
- run: bash hub.sh verify
- run: bash hub.sh audit
```

**Why:**
- Make is standard on CI runners
- Bash works everywhere
- No extra installation

---

### Use Case: Team Onboarding

**Best: Justfile**

```bash
# New team member
brew install just
just setup
just create-local
just morning
```

**Why:**
- Self-documenting (`just --list`)
- Clean syntax
- Easy to learn
- Modern tooling

---

### Use Case: Personal Workflow Optimization

**Best: Shell Functions**

```bash
# In ~/.zshrc
source ~/Documents/MYHOME/CODE/hub_aliases.sh

# Daily
morning
htasks
log "message"
```

**Why:**
- Fastest to type
- No prefix needed
- Muscle memory
- Always available

---

## 📦 Installation Status

### ✅ Installed and Ready

```bash
# Check status
just --version          # v1.56.0 ✓
make --version          # 3.81+ ✓
./hub.sh help           # ✓
python3 --version       # 3.x ✓
obsidian version        # 1.12.7 ✓
shellcheck --version    # (install with: brew install shellcheck)
```

### 🔧 Optional Setup

```bash
# 1. Shell functions (recommended for daily use)
echo 'source ~/Documents/MYHOME/CODE/hub_aliases.sh' >> ~/.zshrc
source ~/.zshrc

# 2. Just completion
echo 'eval "$(just --completions zsh)"' >> ~/.zshrc
source ~/.zshrc

# 3. Install shellcheck (for linting)
brew install shellcheck
```

---

## 🎨 Side-by-Side Comparison

### Same Command, Different Methods

**Check git safety:**
```bash
just check                    # ⭐ Recommended
make check                    # Standard
./hub.sh check                # Bash
hub check                     # Shell function (fastest!)
hcheck                        # Alias (even faster!)
python3 scripts/env_describe.py check  # Direct
```

**Morning routine:**
```bash
just morning                  # ⭐ Recommended
make morning                  # Standard
./hub.sh morning              # Bash
hub morning                   # Shell function
morning                       # Alias (fastest!) ⚡
```

**Log to daily note:**
```bash
just obs-log "message"        # ⭐ Recommended
make MSG="message" obs-log    # Standard (awkward!)
./hub.sh obs-log "message"    # Bash
hub obs-log "message"         # Shell function
log "message"                 # Alias (fastest!) ⚡
python3 scripts/obsidian_cli.py log "message"  # Direct
```

---

## 💡 Pro Tips

### Tip 1: Combine Methods

```bash
# Use just for most things
just check
just verify-all

# Use aliases for daily tasks
morning
htasks
log "message"
```

### Tip 2: Choose by Frequency

- **10+ times/day** → Shell alias (`morning`, `log`)
- **1-5 times/day** → Just command (`just check`)
- **Weekly** → Direct script (`python3 scripts/...`)

### Tip 3: Team vs Personal

**Team project:**
```bash
# Use justfile (everyone has same commands)
just setup
just verify
```

**Personal workflow:**
```bash
# Add shell functions for your favorites
morning
htasks
log
```

### Tip 4: Tab Completion

```bash
# Just - shows all commands
just <TAB>

# Hub function - shows subcommands
hub <TAB>

# Make - shows targets
make <TAB>
```

---

## 🚀 Quick Start

### For New Users

```bash
# 1. Install just (if not installed)
brew install just

# 2. Use just for everything
just --list         # See all commands
just morning        # Run morning routine
just check          # Check safety

# 3. Optional: Add daily aliases
source hub_aliases.sh
morning             # Use alias
```

### For Power Users

```bash
# 1. Setup shell functions
echo 'source ~/Documents/MYHOME/CODE/hub_aliases.sh' >> ~/.zshrc
source ~/.zshrc

# 2. Use aliases for frequent tasks
morning             # Every day
htasks              # Multiple times
log "msg"           # After each task

# 3. Use just for everything else
just verify-all     # Weekly
just link-repo .    # When needed
```

### For CI/CD

```bash
# Use bash or make
bash hub.sh verify
bash hub.sh audit

# Or
make verify
make audit
```

---

## 📊 Recommendation Summary

| Scenario | Use This | Why |
|----------|----------|-----|
| **Daily development** | Just + Aliases | Best of both worlds |
| **Team project** | Justfile | Consistent, modern |
| **Personal workflow** | Shell functions | Fastest to type |
| **CI/CD** | Makefile/bash | Standard, no install |
| **Git orchestration** | hub.sh | Simple, portable |
| **Complex operations** | Python scripts | Already implemented |

**Winner: Justfile (just) for most use cases** ⭐

---

## 📝 All Commands Available

Run any of these to see available commands:
```bash
just --list
make help
./hub.sh help
hub help
```

**Total commands:** 47+ across all methods

**Most important:**
- `just morning` or `morning` - Daily routine
- `just check` or `hcheck` - Git safety
- `just verify-all` - Full verification
- `just obs-log` or `log` - Log to daily

---

## ✅ Next Steps

1. **Try justfile** (recommended):
   ```bash
   just morning
   ```

2. **Add shell aliases** (for daily commands):
   ```bash
   source hub_aliases.sh
   morning
   ```

3. **Pick your favorite** and stick with it!

**Enjoy your new orchestration system!** 🚀
