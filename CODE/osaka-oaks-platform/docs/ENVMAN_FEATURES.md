# EnvMan-Inspired Features Guide

Complete guide for the enhanced credentials manager with validation, arrays, secret tracking, and more.

## 🎯 What's New - EnvMan-Inspired

Based on Rust EnvMan crate, our Python implementation now includes:

✅ **Validation Functions** - Port, URL, email, API key format validation  
✅ **Array/Vec Support** - Comma-separated values with custom separators  
✅ **Secret Marking** - Track which variables are secrets in metadata  
✅ **Enhanced Error Messages** - Detailed validation errors  
✅ **Multiple Types** - 8 credential types with type-specific validation  
✅ **Flexible Naming** - Auto-suffix suggestions  

## 🚀 Quick Start

```bash
# Run enhanced version (recommended)
just add-credentials

# Or directly
python3 scripts/add_credentials_enhanced.py

# Basic version (original)
just add-credentials-basic
```

## 📋 Credential Types (8 Types)

### 1. 🔑 API Key
**With validation:**
- Minimum 10 characters
- No spaces allowed
- Maximum 500 characters

**Examples:**
```bash
OPENAI_API_KEY=sk-...
CLAUDE_API_KEY=sk-ant-api03-...
GITHUB_API_KEY=ghp_...
```

**Auto-suffix:** `_API_KEY`  
**Secret:** ✓ Yes (hidden input, marked in metadata)

### 2. 🔐 SSH Key
**Features:**
- Enter directly (hidden input)
- Or read from file

**Examples:**
```bash
DEPLOY_SSH_KEY=-----BEGIN RSA PRIVATE KEY-----...
GITHUB_SSH_KEY=/path/to/key
SERVER_SSH_KEY=passphrase
```

**Auto-suffix:** `_SSH_KEY`  
**Secret:** ✓ Yes

### 3. 🎫 Access Token
**With validation:**
- Same as API key validation
- Minimum length check

**Examples:**
```bash
GITHUB_TOKEN=ghp_AbC123...
GITLAB_TOKEN=glpat-...
OAUTH_TOKEN=ya29.a0...
```

**Auto-suffix:** `_TOKEN`  
**Secret:** ✓ Yes

### 4. 🌐 URL/Endpoint
**With validation:**
- Must have scheme (http/https)
- Must have netloc (domain)

**Examples:**
```bash
API_URL=https://api.example.com
WEBHOOK_URL=https://hooks.slack.com/services/...
DATABASE_URL=postgresql://user:pass@host:5432/db
```

**Auto-suffix:** `_URL`  
**Secret:** ✗ No

### 5. 📧 Email
**With validation:**
- Standard email format (regex)
- Must have @ and domain

**Examples:**
```bash
ADMIN_EMAIL=admin@example.com
SUPPORT_EMAIL=support@company.com
NOTIFY_EMAIL=alerts@system.io
```

**Auto-suffix:** `_EMAIL`  
**Secret:** ✗ No

### 6. 🎯 Port
**With validation:**
- Must be >= 1024 (non-reserved)
- Must be <= 65535 (valid range)
- Must be numeric

**Examples:**
```bash
APP_PORT=8080
DATABASE_PORT=5432
REDIS_PORT=6379
```

**Auto-suffix:** `_PORT`  
**Secret:** ✗ No

### 7. 📋 Array/List (NEW!)
**Features:**
- Comma-separated by default
- Custom separator support
- Validates each item
- Shows parsed count

**Examples:**
```bash
ALLOWED_IPS=192.168.1.1,192.168.1.2,192.168.1.3
TAGS=production,api,backend,v2
ALLOWED_ORIGINS=https://app.com,https://admin.app.com
PORTS=8080,9090,3000
```

**Auto-suffix:** `_LIST`  
**Secret:** Optional (can be marked as secret)  
**Separator:** Customizable (default: `,`)

