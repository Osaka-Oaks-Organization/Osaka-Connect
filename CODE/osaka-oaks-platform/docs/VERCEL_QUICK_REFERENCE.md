# 🚀 Vercel CLI Quick Reference

> Quick commands for listing and managing Vercel projects

**Last Updated:** 2026-07-16

---

## 🎯 Quick Commands

### **List All Projects**

```bash
# Using just command (recommended)
just vercel-ls

# Using Vercel CLI directly
vercel project ls
```

**Output:**
```
Project Name          Latest Deployment               Updated
my-app                https://my-app-xyz.vercel.app   2h ago
my-portfolio          https://my-portfolio.vercel.app 1d ago
api-service           https://api-service.vercel.app  3d ago
```

---

### **List Deployments**

```bash
# List deployments for current/linked project
just vercel-list

# List deployments for specific project
just vercel-list-project my-app

# Using Vercel CLI directly
vercel list
vercel list my-app
```

**Output:**
```
Age  Deployment                          Status   Duration  Username
2h   https://my-app-xyz.vercel.app       READY    45s       melvin
1d   https://my-app-abc.vercel.app       READY    42s       melvin
3d   https://my-app-def.vercel.app       READY    38s       melvin
```

---

### **Get All Info (Projects + Deployments)**

```bash
# Run comprehensive script
just vercel-projects
```

**Output:**
```
🚀 Vercel Projects and Deployments
================================================================================

✓ Logged in as: melvin.j.spiller@gmail.com

================================================================================

📦 All Vercel Projects
================================================================================

Project Name          Latest Deployment               Updated
my-app                https://my-app-xyz.vercel.app   2h ago
my-portfolio          https://my-portfolio.vercel.app 1d ago

================================================================================

🚀 Recent Deployments (current project)
================================================================================

Age  Deployment                          Status   Duration  Username
2h   https://my-app-xyz.vercel.app       READY    45s       melvin
```

---

## 📋 All Just Commands

| Command | Description |
|---------|-------------|
| `just vercel-projects` | Show all projects + deployments (comprehensive) |
| `just vercel-ls` | List all projects |
| `just vercel-list` | List deployments (current project) |
| `just vercel-list-project NAME` | List deployments for specific project |
| `just vercel-whoami` | Show current account |
| `just vercel-login` | Login to Vercel |
| `just vercel-switch TEAM` | Switch team/organization |
| `just vercel-inspect URL` | Inspect specific deployment |

---

## 🔧 Direct CLI Commands

### **Authentication**

```bash
# Login
vercel login

# Check who you're logged in as
vercel whoami

# Logout
vercel logout
```

---

### **List Projects**

```bash
# List all projects in your account
vercel project ls

# List all projects (alternative)
vercel ls --projects
```

---

### **List Deployments**

```bash
# List recent deployments for linked project
vercel list

# List deployments for specific project
vercel list my-app

# List deployments with metadata filter
vercel list --meta gitBranch=main
vercel list --meta env=production

# List with limit
vercel list --limit 10
```

---

### **Inspect Deployment**

```bash
# Get full details about a deployment
vercel inspect https://my-app-xyz.vercel.app

# Include build logs
vercel inspect https://my-app-xyz.vercel.app --logs

# Get deployment by ID
vercel inspect dpl_abc123xyz
```

---

### **Team Management**

```bash
# List available teams
vercel teams ls

# Switch to a team
vercel switch my-team

# Show current team
vercel whoami
```

---

### **Link Project**

```bash
# Link current directory to Vercel project
vercel link

# Link to specific project
vercel link --project my-app
```

---

## 🎯 Common Use Cases

### **Case 1: Find all my projects**

```bash
just vercel-ls
```

---

### **Case 2: Check deployments for a specific project**

```bash
just vercel-list-project my-app
```

---

### **Case 3: Get comprehensive overview**

```bash
just vercel-projects
```

---

### **Case 4: Inspect a failed deployment**

```bash
# List recent deployments
just vercel-list

# Inspect the failed one
just vercel-inspect https://my-app-failed.vercel.app
```

---

### **Case 5: Switch teams**

```bash
# See current account
just vercel-whoami

# Switch team
just vercel-switch my-company-team

# Verify
just vercel-whoami
```

---

## 📊 Project Information

### **What You Can See**

**From `vercel project ls`:**
- ✅ Project name
- ✅ Latest deployment URL
- ✅ Last update time
- ✅ Framework (if configured)

**From `vercel list`:**
- ✅ Deployment URL
- ✅ Deployment age
- ✅ Status (READY, ERROR, BUILDING)
- ✅ Build duration
- ✅ Who deployed it

