# Shell Aliases Quick Reference

Your custom shell shortcuts for faster workflows.

## 🐍 Python Shortcuts

| Alias | Command | Usage |
|-------|---------|-------|
| `py` | `python3` | `py script.py` |

**Example:**
```bash
py --version                    # Python 3.14.6
py scripts/add_credentials.py   # Shorter!
```

---

## 📝 Obsidian CLI Shortcuts

### Basic Commands

| Alias | Command | Description |
|-------|---------|-------------|
| `obs` | `obsidian vault="Jarrel Knowledge Hub"` | Base Obsidian command |
| `obsvault` | `obsidian` | Direct Obsidian CLI access |

**Examples:**
```bash
obs files                       # List all files
obs search "keyword"            # Search vault
obsvault version                # Check version
```

### Vault Operations

| Alias | Full Command | Description |
|-------|--------------|-------------|
| `obs-stats` | `py ~/Documents/MYHOME/CODE/scripts/run-obsidian-cli.py vault-stats` | Show vault statistics |
| `obs-daily` | `obs daily` | Open today's daily note |
| `obs-tasks` | `py ~/Documents/MYHOME/CODE/scripts/run-obsidian-cli.py tasks --daily` | List tasks from daily note |
| `obs-log` | `py ~/Documents/MYHOME/CODE/scripts/run-obsidian-cli.py log` | Log message to daily note |

**Examples:**
```bash
obs-stats                       # Show vault stats
obs-daily                       # Open daily note
obs-tasks                       # List today's tasks
obs-log "Deployed v2.0"         # Log to daily note
```

---

## 🌅 Combined Workflows

| Alias | Full Command | Description |
|-------|--------------|-------------|
| `morning` | `obs-stats && py ~/Documents/MYHOME/CODE/scripts/setup-env.py list && obs-tasks` | Morning routine: stats + env list + tasks |

**Example:**
```bash
morning
```

**Output:**
```
📊 Vault Statistics: Jarrel Knowledge Hub
  files:   14
  folders: 27
  tasks:   47

🌍 Environments:
  ✓ .env.local
  ✓ .env.dev

📋 Today's Tasks:
  [ ] Deploy to production
  [ ] Review PR #42
```

---

## 📍 Where Are These Defined?

All aliases are in `~/.zshrc`:

```bash
# View your aliases
cat ~/.zshrc | grep alias

# Edit aliases
code ~/.zshrc
# or
vim ~/.zshrc

# Reload after editing
source ~/.zshrc
```

---

## 🚀 Quick Commands Cheat Sheet

### Python
```bash
py script.py                    # Run script
py -m venv .venv                # Create venv
py -c "print('hello')"          # One-liner
```

### Obsidian Vault
```bash
obs files                       # List files
obs search "query"              # Search
obs-stats                       # Vault stats
obs-daily                       # Open daily note
```

### Workflows
```bash
morning                         # Morning routine
obs-log "message"               # Quick log
obs-tasks                       # Check tasks
```

---

## 🎯 Common Use Cases

### Morning Startup
```bash
morning                         # Get overview
obs-daily                       # Open daily note
```

### During Work
```bash
obs-log "Fixed bug #123"        # Log activity
obs-tasks                       # Check remaining tasks
```

### Search & Navigate
```bash
obs search "deployment"         # Find deployment notes
obs files                       # Browse vault
```

### Environment Management
```bash
py scripts/manage-env.py list   # List env vars
py scripts/add_credentials.py   # Add credentials
just check                      # Run checks
```

---

## 📝 Adding More Aliases

Edit `~/.zshrc` and add:

```bash
alias myalias='command here'
```

Then reload:
```bash
source ~/.zshrc
```

---

## ✅ Current Setup

**Location:** `~/.zshrc`

**Aliases installed:**
- ✅ `py` → `python3`
- ✅ `obsvault` → `obsidian`
- ✅ `obs` → `obsidian vault="Jarrel Knowledge Hub"`
- ✅ `obs-stats` → Vault statistics
- ✅ `obs-daily` → Open daily note
- ✅ `obs-tasks` → List tasks
- ✅ `obs-log` → Log message
- ✅ `morning` → Morning routine

**Status:** All working! 🎉

---

## 🔗 Related Files

- **Shell config:** `~/.zshrc`
- **Obsidian CLI:** `~/Documents/MYHOME/CODE/scripts/run-obsidian-cli.py`
- **Environment scripts:** `~/Documents/MYHOME/CODE/scripts/`
- **Justfile:** `~/Documents/MYHOME/CODE/justfile`

---

**Last updated:** 2026-07-15
