# Environment Variable Description & Validation Guide

Complete guide for `env_describe.py` - get descriptions, validate variables, and ensure gitignore safety.

## 🎯 What It Does

1. **Describes** each environment variable with detailed information
2. **Validates** variable values against expected patterns
3. **Checks** gitignore safety before operations
4. **Provides** interactive help during setup
5. **Uses logic** (if/else/then/loops) to handle different variable types

## 🚀 Quick Commands

### Show Descriptions for All Variables

```bash
python3 scripts/env_describe.py describe .env.local
```

**Output:**
- Description of each variable
- Type (🔒 secret or ⚙️ config)
- Required vs optional
- Example values
- Gitignore safety check

### Explain Single Variable

```bash
python3 scripts/env_describe.py explain API_KEY
python3 scripts/env_describe.py explain DATABASE_PASSWORD
python3 scripts/env_describe.py explain APP_ENV
```

**Output:**
- Full description
- Type and requirement status
- Example values
- Detailed help text
- Validation pattern (if any)

### Validate Environment File

```bash
python3 scripts/env_describe.py validate .env.local
python3 scripts/env_describe.py validate .env.prod
```

**Output:**
- Gitignore safety check ✓/✗
- Line-by-line validation
- Issues with missing required values
- Pattern mismatches
- Summary of problems

### Check Gitignore Safety

```bash
python3 scripts/env_describe.py check
```

**Output:**
- Status of all standard .env files
- Which files are protected (🔒)
- Which files are exposed (⚠️)
- Overall safety score

### Interactive Fill (Smart Prompts)

```bash
python3 scripts/env_describe.py fill .env.example
python3 scripts/env_describe.py fill .env.example --output .env.prod
```

**Features:**
- Prompts for each variable with description
- Hidden input for secrets (🔒)
- Type `?` for detailed help on any variable
- Validates input in real-time
- Won't proceed if file isn't gitignored

## 📖 Variable Descriptions

### Automatically Documented Variables

| Variable | Type | Required | Description |
|----------|------|----------|-------------|
| **ACCESS_TOKEN** | 🔒 Secret | No | Access token for authenticated API requests |
| **API_KEY** | 🔒 Secret | No | Primary API key for external services |
| **API_SECRET** | 🔒 Secret | No | Secret key paired with API_KEY |
| **APP_ENV** | ⚙️ Config | Yes | Current environment (local\|dev\|prod) |
| **APP_NAME** | ⚙️ Config | Yes | Application name identifier |
| **DEBUG** | ⚙️ Config | No | Enable debug mode (true\|false) |
| **DATABASE_HOST** | ⚙️ Config | Yes | Database server hostname or IP |
| **DATABASE_PORT** | ⚙️ Config | Yes | Database server port number |
| **DATABASE_NAME** | ⚙️ Config | Yes | Name of database to connect to |
| **DATABASE_USER** | ⚙️ Config | Yes | Database username |
| **DATABASE_PASSWORD** | 🔒 Secret | Yes | Database password |
| **DATABASE_URL** | 🔒 Secret | No | Complete connection string |
| **SSH_KEY_PATH** | ⚙️ Config | No | Path to SSH private key |
| **SSH_PUBLIC_KEY_PATH** | ⚙️ Config | No | Path to SSH public key |

### Custom Variables

If a variable isn't in the list above, the system automatically:
- Detects if it's a secret (contains: SECRET, PASSWORD, TOKEN, KEY, PRIVATE)
- Marks it as 🔒 secret or ⚙️ config
- Generates appropriate description
- Applies smart validation

## 🔐 Security Logic (If/Else/Then)

### Logic 1: Gitignore Validation

```python
# Before ANY operation
if file_is_gitignored(env_file):
    ✓ proceed with operation
else:
    ⚠️ warn user
    if user_confirms():
        proceed with caution
    else:
        abort operation
```

**Example:**
```bash
python3 scripts/env_describe.py describe .env.prod

# Output if NOT gitignored:
⚠️  WARNING: .env.prod is NOT gitignored!
⚠️  This file should be in .gitignore!
```

### Logic 2: Variable Type Detection

```python
# For each variable
if contains_sensitive_keyword(key):
    type = "secret"
    use_hidden_input = true
    warn_about_commits = true
else:
    type = "config"
    use_normal_input = true
```

**Sensitive keywords:**
- SECRET
- PASSWORD
- TOKEN
- KEY (with API_, ACCESS_, etc.)
- PRIVATE

### Logic 3: Validation Loop

```python
while True:
    value = get_input(prompt)
    
    if value == '?':
        show_help()
        continue  # loop back to prompt
    
    is_valid, message = validate_pattern(value)
    
    if is_valid:
        break  # exit loop
    else:
        show_error(message)
        # loop continues for retry
```

### Logic 4: Required Field Logic

