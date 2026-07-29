# Environment Security Guide

## 🔒 Security Best Practices

This project uses a multi-environment setup to manage sensitive data securely across local, development, and production environments.

## File Structure

```
.
├── .env.example         # Template (safe to commit)
├── .env.local          # Local development (NEVER commit)
├── .env.dev            # Development server (NEVER commit)
├── .env.prod           # Production (NEVER commit)
├── .env.metadata       # Metadata (NEVER commit)
└── .gitignore          # Protects all .env files
```

## Quick Start

### 1. Check Git Safety

```bash
python3 scripts/env_setup.py check
```

This verifies that:
- `.gitignore` exists and has proper patterns
- No `.env` files are tracked by git
- All sensitive files are protected

### 2. Create Environment Files

#### Create Local Environment (Interactive)
```bash
python3 scripts/env_setup.py create --env local
```

#### Create Development Environment
```bash
python3 scripts/env_setup.py create --env dev
```

#### Create Production Environment
```bash
python3 scripts/env_setup.py create --env prod
```

The script will prompt you for:
- Application settings
- Database credentials (password hidden)
- API keys and tokens (hidden input)
- AWS credentials (hidden input)
- SSH key paths
- Custom variables

### 3. Manage Variables

#### Work with default .env
```bash
envman list
envman add API_KEY "your-key"
envman view API_KEY
```

#### Work with specific environments
```bash
# Local environment
envman --env local list
envman --env local add DATABASE_URL "postgresql://localhost:5432/myapp"

# Development environment
envman --env dev list
envman --env dev add API_KEY "dev-api-key"

# Production environment
envman --env prod list
envman --env prod add API_KEY "prod-api-key"
```

### 4. List All Environments
```bash
python3 scripts/env_setup.py list
```

Shows all environment files with:
- File name
- Size
- Last modified date
- Git ignore status

### 5. Validate Security
```bash
python3 scripts/env_setup.py validate
```

Checks for:
- Missing `.gitignore`
- Tracked `.env` files in git
- Insecure file permissions

## Protected File Types

The `.gitignore` automatically protects:

### Environment Files
- `.env`
- `.env.local`
- `.env.dev`
- `.env.prod`
- `.env.*.local`
- `.env.metadata`

### SSH Keys
- `*.pem`
- `*.key`
- `id_rsa`
- `*.ppk`
- `ssh_keys/` directory

### Secrets & Credentials
- Files containing `secret`
- Files containing `token`
- `*.credentials`

## Sensitive Data Handling

### Automatic Hidden Input

The setup script automatically detects sensitive fields and uses hidden input for:
- `PASSWORD`
- `SECRET`
- `TOKEN`
- `API_KEY`
- `ACCESS_TOKEN`
- `PRIVATE_KEY`
- `SSH_KEY`
- `AWS_SECRET`
- `JWT_SECRET`
- `OAUTH`

### Example Interactive Session

```bash
$ python3 scripts/env_setup.py create --env prod

📝 Creating PROD Environment Configuration
============================================================

### General Settings ###
  Application Name: MyApp
  Debug Mode (true/false) [false]: false

### Database Configuration ###
  Configure database? (y/n): y
  Database Host [localhost]: db.production.com
  Database Port [5432]: 5432
  Database Name: myapp_prod
  Database User: prod_user
  Database Password [🔒 hidden]: ********

### API Keys & Tokens ###
  Add API keys? (y/n): y
  API Key [🔒 hidden]: ********
  API Secret [🔒 hidden]: ********
```

## Emergency: Accidentally Committed .env File

If you accidentally committed a `.env` file:

### 1. Remove from Git (keep local)
```bash
git rm --cached .env
git rm --cached .env.local
git rm --cached .env.dev
git rm --cached .env.prod
git commit -m "Remove sensitive env files from git"
git push
```

### 2. Rotate All Secrets
⚠️ **IMPORTANT**: All exposed secrets must be rotated immediately:
- Generate new API keys
- Change database passwords
- Generate new JWT secrets
- Update OAuth credentials
- Generate new SSH keys

### 3. Check Git History
```bash
# Search for sensitive data in git history
git log --all --full-history -- "*env*"

# If found in history, consider using git-filter-branch or BFG Repo Cleaner
```

## Environment-Specific Best Practices

### Local (.env.local)
- Use local database
- Point to development APIs
- Enable debug mode
- Use test credentials

### Development (.env.dev)
- Use development database
- Point to staging APIs
- Enable verbose logging
- Use development credentials

### Production (.env.prod)
- Use production database
- Point to production APIs
- Disable debug mode
- Use strong, unique credentials
- Rotate regularly

## Command Reference

### Environment Setup
```bash
# Create environments
python3 scripts/env_setup.py create --env local
python3 scripts/env_setup.py create --env dev
python3 scripts/env_setup.py create --env prod

# List all environments
python3 scripts/env_setup.py list

# Check git safety
python3 scripts/env_setup.py check

# Validate security
python3 scripts/env_setup.py validate
```

### Variable Management
```bash
# Default .env
envman list
envman add KEY "value"
envman edit KEY "new-value"
envman view KEY
envman search query
envman delete KEY

# Specific environment
envman --env local list
envman --env dev add KEY "value"
envman --env prod view API_KEY
```

## File Permissions

Recommended permissions for `.env` files:
```bash
chmod 600 .env*
```

This ensures only you can read/write the files.

## CI/CD Integration

For CI/CD pipelines:

1. **Never commit** `.env` files to repository
2. Use environment variables in CI/CD platform:
   - GitHub Actions: Repository Secrets
   - GitLab CI: CI/CD Variables
   - Jenkins: Credentials Plugin
   - CircleCI: Environment Variables

3. Create `.env` files dynamically in CI:
```bash
# In CI pipeline
echo "API_KEY=${{ secrets.API_KEY }}" >> .env.prod
echo "DATABASE_URL=${{ secrets.DATABASE_URL }}" >> .env.prod
```

## Backup Strategy

To backup environment files securely:

1. **Use encrypted storage**:
   ```bash
   # Encrypt
   gpg -c .env.prod
   
   # Decrypt
   gpg .env.prod.gpg
   ```

2. **Use password manager** (1Password, LastPass, Bitwarden)

3. **Use cloud secrets manager**:
   - AWS Secrets Manager
   - Azure Key Vault
   - Google Secret Manager
   - HashiCorp Vault

## Monitoring

Check for accidentally committed secrets:
```bash
# Install truffleHog
pip install truffleHog

# Scan repository
trufflehog --regex --entropy=True .
```

## Questions?

- Run `python3 scripts/env_setup.py --help`
- Run `envman --help`
- Check `.env.example` for template
