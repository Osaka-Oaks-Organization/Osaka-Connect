# Quick Start Guide - Environment Management

## 📋 Prerequisites

1. Make scripts executable (one-time setup):
   ```bash
   chmod +x scripts/*.py scripts/*.sh
   ```

2. Register `envman` command globally (optional):
   ```bash
   bash scripts/register.sh
   ```

## 🚀 Setup Process

### Step 1: Check Git Safety
```bash
python3 scripts/env_setup.py check
```
✓ Verifies `.gitignore` protects sensitive files

### Step 2: Create Environment Files (Interactive)

#### Local Development
```bash
python3 scripts/env_setup.py create --env local
```

#### Development Server
```bash
python3 scripts/env_setup.py create --env dev
```

#### Production
```bash
python3 scripts/env_setup.py create --env prod
```

**What to expect:**
- Interactive prompts for each configuration value
- Passwords/tokens use hidden input (🔒)
- Press Enter to skip optional fields
- Sensitive data auto-detected and secured

### Step 3: Manage Variables

#### Quick Commands

```bash
# List variables (default .env)
envman list

# List specific environment
envman --env local list
envman --env dev list
envman --env prod list

# Add variable
envman add API_KEY "your-key"
envman --env prod add API_KEY "production-key"

# View variable details
envman view API_KEY
envman --env prod view DATABASE_URL

# Search for variables
envman search database
envman --env prod search token

# Edit variable
envman edit DEBUG "false"
envman --env prod edit PORT "8080"

# Delete variable
envman delete OLD_KEY
envman --env dev delete DEPRECATED_VAR

# Show file location
envman location
envman --env prod location
```

## 📁 File Overview

| File | Purpose | Commit to Git? |
|------|---------|----------------|
| `.env.example` | Template with placeholder values | ✅ YES |
| `.env` | Default environment variables | ❌ NO |
| `.env.local` | Local development | ❌ NO |
| `.env.dev` | Development server | ❌ NO |
| `.env.prod` | Production | ❌ NO |
| `.env.metadata` | Tracking info (timestamps, editor) | ❌ NO |
| `.gitignore` | Protection rules | ✅ YES |

## 🔐 Security Checklist

- [ ] `.gitignore` exists and covers `.env*` files
- [ ] No `.env` files tracked by git (`git ls-files .env*`)
- [ ] Different credentials for each environment
- [ ] Production secrets never in local/dev
- [ ] SSH keys stored as paths, not in `.env`
- [ ] API keys rotated regularly
- [ ] Backups encrypted or in password manager

## 💡 Common Workflows

### Setting Up a New Project

```bash
# 1. Check safety
python3 scripts/env_setup.py check

# 2. Create local environment
python3 scripts/env_setup.py create --env local

# 3. Start adding variables as needed
envman --env local add DATABASE_URL "postgresql://localhost/mydb"
envman --env local add API_KEY "dev-key-123"
```

### Deploying to Production

```bash
# 1. Create production config
python3 scripts/env_setup.py create --env prod

# 2. Add production-specific values
envman --env prod add DATABASE_URL "postgresql://prod-server/mydb"
envman --env prod add API_KEY "prod-key-456"

# 3. Validate security
python3 scripts/env_setup.py validate

# 4. Copy to server (encrypted)
gpg -c .env.prod
scp .env.prod.gpg user@server:/path/
# Then decrypt on server: gpg .env.prod.gpg
```

### Working Across Environments

```bash
# Compare variables across environments
envman --env local list > local-vars.txt
envman --env prod list > prod-vars.txt
diff local-vars.txt prod-vars.txt

# Copy variable from local to dev
LOCAL_VALUE=$(envman --env local view API_KEY | grep "Value:" | cut -d: -f2)
envman --env dev add API_KEY "$LOCAL_VALUE"
```

### Troubleshooting

#### "Variable already exists"
```bash
# Use edit instead of add
envman edit API_KEY "new-value"
```

#### "Variable not found"
```bash
# Check which environment you're in
envman location

# List all variables
envman list

# Try specific environment
envman --env dev list
```

#### Accidentally committed .env file
```bash
# Remove from git (keep local)
git rm --cached .env
git commit -m "Remove sensitive env file"
git push

# IMPORTANT: Rotate all exposed secrets!
```

## 📚 More Information

- **Full documentation**: See `scripts/README.md`
- **Security details**: See `SECURITY.md`
- **Help commands**:
  ```bash
  python3 scripts/env_setup.py --help
  envman --help
  ```

## 🎯 Examples

### Example 1: Database Configuration
```bash
# Local uses localhost
envman --env local add DATABASE_HOST "localhost"
envman --env local add DATABASE_PORT "5432"
envman --env local add DATABASE_NAME "myapp_local"

# Production uses remote server
envman --env prod add DATABASE_HOST "prod-db.example.com"
envman --env prod add DATABASE_PORT "5432"
envman --env prod add DATABASE_NAME "myapp_prod"
```

### Example 2: API Keys
```bash
# Development API key
envman --env dev add STRIPE_API_KEY "sk_test_123456789"

# Production API key (different!)
envman --env prod add STRIPE_API_KEY "sk_live_987654321"
```

### Example 3: Feature Flags
```bash
# Enable debugging in local/dev
envman --env local add DEBUG "true"
envman --env dev add DEBUG "true"

# Disable in production
envman --env prod add DEBUG "false"
```

## ⚡ Pro Tips

1. **Use `.env.example` as documentation**: Keep it updated with all variables your app needs
2. **Consistent naming**: Use UPPER_SNAKE_CASE for all variables
3. **Never hardcode secrets**: Use environment variables everywhere
4. **Rotate regularly**: Change API keys and secrets periodically
5. **Least privilege**: Give each environment only the access it needs
6. **Use search**: `envman search` is faster than remembering exact names
7. **Check metadata**: Use `envman view` to see who last changed a variable