```python
for each variable in file:
    if variable_is_required() and value_is_empty():
        ✗ flag as error
        add_to_issues_list()
    elif variable_is_optional() and value_is_empty():
        ✓ mark as OK (optional)
    elif has_validation_pattern():
        if value_matches_pattern():
            ✓ mark as valid
        else:
            ✗ flag as pattern mismatch
```

### Logic 5: Pattern Matching

```python
# Database port validation
if variable == 'DATABASE_PORT':
    pattern = r'^\d+$'  # digits only
    if not matches(value, pattern):
        error("Port must be numeric")

# Environment validation
if variable == 'APP_ENV':
    pattern = r'^(local|dev|development|prod|production|staging|test)$'
    if not matches(value, pattern):
        error("Must be one of: local, dev, prod, etc.")

# Boolean fields
if variable == 'DEBUG':
    pattern = r'^(true|false|1|0|yes|no)$'
    if not matches(value, pattern):
        error("Must be: true, false, 1, 0, yes, or no")
```

## 🔄 Example Workflows

### Workflow 1: Check Before Adding Variables

```bash
# 1. Check if file is safe
python3 scripts/env_describe.py check

# 2. If safe, describe existing variables
python3 scripts/env_describe.py describe .env.local

# 3. Understand a variable before adding it
python3 scripts/env_describe.py explain NEW_API_KEY

# 4. Add the variable
envman --env local add NEW_API_KEY "your-key-here"

# 5. Validate the file
python3 scripts/env_describe.py validate .env.local
```

### Workflow 2: Interactive Setup with Validation

```bash
# 1. Start interactive fill
python3 scripts/env_describe.py fill .env.example --output .env.dev

# During setup:
#   - System shows description for each variable
#   - Type '?' for detailed help
#   - Secrets are hidden (🔒)
#   - Values are validated in real-time
#   - Required fields must be filled

# 2. After completion, validate
python3 scripts/env_describe.py validate .env.dev

# 3. Check gitignore
python3 scripts/env_describe.py check
```

### Workflow 3: Audit Existing Environment

```bash
# 1. Check which files exist
python3 scripts/env_setup.py list

# 2. Check gitignore safety
python3 scripts/env_describe.py check

# 3. Validate each environment
python3 scripts/env_describe.py validate .env.local
python3 scripts/env_describe.py validate .env.dev
python3 scripts/env_describe.py validate .env.prod

# 4. Get descriptions for any unclear variables
python3 scripts/env_describe.py describe .env.prod
```

## 🔍 Understanding the Output

### Describe Command Output

```
📍 File: .env.local
   Safety: .env.local is gitignored ✓

==================================================

🔒 API_KEY
   Description: Primary API key for external services
   Type: secret (optional)
   Example: sk_live_abc123xyz

⚙️ DATABASE_HOST
   Description: Database server hostname or IP
   Type: config (REQUIRED)
   Example: localhost|db.example.com|192.168.1.10
```

**Icons:**
- 🔒 = Secret (sensitive data, hidden input)
- ⚙️ = Config (regular configuration)
- ✓ = Safe (gitignored)
- ✗ = Unsafe (NOT gitignored)
- ⚠️ = Warning

### Validate Command Output

```
🔍 Validating: .env.local

✓ .env.local is gitignored ✓

Variable Validation:
==================================================
  ✓ Line 5: ACCESS_TOKEN
  ✓ Line 8: APP_ENV
  ✗ Line 12: DATABASE_PASSWORD - DATABASE_PASSWORD is required but empty
  ✗ Line 13: DATABASE_PORT - DATABASE_PORT is required but empty

==================================================

⚠️  Found 2 issue(s):
   Line 12: DATABASE_PASSWORD - DATABASE_PASSWORD is required but empty
   Line 13: DATABASE_PORT - DATABASE_PORT is required but empty
```

**Status:**
- ✓ = Valid
- ✗ = Invalid or missing
- Issue details show line number and reason

### Check Command Output

```
🔒 Gitignore Safety Check

Checking 9 standard environment files:

  🔒 ✓ SAFE       .env
  🔒 ✓ SAFE       .env.local
  ⚠️  ✗ EXPOSED   .env.secrets

Result: 8/9 files are properly gitignored

⚠️  WARNING: Some .env files are NOT protected!
   Run: python3 scripts/env_setup.py check
```

## 🎯 Use Cases

### Use Case 1: New Team Member

**Situation:** New developer needs to set up local environment

```bash
# 1. Show them what each variable means
python3 scripts/env_describe.py describe .env.example

# 2. Interactive setup with help
python3 scripts/env_describe.py fill .env.example --output .env.local

# 3. They can type '?' during setup for any confusing variable

# 4. Validate their setup
python3 scripts/env_describe.py validate .env.local
```

### Use Case 2: Production Deployment

