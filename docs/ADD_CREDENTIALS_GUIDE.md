# Interactive Credentials Manager

Quick guide for adding API keys, SSH keys, and access tokens to your environment.

## 🚀 Quick Start

```bash
# Run the interactive script
just add-credentials

# Or directly
python3 scripts/add_credentials.py
```

## 📋 What It Does

Interactive prompts guide you through:
1. **Select credential type** - API key, SSH key, access token, or generic secret
2. **Select environment** - .env, .env.local, .env.dev, or .env.prod
3. **Enter variable name** - Auto-suggests naming conventions
4. **Enter value** - Hidden input for security
5. **Confirm and save** - Adds with timestamp tracking
6. **Log to Obsidian** - Automatically logs the addition

## 🔑 Credential Types

### 1. API Key 🔑
For service API keys:
- `OPENAI_API_KEY`
- `CLAUDE_API_KEY`
- `GITHUB_API_KEY`
- `OSAKA_CLAUDE_API_KEY`

**Auto-suffix:** `_API_KEY`

### 2. SSH Key 🔐
For SSH keys and passphrases:
- `DEPLOY_SSH_KEY`
- `GITHUB_SSH_KEY`
- `SERVER_SSH_KEY`

**Features:**
- Enter directly (hidden input)
- Or read from file

**Auto-suffix:** `_SSH_KEY`

### 3. Access Token 🎫
For OAuth and personal access tokens:
- `GITHUB_TOKEN`
- `GITLAB_TOKEN`
- `OAUTH_TOKEN`
- `GITLAB_PERSONAL_TOKEN`

**Auto-suffix:** `_TOKEN`

### 4. Generic Secret 🔒
For any other secrets:
- `DATABASE_PASSWORD`
- `WEBHOOK_SECRET`
- `SIGNING_KEY`
- `ENCRYPTION_KEY`

**Auto-suffix:** `_SECRET`

## 🎯 Example Workflow

### Add Claude API Key

```
$ just add-credentials

============================================================
🔐 Interactive Credentials Manager
============================================================

Select credential type:

  1) 🔑 API Key       - Service API keys (Claude, OpenAI, etc.)
  2) 🔐 SSH Key      - SSH private key or passphrase
  3) 🎫 Access Token - OAuth tokens, PAT, etc.
  4) 🔒 Generic Secret - Any other secret value
  5) ❌ Exit

Enter choice (1-5): 1

Select environment:

  1) ✓ .env (default)
  2) ✓ .env.local (local)

Select environment (1-2): 2

Variable Name

Examples for 🔑 API Key:
  • OPENAI_API_KEY
  • CLAUDE_API_KEY
  • GITHUB_API_KEY

Tip: Use UPPERCASE_WITH_UNDERSCORES format
     Common suffix: _API_KEY

Enter variable name: OSAKA_CLAUDE_API_KEY

Value for OSAKA_CLAUDE_API_KEY

Enter the api key
(Input will be hidden for security)

🔑 Value: ****************************

Preview: sk-ant-ap...wpwAA
Confirm this value? (y/n): y

⏳ Adding to .env.local...

============================================================
✓ Credential Added Successfully!
============================================================

Summary:
  Type:        🔑 API Key
  Variable:    OSAKA_CLAUDE_API_KEY
  Environment: .env.local
  Length:      108 characters
  Timestamp:   2026-07-14 15:05:23

Usage:
  View:   envman view OSAKA_CLAUDE_API_KEY
  Edit:   envman edit OSAKA_CLAUDE_API_KEY "new-value"
  Delete: envman delete OSAKA_CLAUDE_API_KEY

Security:
  ✓ Stored in gitignored .env.local
  ✓ Not committed to version control
  ✓ Available to local scripts only

💡 Tip: Reload terminal for environment to load the new variable
   Run: set -a; source .env.local; set +a

Add another credential?
(y/n): n
```

## 📝 Features

### ✅ Security Features
- **Hidden input** - Value never shown on screen
- **Gitignored files** - All .env files are gitignored
- **Preview only** - Shows partial value for confirmation
- **No clipboard** - Values never go to clipboard
- **Timestamp tracking** - Records when added
- **User tracking** - Records who added it

### ✅ Validation
- **Variable name format** - Enforces UPPERCASE_WITH_UNDERSCORES
- **Duplicate detection** - Warns if variable exists
- **Confirm overwrite** - Prompts before replacing
- **Empty value check** - Prevents empty secrets
- **File existence check** - For SSH key files

### ✅ Convenience
- **Auto-naming suggestions** - Shows examples
- **Auto-suffix** - Suggests appropriate suffixes
- **Environment selection** - Lists available .env files
- **SSH file reading** - Can read SSH keys from files
- **Obsidian logging** - Auto-logs to daily note
- **Add multiple** - Prompts to add another

