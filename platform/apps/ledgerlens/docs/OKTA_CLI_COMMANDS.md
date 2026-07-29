# 🎯 Okta CLI Quick Reference

Essential Okta CLI commands for managing LedgerLens authentication.

---

## 📦 Installation

```bash
# macOS
brew install --cask oktadeveloper/tap/okta

# Linux
curl https://raw.githubusercontent.com/okta/okta-cli/master/cli/src/main/scripts/install.sh | bash

# Windows (Chocolatey)
choco install okta

# Verify
okta --version
```

---

## 🔐 Authentication

```bash
# Register new Okta account
okta register

# Login to Okta org
okta login

# Logout
okta logout

# Check current org
okta org get
```

---

## 📱 Application Management

### Create Application

```bash
# Create Web OIDC app (interactive)
okta apps create

# Create Web app with specific settings
# ✅ Use --app-name (not --name), no positional argument
okta apps create \
  --app-name "LedgerLens" \
  --redirect-uri "http://localhost:3001/api/auth/callback/okta" \
  --post-logout-redirect-uri "http://localhost:3001"

# Create SPA application (if needed)
okta apps create \
  --app-name "MyApp" \
  --redirect-uri "http://localhost:3000/callback"
```

### List & View Applications

```bash
# List all applications
okta apps list

# Get specific app details
okta apps get <app-id>

# Get app by name
okta apps list | grep "LedgerLens"
```

### Update Application

```bash
# Add production redirect URI
okta apps update <app-id> \
  --redirect-uri "http://localhost:3001/api/auth/callback/okta" \
  --redirect-uri "https://ledgerlens.vercel.app/api/auth/callback/okta"

# Update app name
okta apps update <app-id> --app-name "LedgerLens Production"
```

### Delete Application

```bash
# Delete application
okta apps delete <app-id>
```

---

## 👥 User Management

### Create Users

```bash
# Create user interactively
okta users create

# Create user with details
okta users create \
  --email "john@example.com" \
  --first-name "John" \
  --last-name "Doe"
```

### List & View Users

```bash
# List all users
okta users list

# List with limit
okta users list --limit 50

# Get user by ID
okta users get <user-id>

# Get user by email
okta users get john@example.com

# Search users
okta users list --query "john"
```

### Update Users

```bash
# Update user profile
okta users update <user-id> \
  --first-name "John" \
  --last-name "Smith"

# Activate user
okta users activate <user-id>

# Deactivate user
okta users deactivate <user-id>

# Suspend user
okta users suspend <user-id>

# Reset password
okta users reset-password <user-id>
```

### Delete Users

```bash
# Deactivate first
okta users deactivate <user-id>

# Then delete
okta users delete <user-id>
```

---

## 👨‍👩‍👧‍👦 Group Management

### Create Groups

```bash
# Create group interactively
okta groups create

# Create group with details
okta groups create \
  --name "admins" \
  --description "System Administrators"

# Create multiple groups
okta groups create --name "users" --description "Regular Users"
okta groups create --name "readonly" --description "Read-only Users"
```

### List & View Groups

```bash
# List all groups
okta groups list

# Get group details
okta groups get <group-id>

# Search groups
okta groups list --query "admin"
```

### Manage Group Members

```bash
# Add user to group
okta groups add-user <group-id> <user-id>

# Remove user from group
okta groups remove-user <group-id> <user-id>

# List group members
okta groups list-users <group-id>
```

### Delete Groups

```bash
# Delete group
okta groups delete <group-id>
```

---

## 🔑 Authorization Server Management

### View Authorization Servers

```bash
# List authorization servers
okta authz-servers list

# Get default auth server
okta authz-servers get default

# Get specific auth server
okta authz-servers get <auth-server-id>
```

### Update Authorization Server

```bash
# Update to include groups in token
okta authz-servers update default \
  --group-claim-name "groups" \
  --group-claim-type "groups"
```

---

## 🎯 Quick Workflows

### Complete Setup from Scratch

```bash
# 1. Install Okta CLI
brew install --cask oktadeveloper/tap/okta

# 2. Register (if new)
okta register

# 3. Login (use native *.okta.com domain)
okta login

# 4. Create app (use --app-name, not --name)
okta apps create \
  --app-name "LedgerLens" \
  --redirect-uri "http://localhost:3001/api/auth/callback/okta"

# 5. Create admin group
okta groups create --name "admins" --description "Administrators"

# 6. Add yourself to admin group
okta groups add-user <group-id> <your-user-id>
```

### Add Production URLs

```bash
# Get your app ID
APP_ID=$(okta apps list | grep "LedgerLens" | grep -o 'id: [^,]*' | cut -d' ' -f2)

# Update redirect URIs
okta apps update $APP_ID \
  --redirect-uri "http://localhost:3001/api/auth/callback/okta" \
  --redirect-uri "https://ledgerlens.vercel.app/api/auth/callback/okta" \
  --post-logout-redirect-uri "http://localhost:3001" \
  --post-logout-redirect-uri "https://ledgerlens.vercel.app"
```

### Create Test Users

```bash
# Create test user
okta users create \
  --email "test@example.com" \
  --first-name "Test" \
  --last-name "User"

# Get user ID from output
USER_ID="<user-id-from-output>"

# Add to users group
okta groups add-user <users-group-id> $USER_ID
```

### Configure Groups Claim

```bash
# Update default auth server to include groups
okta authz-servers update default \
  --description "Default Authorization Server with Groups"

# Add groups claim (via Admin Console is easier)
# Go to: Security → API → Authorization Servers → default → Claims
# Add Claim: name=groups, type=groups, filter=.*, include in ID Token
```

---

## 🔍 Debugging Commands

### Check Current Configuration

