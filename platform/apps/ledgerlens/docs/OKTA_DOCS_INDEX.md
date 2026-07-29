# 📚 Okta Documentation Index

Complete index of all Okta authentication documentation for LedgerLens.

---

## 🚀 Quick Start

**New to Okta setup?** Start here:

1. **[OSAKA_OAKS_OKTA_SETUP.md](OSAKA_OAKS_OKTA_SETUP.md)** - Your organization's specific setup
2. **[setup-okta.sh](setup-okta.sh)** - Run the automated setup script
3. **[AUTH_TESTING_CHECKLIST.md](AUTH_TESTING_CHECKLIST.md)** - Test everything works

---

## 📖 Documentation Guide

### 🏢 Organization-Specific

**[OSAKA_OAKS_OKTA_SETUP.md](OSAKA_OAKS_OKTA_SETUP.md)**
- Osaka Oaks LLC specific configuration
- Your exact domain names and IDs
- Step-by-step setup for your org
- Troubleshooting for your environment
- **Start here if setting up for first time**

### 🌐 Domain Configuration

**[OKTA_DOMAIN_GUIDE.md](OKTA_DOMAIN_GUIDE.md)** ⭐ **NEW**
- Complete explanation of native vs custom domains
- Why two domains exist
- When to use which domain
- Common confusion explained
- Quick reference for domain usage
- **Read this if confused about domains**

### 🔧 CLI Corrections

**[OKTA_CLI_FIX.md](OKTA_CLI_FIX.md)**
- Summary of command corrections
- `--app-name` vs `--name` flag fix
- Native domain vs custom domain explanation
- Common errors and solutions
- Before/after examples
- **Read this if CLI commands fail**

### 📦 CLI Setup Guide

**[OKTA_CLI_SETUP.md](OKTA_CLI_SETUP.md)**
- Complete Okta CLI installation
- Step-by-step account creation
- Application setup walkthrough
- Environment configuration
- Production deployment
- **Complete manual setup guide**

### 📋 CLI Commands Reference

**[OKTA_CLI_COMMANDS.md](OKTA_CLI_COMMANDS.md)**
- All essential Okta CLI commands
- Application management
- User management
- Group management
- Quick reference card
- Helper scripts and aliases
- **Bookmark this for daily use**

### 🤖 Automated Setup

**[setup-okta.sh](setup-okta.sh)** ⚙️ **EXECUTABLE**
- Automated setup script
- Checks for Okta CLI
- Creates application
- Generates .env.local
- Sets up admin group
- **Run this to automate setup**

```bash
chmod +x setup-okta.sh
./setup-okta.sh
```

### 🔐 Authentication System

**[AUTH_SYSTEM_GUIDE.md](AUTH_SYSTEM_GUIDE.md)**
- Complete authentication architecture
- NextAuth.js with Okta integration
- Role-based access control (RBAC)
- Admin bypass system
- Backend verification
- API examples
- **Deep dive into auth system**

### ✅ Testing Guide

**[AUTH_TESTING_CHECKLIST.md](AUTH_TESTING_CHECKLIST.md)**
- Complete testing procedures
- All test scenarios
- Expected results
- Database verification
- Troubleshooting tips
- **Use this to verify everything works**

---

## 🎯 Use Cases

### "I need to set up Okta for the first time"

1. Read: [OSAKA_OAKS_OKTA_SETUP.md](OSAKA_OAKS_OKTA_SETUP.md)
2. Run: `./setup-okta.sh`
3. Test: [AUTH_TESTING_CHECKLIST.md](AUTH_TESTING_CHECKLIST.md)

### "I'm confused about domains"

1. Read: [OKTA_DOMAIN_GUIDE.md](OKTA_DOMAIN_GUIDE.md)
2. Reference: [OKTA_CLI_FIX.md](OKTA_CLI_FIX.md) (Custom domain section)

### "My CLI commands are failing"

1. Check: [OKTA_CLI_FIX.md](OKTA_CLI_FIX.md) (Common errors)
2. Verify: Domain is `integrator-6797994.okta.com`
3. Reference: [OKTA_CLI_COMMANDS.md](OKTA_CLI_COMMANDS.md) (Correct syntax)

### "I need to manage users/apps"

1. Reference: [OKTA_CLI_COMMANDS.md](OKTA_CLI_COMMANDS.md)
2. Quick help: `okta <command> --help`

### "I want to understand the auth system"

1. Read: [AUTH_SYSTEM_GUIDE.md](AUTH_SYSTEM_GUIDE.md)
2. Review: [OKTA_DOMAIN_GUIDE.md](OKTA_DOMAIN_GUIDE.md) (Integration points)

### "I'm deploying to production"

1. Reference: [OSAKA_OAKS_OKTA_SETUP.md](OSAKA_OAKS_OKTA_SETUP.md) (Production section)
2. Update: Redirect URIs in Okta app
3. Set: Vercel environment variables

---

## 📊 Documentation Map