**Situation:** Setting up production environment, must be perfect

```bash
# 1. Check gitignore first
python3 scripts/env_describe.py check

# 2. Review what each variable should be
python3 scripts/env_describe.py describe .env.example

# 3. Carefully fill production values
python3 scripts/env_describe.py fill .env.example --output .env.prod

# 4. Validate everything
python3 scripts/env_describe.py validate .env.prod

# 5. Double-check required fields are filled
grep -E "^[A-Z_]+=$" .env.prod  # Should return nothing
```

### Use Case 3: Security Audit

**Situation:** Ensure no secrets are exposed

```bash
# 1. Check all files are gitignored
python3 scripts/env_describe.py check

# 2. Validate each environment
for env in .env.local .env.dev .env.prod; do
  echo "Checking $env..."
  python3 scripts/env_describe.py validate $env
done

# 3. Check git status
git status | grep ".env"  # Should show nothing or only .env.example

# 4. Verify .gitignore
cat .gitignore | grep "\.env"
```

### Use Case 4: Documentation

**Situation:** Need to document what environment variables the app needs

```bash
# 1. Describe all variables in template
python3 scripts/env_describe.py describe .env.example > ENV_VARS.txt

# 2. Or explain specific ones for README
python3 scripts/env_describe.py explain DATABASE_URL
python3 scripts/env_describe.py explain API_KEY
```

## 🔧 Integration with Other Tools

### With env_manager.py

```bash
# Use env_describe to understand variables
python3 scripts/env_describe.py explain NEW_VAR

# Then use env_manager to add them
envman --env local add NEW_VAR "value"

# Validate after adding
python3 scripts/env_describe.py validate .env.local
```

### With env_setup.py

```bash
# Create environment with env_setup
python3 scripts/env_setup.py create --env dev

# Then describe what was created
python3 scripts/env_describe.py describe .env.dev

# Validate the result
python3 scripts/env_describe.py validate .env.dev
```

### With vault_bridge.py

```bash
# Get template from vault
python3 scripts/vault_bridge.py template Daily.md

# Describe env variables
python3 scripts/env_describe.py describe .env.local

# Document in vault
python3 scripts/vault_bridge.py note "Env setup" "Configured all variables"
```

## 📋 Complete Example Session

```bash
# Morning: Check everything is safe
$ python3 scripts/env_describe.py check
🔒 Gitignore Safety Check
Result: 9/9 files are properly gitignored
✓ All environment files are protected

# Need to add new API key - what is it?
$ python3 scripts/env_describe.py explain API_KEY
🔒 API_KEY
   Description: Primary API key for external services
   Type: secret (optional)
   Example: sk_live_abc123xyz
   Help: Main API key for third-party integrations. Never share or commit.

# Add it
$ envman --env dev add API_KEY "sk_dev_abc123"
✓ Added 'API_KEY' successfully.

# Validate the file
$ python3 scripts/env_describe.py validate .env.dev
✓ All variables validated successfully

# Get full description of the file
$ python3 scripts/env_describe.py describe .env.dev
# ... shows all variables with descriptions
```

## 💡 Pro Tips

1. **Always check first**: Run `check` before any operations
2. **Explain before adding**: Understand variables with `explain`
3. **Validate after changes**: Ensure nothing broke with `validate`
4. **Use '?' during fill**: Get help interactively
5. **Document patterns**: Use `describe` output for team docs

## 🆘 Troubleshooting

### "File is NOT gitignored" Warning

**Problem:** File isn't protected

**Solution:**
```bash
# Check what's in .gitignore
cat .gitignore | grep "\.env"

# Add missing pattern
echo ".env.yourfile" >> .gitignore

# Or run setup check
python3 scripts/env_setup.py check
```

### "Validation: required but empty"

**Problem:** Required field is missing

**Solution:**
```bash
# See what the field should contain
python3 scripts/env_describe.py explain FIELD_NAME

# Add the value
envman --env local add FIELD_NAME "correct_value"

# Or edit directly
nano .env.local
```

### "Doesn't match expected pattern"

**Problem:** Value format is wrong

**Solution:**
```bash
# Check the expected pattern
python3 scripts/env_describe.py explain FIELD_NAME

# Examples:
# APP_ENV must be: local, dev, prod
# DATABASE_PORT must be: numeric
# DEBUG must be: true or false
```

## 📚 Summary

The `env_describe.py` tool provides:

✅ **Descriptions** - Know what each variable does
✅ **Validation** - Ensure values are correct
✅ **Safety checks** - Verify gitignore protection
✅ **Smart logic** - Handles secrets vs configs differently
✅ **Interactive help** - Get guidance during setup
✅ **Pattern matching** - Validates value formats
✅ **Requirement tracking** - Enforces required fields

All with if/else/loop logic to ensure only gitignored files are modified and all values are valid!