**From `vercel inspect`:**
- ✅ Full deployment details
- ✅ Environment variables
- ✅ Build logs
- ✅ Git metadata (branch, commit)
- ✅ Build settings

---

## 🔍 Filtering & Searching

### **Filter by Branch**

```bash
vercel list --meta gitBranch=main
vercel list --meta gitBranch=develop
```

---

### **Filter by Environment**

```bash
vercel list --meta env=production
vercel list --meta env=preview
```

---

### **Limit Results**

```bash
vercel list --limit 5
vercel list --limit 20
```

---

### **Get Specific Deployment**

```bash
# By URL
vercel inspect https://my-app-xyz.vercel.app

# By deployment ID
vercel inspect dpl_abc123xyz
```

---

## 📖 Examples

### **Example 1: Morning Check**

```bash
# 1. Check which account you're using
just vercel-whoami

# 2. See all projects
just vercel-projects

# 3. Check specific project deployments
just vercel-list-project my-important-app
```

---

### **Example 2: Troubleshooting Failed Deployment**

```bash
# 1. List recent deployments
just vercel-list

# 2. Find the failed URL
# Output shows: https://my-app-failed.vercel.app (ERROR)

# 3. Inspect it
just vercel-inspect https://my-app-failed.vercel.app

# 4. View with logs
vercel inspect https://my-app-failed.vercel.app --logs
```

---

### **Example 3: Team Project Management**

```bash
# 1. Check current team
just vercel-whoami

# 2. Switch to work team
just vercel-switch work-team

# 3. List work projects
just vercel-ls

# 4. Switch back to personal
just vercel-switch personal
```

---

## 🚀 Installation

### **Install Vercel CLI**

```bash
# Using npm
npm install -g vercel

# Using yarn
yarn global add vercel

# Using pnpm
pnpm add -g vercel
```

---

### **Verify Installation**

```bash
vercel --version

# Should show: Vercel CLI 33.x.x or higher
```

---

### **Login**

```bash
just vercel-login

# or
vercel login
```

Follow the browser prompt to authenticate.

---

## 📚 Full Documentation

**Complete Vercel runbook:**
```
docs/runbooks/VERCEL_CLI_—_ADMIN_&_OWNER_RUNBOOK.md
```

**View it:**
```bash
open docs/runbooks/VERCEL_CLI_—_ADMIN_&_OWNER_RUNBOOK.md
```

---

## 🎯 Quick Start

**Run these 3 commands:**

```bash
# 1. Login (if not already)
just vercel-login

# 2. Check your account
just vercel-whoami

# 3. List all projects
just vercel-projects
```

---

## 💡 Tips

### **1. Use Just Commands**
```bash
# Easier to remember
just vercel-ls
just vercel-list

# Instead of
vercel project ls
vercel list
```

---

### **2. Check Account First**
```bash
# Always verify you're on the right account
just vercel-whoami
```

---

### **3. Link Projects Locally**
```bash
# In your project directory
vercel link
```

Then `just vercel-list` will show that project's deployments.

---

### **4. Use Inspect for Details**
```bash
# Get full deployment info
just vercel-inspect <url>
```

---

### **5. Filter for Efficiency**
```bash
# Production only
vercel list --meta env=production

# Main branch only
vercel list --meta gitBranch=main
```

---

## 🔐 Authentication

### **Check Login Status**

```bash
just vercel-whoami
```

**If not logged in:**
```
Error: Not authenticated
```

**If logged in:**
```
melvin.j.spiller@gmail.com
```

---

### **Login/Logout**

```bash
# Login
just vercel-login

# Logout
vercel logout

# Re-login
just vercel-login
```

---

## 📊 Output Formats

### **Projects List**

```
Project Name          Latest Deployment               Updated
my-app                https://my-app-xyz.vercel.app   2h ago
my-portfolio          https://portfolio.vercel.app    1d ago
```

---

### **Deployments List**

```
Age  Deployment                          Status   Duration  Username
2h   https://my-app-xyz.vercel.app       READY    45s       melvin
1d   https://my-app-abc.vercel.app       READY    42s       melvin
```

---

### **Inspect Output**

```json
{
  "id": "dpl_abc123xyz",
  "url": "my-app-xyz.vercel.app",
  "name": "my-app",
  "state": "READY",
  "creator": {
    "username": "melvin"
  },
  "meta": {
    "gitCommitRef": "main",
    "gitCommitSha": "abc123..."
  }
}
```

---

## ⚡ Shortcuts

```bash
# Quick checks
alias vc='just vercel-whoami'
alias vl='just vercel-ls'
alias vd='just vercel-list'
alias vp='just vercel-projects'

# Add to your .zshrc for permanent shortcuts
```

---

**Start exploring:** `just vercel-projects` 🚀
