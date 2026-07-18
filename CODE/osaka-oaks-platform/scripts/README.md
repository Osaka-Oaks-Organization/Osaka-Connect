# Scripts Directory

## 🔒 Environment Setup (`env_setup.py`)

**Interactive tool to create and manage multi-environment .env files securely.**

### Features
- 🛡️ **Git safety checks** - Validates .gitignore configuration
- 🌍 **Multi-environment** - Separate configs for local, dev, prod
- 🔐 **Hidden input** - Secure password/token entry (no echo)
- ✅ **Security validation** - Checks for exposed secrets
- 📝 **Interactive prompts** - Guided setup with smart defaults
- 🔍 **Environment listing** - Overview of all env files

### Quick Start

```bash
# Check git safety (recommended first)
python3 scripts/env_setup.py check

# Create environment files interactively
python3 scripts/env_setup.py create --env local
python3 scripts/env_setup.py create --env dev
python3 scripts/env_setup.py create --env prod

# List all environments
python3 scripts/env_setup.py list

# Validate security
python3 scripts/env_setup.py validate
```

### Interactive Setup Example

The script will prompt you for various configuration values:
- **Application settings** (name, debug mode)
- **Database credentials** (host, user, password - hidden)
- **API keys and tokens** (hidden input)
- **AWS credentials** (access key, secret key - hidden)
- **SSH key paths**
- **Custom variables** (automatically detects sensitive ones)

Sensitive fields are automatically hidden during input for security.

---

## 📖 Environment Descriptions (`env_describe.py`)

**Get descriptions, validate variables, and ensure gitignore safety with smart logic.**

### Features
- 📝 **Descriptions** - Detailed info for each variable (type, examples, help)
- ✅ **Validation** - Check values against expected patterns
- 🔒 **Gitignore checks** - Verify files are protected before operations
- 🧠 **Smart logic** - If/else/then/loops for different variable types
- 🔍 **Pattern matching** - Validates formats (ports, booleans, envs)
- 🆘 **Interactive help** - Type '?' during prompts for guidance

### Quick Start

```bash
# Show descriptions for all variables in a file
python3 scripts/env_describe.py describe .env.local

# Explain a specific variable in detail
python3 scripts/env_describe.py explain API_KEY
python3 scripts/env_describe.py explain DATABASE_PASSWORD

# Validate an environment file
python3 scripts/env_describe.py validate .env.local

# Check gitignore safety for all .env files
python3 scripts/env_describe.py check

# Interactive fill with help (smart prompts)
python3 scripts/env_describe.py fill .env.example --output .env.dev
```

### Example Output

```bash
$ python3 scripts/env_describe.py explain API_KEY

🔒 API_KEY
   Description: Primary API key for external services
   Type: secret (optional)
   Example: sk_live_abc123xyz
   Help: Main API key for third-party integrations. Never share or commit.
```

**See `ENV_DESCRIBE_GUIDE.md` for complete documentation and logic examples.**

---

## Environment Manager (`env_manager.py`)

A comprehensive CLI tool to manage `.env` files with timestamps and edit tracking.

### Features
- ✅ **Query/List** all environment variables
- 🔍 **Search** for variables by key or value
- 👁️ **View** detailed information about a variable
- ➕ **Add** new variables
- ✏️ **Edit** existing variables
- 🗑️ **Delete** variables
- 📍 **Show location** of .env file
- ⏰ **Timestamps** for all changes
- 👤 **Track** who last edited each variable

### Installation

Make the script executable:
```bash
chmod +x scripts/env_manager.py
```

### Registration (Optional but Recommended)

Register the tool as a global command `envman` that can be run from anywhere:

```bash
bash scripts/register.sh
```

This creates a symlink at `/usr/local/bin/envman` and requires administrator privileges. You will be prompted for your password via a system dialog.

After registration, you can use the shorter command:
```bash
envman list
envman add KEY "value"
envman search query
```

Instead of:
```bash
python3 scripts/env_manager.py list
python3 scripts/env_manager.py add KEY "value"
python3 scripts/env_manager.py search query
```

To unregister:
```bash
bash scripts/unregister.sh
```

### Multi-Environment Support

The tool supports managing different environments (local, dev, prod) using the `--env` flag:

```bash
# Work with local environment (.env.local)
envman --env local list
envman --env local add DATABASE_URL "postgresql://localhost:5432/myapp"

# Work with development environment (.env.dev)
envman --env dev list
envman --env dev add API_KEY "dev-api-key-12345"

# Work with production environment (.env.prod)
envman --env prod list
envman --env prod add API_KEY "prod-api-key-67890"

# Work with default .env (no --env flag)
envman list
```

**Security Note**: All `.env.*` files are automatically gitignored. See `SECURITY.md` for details.

### Usage

#### List all variables
```bash
python scripts/env_manager.py list
```

#### Search for variables
```bash
python scripts/env_manager.py search DATABASE
python scripts/env_manager.py search api
```

#### View a specific variable
```bash
python scripts/env_manager.py view API_KEY
```

#### Add a new variable
```bash
python scripts/env_manager.py add DATABASE_URL "postgresql://localhost:5432/mydb"
python scripts/env_manager.py add API_KEY "your-secret-key"
```

#### Edit an existing variable
```bash
python scripts/env_manager.py edit API_KEY "new-secret-key"
```

#### Delete a variable
```bash
python scripts/env_manager.py delete OLD_VARIABLE
```

#### Show .env file location
```bash
python scripts/env_manager.py location
```

#### Use custom .env path
```bash
python scripts/env_manager.py --env-path /path/to/.env list
python scripts/env_manager.py --env-path /path/to/.env add KEY "value"
```

### Metadata Storage

The script stores metadata (timestamps, last edited by, actions) in a `.env.metadata` file in the same directory as your `.env` file. This file is automatically created and managed.

### Examples

```bash
# Add some environment variables
python scripts/env_manager.py add DATABASE_URL "postgresql://localhost:5432/myapp"
python scripts/env_manager.py add API_KEY "sk-1234567890"
python scripts/env_manager.py add DEBUG "true"

# List all variables
python scripts/env_manager.py list

# Search for database-related variables
python scripts/env_manager.py search database

# View detailed information
python scripts/env_manager.py view API_KEY

# Update a variable
python scripts/env_manager.py edit DEBUG "false"

# Delete a variable
python scripts/env_manager.py delete OLD_KEY
```

### Output Format

The list and search commands show:
- Variable **KEY**
- Variable **VALUE** (truncated if too long)
- **LAST MODIFIED** timestamp
- **EDITED BY** username

The view command shows full details including the complete value and last action performed.