### 8. 🔒 Generic Secret
**Features:**
- Non-empty validation
- Hidden input
- Marked as secret

**Examples:**
```bash
DATABASE_PASSWORD=super_secret_pass
WEBHOOK_SECRET=whsec_...
SIGNING_KEY=sk_live_...
ENCRYPTION_KEY=base64encoded...
```

**Auto-suffix:** `_SECRET`  
**Secret:** ✓ Yes

## 🔍 Validation Examples

### Port Validation

```
Enter value: 80
❌ Validation failed: Port 80 is reserved (must be >= 1024)
Try again? (y/n): y

Enter value: 99999
❌ Validation failed: Port 99999 is invalid (must be <= 65535)
Try again? (y/n): y

Enter value: 8080
✓ Validation passed
```

### URL Validation

```
Enter value: example.com
❌ Validation failed: Invalid URL format (must include scheme and domain)
Try again? (y/n): y

Enter value: https://api.example.com
✓ Validation passed
```

### Email Validation

```
Enter value: admin@
❌ Validation failed: Invalid email format: admin@
Try again? (y/n): y

Enter value: admin@example.com
✓ Validation passed
```

### API Key Validation

```
Enter value: short
❌ Validation failed: API key too short (minimum 10 characters)
Try again? (y/n): y

Enter value: sk-ant-api03-H9CNDeQukdI2LtonV9D3...
✓ Validation passed
```

## 📊 Array/List Support (NEW!)

### Basic Array

```bash
Select type: 7 (Array/List)
Variable name: ALLOWED_IPS

Enter values separated by ','
Example: value1,value2,value3

📋 Values: 192.168.1.1,192.168.1.2,192.168.1.3

📋 Parsed 3 items:
  1. 192.168.1.1
  2. 192.168.1.2
  3. 192.168.1.3

Confirm? (y/n): y
```

### Result in `.env`:
```bash
ALLOWED_IPS=192.168.1.1,192.168.1.2,192.168.1.3
```

### Result in `.env.metadata`:
```bash
ALLOWED_IPS_ARRAY=true
ALLOWED_IPS_SEPARATOR=,
ALLOWED_IPS_ADDED=2026-07-14T15:10:23.456789
```

### Using Arrays in Python:
```python
import os

# Get array value
ips_str = os.getenv('ALLOWED_IPS', '')
ips_list = [ip.strip() for ip in ips_str.split(',') if ip.strip()]

print(ips_list)
# ['192.168.1.1', '192.168.1.2', '192.168.1.3']
```

### Using Arrays in Bash:
```bash
# Load environment
source .env

# Split into array
IFS=',' read -ra IPS <<< "$ALLOWED_IPS"

# Iterate
for ip in "${IPS[@]}"; do
    echo "IP: $ip"
done
```

## 🔒 Secret Marking (NEW!)

### What Gets Marked as Secret:
- API Keys (🔑)
- SSH Keys (🔐)
- Access Tokens (🎫)
- Generic Secrets (🔒)

### Metadata Tracking:
```bash
# In .env.metadata:
OPENAI_API_KEY_SECRET=true
OPENAI_API_KEY_TYPE=API Key
OPENAI_API_KEY_ADDED=2026-07-14T15:05:23.123456
```

### Benefits:
1. **Documentation** - Know which variables are sensitive
2. **Tooling** - Scripts can identify secrets automatically
3. **Auditing** - Track when secrets were added
4. **Safety** - Avoid accidentally logging secrets

### Check if Variable is Secret:
```bash
# Using grep
grep "OPENAI_API_KEY_SECRET=true" .env.metadata

# In Python
with open('.env.metadata', 'r') as f:
    for line in f:
        if 'OPENAI_API_KEY_SECRET=true' in line:
            print("This is a secret!")
```

## ✅ Complete Workflow Example

### Add API Key with Validation

