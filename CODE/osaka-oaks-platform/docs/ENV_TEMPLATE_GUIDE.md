# Environment Template Guide

Complete guide for the enhanced `.env` template system with banner comments, validation, and Zod-inspired schema validation.

## 🎯 Overview

Your environment system now includes:

✅ **Master Template** (`.env.template`) - Comprehensive template with all features  
✅ **4 Environment Files** - All environments ready to use  
✅ **Banner Comments** - Beautiful ASCII art headers  
✅ **Format Examples** - Clear format/example for every variable  
✅ **Secret Flags** - 🔒 SECRET marker for sensitive data  
✅ **Required/Optional** - Clear markers for all fields  
✅ **Where to Get** - Instructions for obtaining values  
✅ **Descriptions** - Detailed comments for every variable  
✅ **Zod-Inspired Validation** - Pydantic schema validation  

## 📁 Environment Files

| File | Purpose | Mapping |
|------|---------|---------|
| `.env` | Default/shared configuration | `default` |
| `.env.local` | Local development | `local` |
| `.env.dev` | Development server | `dev` |
| `.env.prod` | Production | `prod` |
| `.env.template` | Master template (use as reference) | N/A |

## 🚀 Quick Start

### 1. Install Dependencies

```bash
# Install Pydantic for Zod-inspired validation
just install-deps
```

### 2. Create Environment from Template

```bash
# Copy template to create your environment
cp .env.template .env.local

# Or use the setup script
just create-local
```

### 3. Fill In Values

Open `.env.local` and fill in the values following the template:

```bash
# [REQUIRED] fields must be filled
# [OPTIONAL] fields can be left empty
# 🔒 SECRET fields should use 'just add-credentials'
```

### 4. Add Secrets Securely

```bash
# Use interactive credentials manager for secrets
just add-credentials
```

### 5. Validate Your Environment

```bash
# Validate with Zod-inspired schema
just validate-zod .env.local
```

### 6. Load Environment

```bash
# Load into current shell
set -a; source .env.local; set +a

# Or open new terminal (auto-loads with .vscode/settings.json)
```

## 📋 Template Features

### 1. Banner Comments

Every section has a beautiful ASCII art header:

```bash
# ==============================================================================
# 1. APPLICATION SETTINGS (Setup First)
# ==============================================================================
```

### 2. Required/Optional Markers

Every variable clearly marked:

```bash
# [REQUIRED] - Must be filled
# [OPTIONAL] - Can be left empty (has default or not needed)
```

### 3. Where to Get Values

Clear instructions for obtaining values:

```bash
# [REQUIRED] Where: https://platform.openai.com/api-keys
# [OPTIONAL] Where: Generated with ssh-keygen
# [OPTIONAL] Where: Choose your app name
```

### 4. Format Examples

Every variable shows expected format:

```bash
# Format: my-app-name
# Format: local|dev|staging|prod
# Format: postgresql://user:pass@host:port/dbname
# Format: 1024-65535
# Format: valid@email.com
```

### 5. Example Values

Non-sensitive examples provided:

```bash
# Example: expense-tracker
# Example: localhost
# Example: sk-proj-AbC123XyZ456... (use 'just add-credentials')
```

### 6. Secret Flags

Sensitive values clearly marked:

```bash
# 🔒 SECRET: Never commit this value
# 🔒 SECRET: Use 'just add-credentials' → API Key
# 🔒 SECRET: Use 'just add-credentials' → Generic Secret
```

### 7. Detailed Descriptions

Every variable explained:

```bash
# Database password (strong password with special characters)
# OAuth Client Secret (paired with Client ID)
# JWT Secret (for signing JWT tokens)
```

### 8. Setup Order

Variables ordered by typical setup sequence:

```
1. Application Settings (Setup First)
2. Database Configuration
3. API Keys & Tokens
4. AWS Configuration
5. SSH Keys & Certificates
6. Third-Party Services
7. OAuth & Authentication
8. Email Configuration
9. URLs & Endpoints
10. Security & CORS
11. Redis & Caching
12. Monitoring & Logging
13. Feature Flags
14. Custom Variables
```

## ✅ Zod-Inspired Validation

### What is Zod?