### ✅ Integration
- **Uses envman** - Integrates with existing env_manager.py
- **Metadata tracking** - Stores timestamp and user
- **Obsidian logging** - Logs to daily note
- **Git safety** - Verifies gitignore before adding

## 🔧 Advanced Usage

### Add Multiple Credentials

The script will prompt to add another after each addition:

```bash
just add-credentials
# Add first credential... done
# "Add another credential? (y/n): y"
# Add second credential... done
# "Add another credential? (y/n): n"
```

### Read SSH Key from File

When adding SSH key, select option 2:

```
Options:
  1) Enter passphrase/key directly
  2) Read from file

Choice (1-2): 2
Enter path to SSH key file: ~/.ssh/id_rsa_deploy
✓ Read 2405 characters from file
```

### Environment Selection

Choose which .env file to add to:

```bash
# .env - Default (shared across all)
# .env.local - Local development only
# .env.dev - Development environment
# .env.prod - Production environment
```

## 📊 After Adding

### View the Credential

```bash
# Via envman
envman view OSAKA_CLAUDE_API_KEY

# Shows:
📋 Variable Details:
   Key: OSAKA_CLAUDE_API_KEY
   Value: sk-ant-api03-H9CNDeQ...
   Last Modified: 2026-07-14T15:05:23
   Last Edited By: m1876041
   Last Action: added
```

### Edit the Credential

```bash
envman edit OSAKA_CLAUDE_API_KEY "new-value"
```

### Delete the Credential

```bash
envman delete OSAKA_CLAUDE_API_KEY
```

### Load into Current Terminal

```bash
# Source the .env file
set -a; source .env.local; set +a

# Verify it's loaded
echo $OSAKA_CLAUDE_API_KEY
```

## 🆘 Troubleshooting

### Script Won't Run

```bash
# Make executable
chmod +x scripts/add_credentials.py

# Run directly
python3 scripts/add_credentials.py
```

### Variable Not Loading in Terminal

```bash
# Reload the environment
set -a; source .env; set +a

# Or open new terminal
# New terminals auto-load .env if .vscode/settings.json configured
```

### Can't Overwrite Existing Variable

The script warns when variable exists:

```
⚠️  Variable 'OSAKA_CLAUDE_API_KEY' already exists!
Overwrite? (y/n): y
```

Type `y` to overwrite.

### SSH Key File Not Found

Make sure path is correct:

```bash
# Use full path
~/.ssh/id_rsa_deploy

# Or relative path
./keys/deploy_key

# Check file exists
ls -la ~/.ssh/id_rsa_deploy
```

## 💡 Best Practices

### Naming Conventions

**API Keys:**
```
SERVICE_API_KEY
OPENAI_API_KEY
CLAUDE_API_KEY
```

**Tokens:**
```
SERVICE_TOKEN
GITHUB_TOKEN
OAUTH_ACCESS_TOKEN
```

**SSH Keys:**
```
PURPOSE_SSH_KEY
DEPLOY_SSH_KEY
SERVER_SSH_KEY
```

**Secrets:**
```
PURPOSE_SECRET
DATABASE_PASSWORD
WEBHOOK_SECRET
```

### Environment Selection

**Use .env.local for:**
- Development credentials
- Testing API keys
- Local SSH keys

**Use .env.dev for:**
- Shared dev environment
- Staging API keys
- Team credentials

**Use .env.prod for:**
- Production credentials
- Live API keys
- Production secrets

### Security

```bash
# Always check git safety first
just check

# Add credential
just add-credentials

# Verify gitignored
git status  # Should not show .env files

# Log the addition (without value!)
just obs-log "Added CLAUDE_API_KEY to local environment"
```

## 🔗 Related Commands

```bash
# Environment management
envman list                        # List all variables
envman view VAR_NAME              # View specific variable
envman edit VAR_NAME "new-value"  # Edit variable
envman delete VAR_NAME            # Delete variable

# Git safety
just check                        # Check git safety

# Obsidian logging
just obs-log "Added API key"      # Log to daily note

# Environment validation
just validate .env.local          # Validate env file
just describe .env.local          # Describe all variables
```

## 📖 Full Documentation

- `README.md` - Main documentation
- `SECURITY.md` - Security best practices
- `scripts/README.md` - Scripts documentation
- `OBSIDIAN_CLI_GUIDE.md` - Obsidian integration

**Quick access:**
```bash
just docs                    # Main README
just docs-security          # Security guide
```

---

## 🎯 Quick Command Reference

| Task | Command |
|------|---------|
| Add credential interactively | `just add-credentials` |
| View credential | `envman view VAR_NAME` |
| Edit credential | `envman edit VAR_NAME "value"` |
| Delete credential | `envman delete VAR_NAME` |
| List all credentials | `envman list` |
| Check git safety | `just check` |
| Load into terminal | `set -a; source .env; set +a` |

---

**Interactive, secure, and integrated with your existing workflow!** 🔐