```
$ just add-credentials

======================================================================
🔐 Enhanced Credentials Manager (EnvMan-Inspired)
======================================================================

✨ Features: Validation • Arrays • Secret Tracking • Error Messages
🔒 All secrets are stored locally and gitignored.

Select credential type:

  1) 🔑 API Key          - Service API keys (with validation)
  2) 🔐 SSH Key         - SSH private key or passphrase
  3) 🎫 Access Token    - OAuth tokens, PAT
  4) 🌐 URL/Endpoint    - API endpoints (with URL validation)
  5) 📧 Email           - Email addresses (with validation)
  6) 🎯 Port            - Port numbers (with range validation)
  7) 📋 Array/List      - Comma-separated values
  8) 🔒 Generic Secret  - Any other secret value
  9) ❌ Exit

Enter choice (1-9): 1

Select environment:

  1) ✓ .env (default)
  2) ✓ .env.local (local)

Select environment (1-2): 2

Variable Name

Examples for 🔑 API Key:
  • OPENAI_API_KEY
  • CLAUDE_API_KEY
  • GITHUB_API_KEY

💡 Tip: Use UPPERCASE_WITH_UNDERSCORES format
        Common suffix: _API_KEY

Enter variable name: OPENAI_API_KEY

Value for OPENAI_API_KEY

Enter the api key
(Input will be hidden for security)

🔑 Value: ****************************

✓ Validation passed

Preview: sk-proj-Ab...YZ123
Confirm this value? (y/n): y

⏳ Adding to .env.local...

======================================================================
✓ Credential Added Successfully!
======================================================================

Summary:
  Type:        🔑 API Key
  Variable:    OPENAI_API_KEY
  Environment: .env.local
  Length:      51 characters
  Secret:      ✓ Marked as secret
  Validated:   ✓ Passed
  Timestamp:   2026-07-14 15:10:23

Usage:
  View:   envman view OPENAI_API_KEY
  Edit:   envman edit OPENAI_API_KEY "new-value"
  Delete: envman delete OPENAI_API_KEY

Security:
  ✓ Stored in gitignored .env.local
  ✓ Not committed to version control
  ✓ Marked as secret in metadata
  ✓ Available to local scripts only

💡 Tip: Reload terminal to load the new variable
   Run: set -a; source .env.local; set +a

Add another credential?
(y/n): n
```

## 🎯 Quick Command Reference

| Task | Command |
|------|---------|
| Add with validation | `just add-credentials` |
| Add basic (no validation) | `just add-credentials-basic` |
| View secret metadata | `cat .env.metadata` |
| Check if secret | `grep "VAR_SECRET=true" .env.metadata` |
| View credential | `envman view VAR_NAME` |
| Edit credential | `envman edit VAR_NAME "value"` |
| Delete credential | `envman delete VAR_NAME` |

## 📊 Metadata File Structure

`.env.metadata` tracks additional information:

```bash
# Secret markers
OPENAI_API_KEY_SECRET=true
OPENAI_API_KEY_TYPE=API Key
OPENAI_API_KEY_ADDED=2026-07-14T15:10:23.456789

# Array markers
ALLOWED_IPS_ARRAY=true
ALLOWED_IPS_SEPARATOR=,
ALLOWED_IPS_ADDED=2026-07-14T15:15:30.123456

# URL (not secret)
API_URL_TYPE=URL/Endpoint
API_URL_ADDED=2026-07-14T15:20:45.789012

# Port (not secret)
APP_PORT_TYPE=Port
APP_PORT_ADDED=2026-07-14T15:25:50.345678
```

## 🔧 Advanced Usage

### Custom Validation in Scripts

You can use the metadata to validate before using:

```python
#!/usr/bin/env python3
import os

def is_secret(var_name):
    """Check if variable is marked as secret"""
    with open('.env.metadata', 'r') as f:
        for line in f:
            if f"{var_name}_SECRET=true" in line:
                return True
    return False

def is_array(var_name):
    """Check if variable is an array"""
    with open('.env.metadata', 'r') as f:
        for line in f:
            if f"{var_name}_ARRAY=true" in line:
                return True
    return False

def get_array_separator(var_name):
    """Get separator for array variable"""
    with open('.env.metadata', 'r') as f:
        for line in f:
            if line.startswith(f"{var_name}_SEPARATOR="):
                return line.split('=', 1)[1].strip()
    return ','

# Usage
api_key = os.getenv('OPENAI_API_KEY')
if is_secret('OPENAI_API_KEY'):
    print("This is a secret - handle carefully!")

ips = os.getenv('ALLOWED_IPS', '')
if is_array('ALLOWED_IPS'):
    sep = get_array_separator('ALLOWED_IPS')
    ip_list = [ip.strip() for ip in ips.split(sep)]
    print(f"Found {len(ip_list)} IPs")
```

### List All Secrets

```bash
# Find all secrets
grep "_SECRET=true" .env.metadata | cut -d'_' -f1 | sort -u

# Output:
OPENAI_API_KEY
GITHUB_TOKEN
DATABASE_PASSWORD
```

### List All Arrays

```bash
# Find all arrays
grep "_ARRAY=true" .env.metadata | cut -d'_' -f1-2 | sort -u

# Output:
ALLOWED_IPS
TAGS
PORTS
```

## 🆚 Comparison: Basic vs Enhanced

| Feature | Basic | Enhanced |
|---------|-------|----------|
| Credential types | 4 | 8 |
| Validation | ✗ | ✓ (6 validators) |
| Arrays | ✗ | ✓ |
| Secret marking | ✗ | ✓ |
| Metadata tracking | ✗ | ✓ |
| Error messages | Basic | Enhanced |
| Port validation | ✗ | ✓ |
| URL validation | ✗ | ✓ |
| Email validation | ✗ | ✓ |
| Array parsing | ✗ | ✓ |

## 💡 Best Practices

### 1. Use Type-Specific Options

Don't use generic secret for everything:
```bash
# Good
ADMIN_EMAIL (use Email type with validation)
API_URL (use URL type with validation)
APP_PORT (use Port type with validation)

# Not ideal
ADMIN_EMAIL_SECRET (generic, no validation)
```

### 2. Leverage Array Support

For multiple values, use arrays:
```bash
# Good
ALLOWED_IPS=192.168.1.1,192.168.1.2,192.168.1.3

# Not ideal
ALLOWED_IP_1=192.168.1.1
ALLOWED_IP_2=192.168.1.2
ALLOWED_IP_3=192.168.1.3
```

### 3. Check Metadata

Before using sensitive data:
```bash
# Check if secret
if grep "OPENAI_API_KEY_SECRET=true" .env.metadata > /dev/null; then
    echo "Handle as secret"
fi
```

### 4. Validate Before Use

Even though values are validated on input, validate on use:
```python
port = int(os.getenv('APP_PORT', 8080))
if not 1024 <= port <= 65535:
    raise ValueError(f"Invalid port: {port}")
```

## 🔗 Related Documentation

- `ADD_CREDENTIALS_GUIDE.md` - Basic credentials guide
- `SECURITY.md` - Security best practices
- `README.md` - Main documentation
- `scripts/README.md` - Scripts documentation

## 📖 Rust EnvMan Reference

This implementation was inspired by the Rust EnvMan crate:
- **URL:** https://crates.io/crates/envman
- **Docs:** https://docs.rs/envman

**Key differences:**
- Python vs Rust
- Interactive vs Declarative (struct attributes)
- .env files vs Environment variables
- Metadata file vs Compile-time

**Shared concepts:**
- Validation functions
- Array/Vec support with separators
- Secret marking
- Enhanced error messages
- Type-specific handling

---

**EnvMan-inspired features for Python environment management!** 🚀