Zod is a TypeScript-first schema validation library. We've implemented similar validation in Python using **Pydantic**.

### Validation Features

```python
# Port validation (1024-65535)
PORT: conint(ge=1024, le=65535)

# Email validation
ADMIN_EMAIL: EmailStr

# URL validation
API_URL: HttpUrl

# String patterns
APP_NAME: constr(regex=r"^[a-z0-9-]+$")

# String length
JWT_SECRET: constr(min_length=32)

# AWS key format
AWS_ACCESS_KEY_ID: constr(regex=r"^AKIA[A-Z0-9]{16}$")
```

### Run Validation

```bash
# Validate environment file
just validate-zod .env.local

# Output:
🔍 Validating .env.local...

✅ Validation passed!

📊 Summary:
   Variables: 15
   Required fields: ✓
   Format validation: ✓

✅ .env.local is valid!
```

### Validation Errors

If validation fails, you get detailed errors:

```bash
❌ Validation failed!

  • APP_ENV: string does not match regex "^(local|dev|staging|prod)$"
  • PORT: ensure this value is greater than or equal to 1024
  • ADMIN_EMAIL: value is not a valid email address

💡 Fix these errors and run validation again
```

## 🔐 Security Features

### Gitignored Files

All `.env` files are automatically gitignored:

```bash
# Check gitignore
cat .gitignore | grep .env

# Output:
.env
.env.local
.env.dev
.env.production
.env.prod
.env.staging
.env.test
.env.metadata
```

### Secret Markers

Secrets clearly marked in template:

```bash
# 🔒 SECRET markers in comments
# Metadata tracking in .env.metadata
# Hidden input with 'just add-credentials'
```

### Validation Before Use

```bash
# Always validate before using
just validate-zod .env.local

# Check git safety
just check
```

## 📖 Complete Template Structure

```bash
################################################################################
#                    ENVIRONMENT CONFIGURATION TEMPLATE                        #
################################################################################
#
# 📋 OVERVIEW - Description and purpose
# 🔒 SECURITY - Security guidelines
# ✅ VALIDATION - Validation instructions
# 📖 USAGE - Step-by-step usage
#
################################################################################

# ==============================================================================
# 1. APPLICATION SETTINGS (Setup First)
# ==============================================================================

# Application name
# [REQUIRED] Where: Choose your app name
# Format: my-app-name
# Example: expense-tracker
APP_NAME=

# ... more variables ...

################################################################################
#                              END OF TEMPLATE                                 #
################################################################################
#
# 🎯 NEXT STEPS - What to do next
# 📚 DOCUMENTATION - Related docs
# 🔗 QUICK COMMANDS - Common commands
#
################################################################################
```

## 🎯 Environment-Specific Setup

### Local Development (.env.local)

```bash
# Copy template
cp .env.template .env.local

# Configure for local development
APP_ENV=local
DEBUG=true
PORT=8080
HOST=127.0.0.1
DATABASE_URL=postgresql://localhost:5432/myapp_dev
```

### Development Server (.env.dev)

```bash
# Copy template
cp .env.template .env.dev

# Configure for dev server
APP_ENV=dev
DEBUG=true
PORT=8080
DATABASE_URL=postgresql://dev-server:5432/myapp_dev
```

### Production (.env.prod)

```bash
# Copy template
cp .env.template .env.prod

# Configure for production
APP_ENV=prod
DEBUG=false
PORT=443
DATABASE_URL=postgresql://prod-server:5432/myapp_prod
```

## 🔄 Environment Selection

When adding credentials, select the correct environment:

```bash
$ just add-credentials

Select environment:

  1) ✓ .env (default)         → Shared across all
  2) ✓ .env.local (local)     → Local development only
  3) ✓ .env.dev (dev)         → Development server
  4) ✓ .env.prod (prod)       → Production

Select environment (1-4): 2
```

**Mapping:**

| Choice | File | Envman Arg | Description |
|--------|------|------------|-------------|
| 1 | `.env` | `default` | Shared configuration |
| 2 | `.env.local` | `local` | Local development |
| 3 | `.env.dev` | `dev` | Dev server |
| 4 | `.env.prod` | `prod` | Production |

