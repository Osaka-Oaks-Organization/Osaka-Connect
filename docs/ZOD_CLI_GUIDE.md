# Zod-Style CLI Integration Guide

Complete guide for using Zod-inspired validation patterns in Python CLI for credentials management.

## 🎯 Overview

We've integrated **Zod-style validation** (TypeScript pattern) into Python using:
- **argparse** (Python's equivalent to Commander.js)
- **Custom validators** (Python's equivalent to Zod schemas)
- **Type coercion** (like `z.coerce.number()`)
- **Enum validation** (like `z.enum()`)
- **String validation** (like `z.string().url()`, `z.string().email()`)

## 🚀 Quick Start

### TypeScript Zod Example (Original)
```typescript
const CliSchema = z.object({
  port: z.coerce.number().int().min(1024).max(65535),
  host: z.string().url(),
  email: z.string().email(),
});
```

### Python Equivalent (Our Implementation)
```python
# CLI usage with validation
just cred-add port APP_PORT 8080 local

# Validates:
# - Port is between 1024-65535
# - Name is UPPERCASE_WITH_UNDERSCORES
# - Environment is valid (local/dev/prod)
```

## 📋 Zod-Style Validators Implemented

| Zod Pattern | Python Equivalent | Usage |
|-------------|-------------------|-------|
| `z.string().min(10)` | `ZodStyle.string_min(value, 10)` | API keys, secrets |
| `z.string().url()` | `ZodStyle.string_url(value)` | API endpoints |
| `z.string().email()` | `ZodStyle.string_email(value)` | Email addresses |
| `z.coerce.number().int().min().max()` | `ZodStyle.number_int_min_max(value, 1024, 65535)` | Port numbers |
| `z.enum(['local', 'dev', 'prod'])` | `ZodStyle.enum(value, ['local', 'dev', 'prod'])` | Environment types |
| `z.boolean()` | `ZodStyle.boolean(value)` | True/false flags |

## 🔧 Command Reference

### 1. Add Credential (With Value)

```bash
# Zod-style CLI command
just cred-add <type> <name> <value> [env]

# Examples:
just cred-add api-key OPENAI_API_KEY "sk-proj-abc123..." local
just cred-add port APP_PORT 8080 local
just cred-add url API_URL "https://api.example.com" dev
just cred-add email ADMIN_EMAIL "admin@example.com" local
```

**Validation happens automatically:**
- Port: Must be 1024-65535
- URL: Must have scheme and domain
- Email: Must be valid format
- API Key: Must be 10+ characters
- Name: Must be UPPERCASE_WITH_UNDERSCORES

### 2. Add Credential (Prompt for Value)

```bash
# Prompts for value (hidden input for secrets)
just cred-add-prompt <type> <name> [env]

# Examples:
just cred-add-prompt api-key CLAUDE_API_KEY local
# Will prompt: 🔒 Enter api-key value (hidden):

just cred-add-prompt token GITHUB_TOKEN prod
# Will prompt: 🔒 Enter token value (hidden):
```

### 3. Direct CLI Usage

```bash
# Add with all options
python3 scripts/add_credentials_cli.py add \
  --type api-key \
  --name OPENAI_API_KEY \
  --value "sk-proj-abc123..." \
  --environment local

# Prompt for value
python3 scripts/add_credentials_cli.py add \
  --type api-key \
  --name CLAUDE_API_KEY \
  --environment local

# Production requires --confirm
python3 scripts/add_credentials_cli.py add \
  --type api-key \
  --name PROD_API_KEY \
  --environment prod \
  --confirm
```

## 🎯 Credential Types

| Type | Validation | Example |
|------|------------|---------|
| `api-key` | Min 10 chars | `OPENAI_API_KEY` |
| `ssh-key` | Min 10 chars | `DEPLOY_SSH_KEY` |
| `token` | Min 10 chars | `GITHUB_TOKEN` |
| `url` | Valid URL format | `API_URL` |
| `email` | Valid email format | `ADMIN_EMAIL` |
| `port` | 1024-65535 | `APP_PORT` |
| `array` | Comma-separated | `ALLOWED_IPS` |
| `secret` | Min 10 chars | `JWT_SECRET` |

## ✅ Validation Examples

### Port Validation (Zod-style)

```bash
# TypeScript Zod:
# z.coerce.number().int().min(1024).max(65535)

# Python equivalent:
just cred-add port APP_PORT 80 local
# ❌ Invalid CLI options:
#    value: Must be at least 1024

just cred-add port APP_PORT 8080 local
# ✅ Success! APP_PORT added to local environment
```

### URL Validation

```bash
# TypeScript Zod:
# z.string().url()

# Python equivalent:
just cred-add url API_URL "example.com" local
# ❌ Invalid value:
#    value: Invalid URL format (must include scheme and domain)

just cred-add url API_URL "https://api.example.com" local
# ✅ Success! API_URL added to local environment
```

### Email Validation

```bash
# TypeScript Zod:
# z.string().email()

# Python equivalent:
just cred-add email ADMIN_EMAIL "admin@" local
# ❌ Invalid value:
#    value: Invalid email format

just cred-add email ADMIN_EMAIL "admin@example.com" local
# ✅ Success! ADMIN_EMAIL added to local environment
```

### Enum Validation (Environment)

```bash
# TypeScript Zod:
# z.enum(['local', 'dev', 'prod'])

# Python equivalent:
just cred-add api-key MY_KEY "abc123..." staging
# ❌ error: argument -e/--environment: invalid choice: 'staging'
# (choose from 'default', 'local', 'dev', 'prod')
```

### Variable Name Validation

```bash
# Must be UPPERCASE_WITH_UNDERSCORES
just cred-add api-key myApiKey "abc123..." local
# ❌ Invalid CLI options:
#    name: Must be UPPERCASE_WITH_UNDERSCORES format

just cred-add api-key MY_API_KEY "abc123..." local
# ✅ Success! MY_API_KEY added to local environment
```

## 🔒 Production Safety

Production deployments require explicit confirmation (like Zod example):

```bash
# TypeScript Zod pattern:
if (options.environment === "production" && !options.confirm) {
  console.error("Production deployments require the --confirm option.");
  process.exitCode = 1;
  return;
}

# Python equivalent:
just cred-add api-key PROD_KEY "abc123..." prod
# ❌ Production changes require the --confirm flag

# Must use direct CLI with --confirm:
python3 scripts/add_credentials_cli.py add \
  --type api-key \
  --name PROD_KEY \
  --value "abc123..." \
  --environment prod \
  --confirm
# ✅ Success!
```

## 📊 Comparison: Zod (TypeScript) vs Our Implementation (Python)

### TypeScript Zod Example
```typescript
#!/usr/bin/env node
import { parseArgs } from "node:util";
import { z } from "zod";

const CliOptionsSchema = z.object({
  port: z.coerce.number().int().min(1024).max(65535),
  host: z.string().default("127.0.0.1"),
  verbose: z.boolean().default(false),
});

const result = CliOptionsSchema.safeParse(options);

if (!result.success) {
  for (const issue of result.error.issues) {
    console.error(`${issue.path.join(".")}: ${issue.message}`);
  }
  process.exit(1);
}
```

### Python Equivalent (Our Implementation)
```python
#!/usr/bin/env python3
import argparse
from validators import ZodStyle

def validate_cli_options(args):
    errors = []
    
    # Port validation (like z.coerce.number().int().min().max())
    valid, msg = ZodStyle.number_int_min_max(args.port, 1024, 65535)
    if not valid:
        errors.append({'field': 'port', 'message': msg})
    
    # Email validation (like z.string().email())
    valid, msg = ZodStyle.string_email(args.email)
    if not valid:
        errors.append({'field': 'email', 'message': msg})
    
    if errors:
        print_validation_errors('Invalid CLI options:', errors)
        sys.exit(1)
```

## 🎯 Complete Workflow Examples

### 1. Add API Key (Zod-style validation)

```bash
# With value (validated)
just cred-add api-key OPENAI_API_KEY "sk-proj-AbC123XyZ456..." local

# Output:
📝 Adding OPENAI_API_KEY to .env.local...
✅ Success! OPENAI_API_KEY added to local environment

💡 Reload your terminal to use: source .env.local
```

### 2. Add Port Number

```bash
just cred-add port APP_PORT 8080 local

# Validates:
# ✓ Port is integer
# ✓ Port >= 1024
# ✓ Port <= 65535
# ✓ Name is UPPERCASE

# Output:
✅ Success! APP_PORT added to local environment
```

### 3. Add URL (with validation)

```bash
just cred-add url API_URL "https://api.example.com" dev

# Validates:
# ✓ Has scheme (https://)
# ✓ Has domain (api.example.com)
# ✓ Valid URL format

# Output:
✅ Success! API_URL added to dev environment
```

### 4. Add Email (with validation)

```bash
just cred-add email SUPPORT_EMAIL "support@company.com" local

# Validates:
# ✓ Valid email format
# ✓ Has @ symbol
# ✓ Has domain

# Output:
✅ Success! SUPPORT_EMAIL added to local environment
```

### 5. Interactive Mode (Hidden Input for Secrets)

```bash
just cred-add-prompt token GITHUB_TOKEN prod

# Prompts:
🔒 Enter token value (hidden): ****************************

# Validates:
# ✓ Token is 10+ characters
# ✓ Environment is valid

# Output:
✅ Success! GITHUB_TOKEN added to prod environment
```

## 🔍 Error Messages (Zod-style)

Our implementation provides clear, Zod-style error messages:

```bash
# Port out of range
just cred-add port APP_PORT 80 local

❌ Invalid value:
  value: Must be at least 1024


# Invalid URL
just cred-add url API_URL "not-a-url" local

❌ Invalid value:
  value: Invalid URL format (must include scheme and domain)


# Invalid email
just cred-add email ADMIN_EMAIL "admin" local

❌ Invalid value:
  value: Invalid email format


# Invalid variable name
just cred-add api-key myKey "abc123" local

❌ Invalid CLI options:
  name: Must be UPPERCASE_WITH_UNDERSCORES format
```

## 🎨 Features Comparison

| Feature | TypeScript Zod | Our Python Implementation |
|---------|----------------|---------------------------|
| Type coercion | `z.coerce.number()` | `int(value)` with validation |
| Min/max validation | `.min(1024).max(65535)` | `ZodStyle.number_int_min_max()` |
| URL validation | `z.string().url()` | `ZodStyle.string_url()` |
| Email validation | `z.string().email()` | `ZodStyle.string_email()` |
| Enum validation | `z.enum(['a', 'b'])` | `ZodStyle.enum()` + argparse choices |
| Error messages | `error.issues[]` | Custom error list |
| CLI parsing | Commander.js | argparse |
| Subcommands | `.command('deploy')` | `subparsers.add_parser()` |
| Required options | `.requiredOption()` | `required=True` |
| Default values | `.default()` | `default='value'` |
| Hidden input | N/A | `getpass.getpass()` |

## 🚀 Quick Command Reference

| Task | Command |
|------|---------|
| Add API key | `just cred-add api-key MY_KEY "value" local` |
| Add with prompt | `just cred-add-prompt token MY_TOKEN prod` |
| Add port | `just cred-add port APP_PORT 8080 local` |
| Add URL | `just cred-add url API_URL "https://..." dev` |
| Add email | `just cred-add email ADMIN_EMAIL "user@example.com" local` |
| Show help | `python3 scripts/add_credentials_cli.py --help` |
| Validate env | `just validate .env.local` |

## 📚 Related Documentation

- **Zod Documentation** - https://zod.dev (TypeScript original)
- **`ENVMAN_FEATURES.md`** - EnvMan-inspired features
- **`ENV_TEMPLATE_GUIDE.md`** - Environment template guide
- **`ADD_CREDENTIALS_GUIDE.md`** - Basic credentials guide

## 💡 Pro Tips

### 1. Use Type-Specific Validation

```bash
# Let the CLI validate for you!
just cred-add port APP_PORT 8080 local    # Validates port range
just cred-add url API_URL "https://..." local  # Validates URL format
just cred-add email ADMIN "user@domain.com" local  # Validates email
```

### 2. Production Safety

```bash
# Always use --confirm for production
python3 scripts/add_credentials_cli.py add \
  --type api-key \
  --name PROD_KEY \
  --environment prod \
  --confirm
```

### 3. Interactive for Secrets

```bash
# Use prompt mode for sensitive data
just cred-add-prompt api-key CLAUDE_API_KEY prod
# Hidden input: 🔒 Enter api-key value (hidden):
```

### 4. Validate Before Use

```bash
# Add credential
just cred-add port APP_PORT 8080 local

# Validate it
just validate .env.local
```

---

**Zod-style validation in Python - Type-safe, validated, production-ready!** 🎯