```
┌─────────────────────────────────────────────────────┐
│  OKTA_DOCS_INDEX.md (You are here)                 │
│  Start here to find what you need                  │
└────────────────┬────────────────────────────────────┘
                 │
    ─────────────┼─────────────────────
    │            │                     │
    ▼            ▼                     ▼
┌─────────┐  ┌─────────┐        ┌──────────┐
│ Setup   │  │ Domain  │        │ Testing  │
│ Guide   │  │ Guide   │        │ Guide    │
└─────────┘  └─────────┘        └──────────┘
    │            │                     │
    │            │                     │
    ▼            ▼                     ▼
┌──────────────────────────────────────────┐
│  OSAKA_OAKS_OKTA_SETUP.md               │ ← Start
│  Your organization's specific setup      │
└──────────────────────────────────────────┘
              │
              ▼
┌──────────────────────────────────────────┐
│  OKTA_DOMAIN_GUIDE.md                   │ ← Read
│  Understand native vs custom domains    │
└──────────────────────────────────────────┘
              │
              ▼
┌──────────────────────────────────────────┐
│  setup-okta.sh                          │ ← Run
│  Automated setup script                 │
└──────────────────────────────────────────┘
              │
              ▼
┌──────────────────────────────────────────┐
│  AUTH_TESTING_CHECKLIST.md              │ ← Test
│  Verify everything works                │
└──────────────────────────────────────────┘
```

---

## 🔑 Key Information

### Your Okta Organization

```
Organization:    Osaka Oaks LLC
Native Domain:   integrator-6797994.okta.com (for CLI/API)
Custom Domain:   login.osakaoaks.org (for user logins)
Email Domain:    osakaoaks.org
Admin Console:   integrator-6797994-admin.okta.com/admin
```

### Correct CLI Usage

```bash
# ✅ CORRECT
okta login
Org URL: integrator-6797994.okta.com

okta apps create --app-name "LedgerLens"

# ❌ INCORRECT
okta login
Org URL: login.osakaoaks.org

okta apps create --name "LedgerLens"  # Wrong flag
okta apps create web --app-name "X"   # Wrong positional arg
```

---

## 📁 File Summary

| File | Size | Purpose | When to Use |
|------|------|---------|-------------|
| `OKTA_DOCS_INDEX.md` | Navigation | Find documentation | Start here |
| `OSAKA_OAKS_OKTA_SETUP.md` | Setup | Org-specific guide | First setup |
| `OKTA_DOMAIN_GUIDE.md` | Reference | Domain explanation | Domain confusion |
| `OKTA_CLI_FIX.md` | Troubleshooting | Command fixes | CLI errors |
| `OKTA_CLI_SETUP.md` | Tutorial | Complete setup | Manual setup |
| `OKTA_CLI_COMMANDS.md` | Reference | Command list | Daily use |
| `setup-okta.sh` | Script | Automation | Quick setup |
| `AUTH_SYSTEM_GUIDE.md` | Architecture | System design | Deep understanding |
| `AUTH_TESTING_CHECKLIST.md` | Testing | Verification | After setup |

---

## ⚡ Quick Commands

```bash
# Setup
./setup-okta.sh                     # Run automated setup

# Reference
cat OKTA_CLI_COMMANDS.md            # View command reference
cat OKTA_DOMAIN_GUIDE.md            # Understand domains

# Verify
okta org get                        # Check current org
cat ~/.okta/okta.yaml               # View CLI config
cat .env.local                      # View environment vars

# Test
pnpm dev                            # Start dev server
open http://localhost:3001/login    # Test login
```

---

## 🆘 Getting Help

### Common Issues

| Issue | Document | Section |
|-------|----------|---------|
| CLI command fails | `OKTA_CLI_FIX.md` | Common Errors |
| Domain confusion | `OKTA_DOMAIN_GUIDE.md` | Common Confusion |
| Setup not working | `OSAKA_OAKS_OKTA_SETUP.md` | Troubleshooting |
| Login fails | `AUTH_TESTING_CHECKLIST.md` | Troubleshooting |
| Need command syntax | `OKTA_CLI_COMMANDS.md` | Any section |

### Debug Checklist

- [ ] Using native domain: `integrator-6797994.okta.com`
- [ ] Using correct flag: `--app-name` (not `--name`)
- [ ] No positional args: Remove `web` from commands
- [ ] CLI logged in: Run `okta org get`
- [ ] Environment set: Check `.env.local` exists
- [ ] Dev server running: `pnpm dev` on port 3001

---

## 🔄 Update History

### Latest Updates (Corrected)

**2024** - Major corrections:
- ✅ Fixed CLI flags (`--app-name` instead of `--name`)
- ✅ Clarified domain usage (native vs custom)
- ✅ Updated all examples throughout docs
- ✅ Added domain explanation guide
- ✅ Corrected setup script

**Key Change:** Documented that `login.osakaoaks.org` is a **real, active custom domain** for user branding, but CLI/API must use native domain `integrator-6797994.okta.com`.

---

## 📞 Quick Links

**Admin Console:**
- https://integrator-6797994-admin.okta.com/admin

**Domain Configuration:**
- Admin Console → Customizations → Brands → Domains

**Authorization Servers:**
- Admin Console → Security → API → Authorization Servers

---

## ✅ Checklist for Success

Before you start coding:

- [ ] Read `OSAKA_OAKS_OKTA_SETUP.md`
- [ ] Understand native vs custom domains (`OKTA_DOMAIN_GUIDE.md`)
- [ ] Run `./setup-okta.sh`
- [ ] Verify `.env.local` created
- [ ] Test login works (`AUTH_TESTING_CHECKLIST.md`)
- [ ] Bookmark `OKTA_CLI_COMMANDS.md` for reference

---

## 🎉 You're Ready!

All documentation is corrected and ready to use. Pick the guide that matches your need and get started!

**Most common path:**
1. `OSAKA_OAKS_OKTA_SETUP.md` → Understand your setup
2. `setup-okta.sh` → Run automated configuration
3. `AUTH_TESTING_CHECKLIST.md` → Verify it works

**Happy coding!** 🚀