## 📝 Variable Categories

### Required Variables

Must be set for application to work:

```bash
APP_NAME          # Application identifier
APP_ENV           # Environment type
DEBUG             # Debug mode flag
DATABASE_NAME     # Database name
DATABASE_USER     # Database username
DATABASE_PASSWORD # Database password (🔒 SECRET)
JWT_SECRET        # JWT signing key (🔒 SECRET)
SESSION_SECRET    # Session encryption (🔒 SECRET)
```

### Optional Variables

Can be left empty:

```bash
PORT              # Has default (8080)
HOST              # Has default (127.0.0.1)
LOG_LEVEL         # Has default (INFO)
OPENAI_API_KEY    # Only if using OpenAI
AWS_*             # Only if using AWS
STRIPE_*          # Only if using Stripe
```

### Secret Variables

Should use `just add-credentials`:

```bash
DATABASE_PASSWORD       # Database access
OPENAI_API_KEY         # API keys
CLAUDE_API_KEY         # API keys
GITHUB_TOKEN           # Access tokens
GITLAB_TOKEN           # Access tokens
AWS_SECRET_ACCESS_KEY  # AWS secrets
JWT_SECRET             # Signing keys
SESSION_SECRET         # Encryption keys
OAUTH_CLIENT_SECRET    # OAuth secrets
STRIPE_WEBHOOK_SECRET  # Webhook secrets
```

## 🛠️ Common Workflows

### New Project Setup

```bash
# 1. Install dependencies
just install-deps

# 2. Create local environment from template
cp .env.template .env.local

# 3. Fill in basic required fields
# Edit .env.local:
#   APP_NAME=my-new-app
#   APP_ENV=local
#   DEBUG=true

# 4. Add secrets interactively
just add-credentials

# 5. Validate
just validate-zod .env.local

# 6. Load and test
source .env.local
echo $APP_NAME
```

### Adding New Variable

```bash
# 1. Add to .env.template with full documentation:
#    - Banner comment section
#    - [REQUIRED] or [OPTIONAL]
#    - Where to get value
#    - Format example
#    - Example value
#    - 🔒 SECRET if sensitive

# 2. Add to validation schema (scripts/env_validator.py)

# 3. Update all environment files

# 4. Document in this guide
```

### Migrating Environments

```bash
# 1. Export from old system
env | grep "^APP_" > old_vars.txt

# 2. Import to new system
while IFS='=' read -r key value; do
    just add-credentials  # Follow prompts
done < old_vars.txt

# 3. Validate
just validate-zod .env.local
```

## 🔗 Command Reference

| Task | Command |
|------|---------|
| Install dependencies | `just install-deps` |
| Create from template | `cp .env.template .env.local` |
| Add credentials | `just add-credentials` |
| Validate Zod-style | `just validate-zod .env.local` |
| Validate basic | `just validate .env.local` |
| Check git safety | `just check` |
| List all variables | `envman list` |
| View variable | `envman view VAR_NAME` |
| Load environment | `source .env.local` |

## 📚 Related Documentation

- **`README.md`** - Main documentation
- **`ENVMAN_FEATURES.md`** - EnvMan-inspired credential features
- **`ADD_CREDENTIALS_GUIDE.md`** - Adding credentials guide
- **`SECURITY.md`** - Security best practices
- **`.env.template`** - Master template (use as reference)

## 🎉 Summary

You now have a complete, production-ready environment template system with:

✅ **4 environment files** - All ready to use  
✅ **Comprehensive template** - `.env.template` with 200+ lines of documentation  
✅ **Banner comments** - Beautiful section headers  
✅ **Clear markers** - Required/Optional, Secret flags  
✅ **Format examples** - Every variable documented  
✅ **Zod-inspired validation** - Pydantic schema validation  
✅ **Security first** - All secrets gitignored and tracked  
✅ **Easy to use** - Simple commands for everything  

**Start using it:**

```bash
# 1. Install dependencies
just install-deps

# 2. Copy template
cp .env.template .env.local

# 3. Add credentials
just add-credentials

# 4. Validate
just validate-zod .env.local

# 5. You're ready! 🚀
```

---

**Production-ready environment management with Zod-inspired validation!** 🎯