```bash
# View current org
okta org get

# View stored credentials
cat ~/.okta/okta.yaml

# Check app configuration
okta apps get <app-id>

# Check user details
okta users get <user-id>

# Check group membership
okta groups list-users <group-id>
```

### Test API Access

```bash
# Get current access token (requires additional setup)
okta token get --scope "openid profile email"
```

---

## 🚀 Automation Scripts

### Create Admin User Script

```bash
#!/bin/bash
# create-admin.sh

# Create admin user
USER_OUTPUT=$(okta users create \
  --email "$1" \
  --first-name "$2" \
  --last-name "$3")

USER_ID=$(echo "$USER_OUTPUT" | grep -o 'id: [^,]*' | cut -d' ' -f2)

# Get admin group ID
GROUP_ID=$(okta groups list | grep "admins" | grep -o 'id: [^,]*' | cut -d' ' -f2)

# Add to admin group
okta groups add-user $GROUP_ID $USER_ID

echo "Admin user created: $USER_ID"
```

**Usage:**
```bash
chmod +x create-admin.sh
./create-admin.sh "admin@example.com" "Admin" "User"
```

### Bulk Add Users to Group

```bash
#!/bin/bash
# add-users-to-group.sh

GROUP_ID=$1
shift

for USER_EMAIL in "$@"; do
  USER_ID=$(okta users get "$USER_EMAIL" | grep -o 'id: [^,]*' | cut -d' ' -f2)
  okta groups add-user $GROUP_ID $USER_ID
  echo "Added $USER_EMAIL to group"
done
```

**Usage:**
```bash
./add-users-to-group.sh <group-id> user1@example.com user2@example.com
```

---

## 📊 Useful Queries

### Find User by Email

```bash
okta users list | grep "john@example.com"
```

### Get All Admins

```bash
# Get admin group ID
ADMIN_GROUP=$(okta groups list | grep "admins" | grep -o 'id: [^,]*' | cut -d' ' -f2)

# List members
okta groups list-users $ADMIN_GROUP
```

### Count Users

```bash
okta users list --limit 1000 | grep "id:" | wc -l
```

### List All App Names

```bash
okta apps list | grep "name:" | cut -d' ' -f2-
```

---

## 🔧 Configuration Files

### Okta Config Location

```bash
# View Okta CLI config
cat ~/.okta/okta.yaml

# Contains:
# - Okta org URL
# - API token
# - Current profile
```

### Environment Variables

```bash
# Set Okta org URL
export OKTA_ORG_URL=https://dev-123456.okta.com

# Set API token
export OKTA_API_TOKEN=your_api_token
```

---

## 🆘 Help Commands

```bash
# General help
okta --help

# App commands help
okta apps --help

# User commands help
okta users --help

# Group commands help
okta groups --help

# Specific command help
okta apps create --help
```

---

## 🌐 Web Console Access

### Open Admin Console

```bash
# Get your org URL
ORG_URL=$(okta org get | grep "url:" | cut -d' ' -f2)

# Open in browser
open "${ORG_URL}/admin/dashboard"

# Or use shortcut
okta admin
```

### Direct Links

```bash
# Applications
open "${ORG_URL}/admin/apps/active"

# Users
open "${ORG_URL}/admin/users"

# Groups
open "${ORG_URL}/admin/groups"

# Security (Auth Servers)
open "${ORG_URL}/admin/access/api/authorization-servers"
```

---

## 📚 Documentation Links

- **Okta CLI GitHub:** https://github.com/okta/okta-cli
- **Okta CLI Docs:** https://cli.okta.com
- **Okta Developer:** https://developer.okta.com
- **REST API Reference:** https://developer.okta.com/docs/reference/

---

## 💡 Pro Tips

### Use Shell Aliases

Add to `~/.bashrc` or `~/.zshrc`:

```bash
# Okta shortcuts
alias okta-apps='okta apps list'
alias okta-users='okta users list'
alias okta-groups='okta groups list'
alias okta-admin='open $(okta org get | grep url | cut -d" " -f2)/admin'
```

### Save Common IDs

```bash
# Save in environment
export LEDGERLENS_APP_ID="<app-id>"
export ADMIN_GROUP_ID="<group-id>"

# Use in commands
okta apps get $LEDGERLENS_APP_ID
okta groups list-users $ADMIN_GROUP_ID
```

### Create Helper Functions

```bash
# Add to ~/.bashrc
okta-add-admin() {
  USER_ID=$(okta users get "$1" | grep -o 'id: [^,]*' | cut -d' ' -f2)
  GROUP_ID=$(okta groups list | grep "admins" | grep -o 'id: [^,]*' | cut -d' ' -f2)
  okta groups add-user $GROUP_ID $USER_ID
  echo "Added $1 to admins group"
}

# Usage: okta-add-admin "user@example.com"
```

---

## ✅ Quick Reference Card

```bash
# AUTHENTICATION
okta login                              # Login to Okta
okta logout                             # Logout
okta org get                            # Check current org

# APPLICATIONS
okta apps create --app-name "X"         # Create OIDC app
okta apps list                          # List all apps
okta apps get <app-id>                  # Get app details
okta apps update <app-id> --app-name "X"# Update app

# USERS
okta users create                       # Create user
okta users list                         # List users
okta users get <user-id>                # Get user details
okta users activate <user-id>           # Activate user
okta users deactivate <user-id>         # Deactivate user

# GROUPS
okta groups create --name "X"           # Create group
okta groups list                        # List groups
okta groups add-user <g-id> <u-id>      # Add user to group
okta groups list-users <group-id>       # List group members

# HELP
okta --help                             # General help
okta <command> --help                   # Command help
```

---

**Save this as a bookmark!** 📖
