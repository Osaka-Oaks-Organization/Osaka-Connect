# 📚 Documentation Index

Complete documentation for the Environment Management and GitLab CI/CD system.

---

## 🚀 Quick Start

| Document | Description |
|----------|-------------|
| [`QUICK_START.md`](QUICK_START.md) | Get started in 5 minutes |
| [`SETUP.md`](SETUP.md) | Complete setup guide |
| [`SETUP_SUMMARY.md`](SETUP_SUMMARY.md) | System overview and features |

---

## 🔐 Credentials & Security

| Document | Description |
|----------|-------------|
| [`ADD_CREDENTIALS_GUIDE.md`](ADD_CREDENTIALS_GUIDE.md) | Interactive credential management |
| [`ENV_TEMPLATE_GUIDE.md`](ENV_TEMPLATE_GUIDE.md) | Environment template reference |
| [`SECURITY.md`](SECURITY.md) | Security best practices |
| [`ZOD_CLI_GUIDE.md`](ZOD_CLI_GUIDE.md) | CLI with Zod-style validation |

---

## ⚙️ Environment Management

| Document | Description |
|----------|-------------|
| [`ENVMAN_FEATURES.md`](ENVMAN_FEATURES.md) | EnvMan features and usage |
| [`JUSTFILE_GUIDE.md`](JUSTFILE_GUIDE.md) | Just commands reference |
| [`SHELL_ALIASES.md`](SHELL_ALIASES.md) | Shell shortcuts and aliases |

---

## 📝 Obsidian Integration

| Document | Description |
|----------|-------------|
| [`OBSIDIAN_CLI_GUIDE.md`](OBSIDIAN_CLI_GUIDE.md) | Obsidian CLI complete guide |
| [`OBSIDIAN_FILE_CREATION.md`](OBSIDIAN_FILE_CREATION.md) | Create files programmatically |
| [`BRIDGE.md`](BRIDGE.md) | Bridge between repo and vault |

---

## 🧹 Code Quality

| Document | Description |
|----------|-------------|
| [`DEAD_CODE_GUIDE.md`](DEAD_CODE_GUIDE.md) | Dead code detection system |
| [`DEAD_CODE_CHECK_FINAL.md`](DEAD_CODE_CHECK_FINAL.md) | Issues resolved summary |
| [`KNIP_VS_PYTHON.md`](KNIP_VS_PYTHON.md) | Knip alternatives for Python |
| [`FIXES_APPLIED.md`](FIXES_APPLIED.md) | Bug fixes and improvements |

---

## 🚢 Deployment

| Document | Description |
|----------|-------------|
| [`PATH_TO_PROD_RUNBOOK.md`](PATH_TO_PROD_RUNBOOK.md) | Production deployment guide |
| [`DEPLOY_QUICK_REF.md`](DEPLOY_QUICK_REF.md) | Quick deployment reference |
| [`ORCHESTRATION_GUIDE.md`](ORCHESTRATION_GUIDE.md) | CI/CD orchestration |

---

## 📂 Documentation Structure

```
docs/
├── README.md                      # This file
│
├── 🚀 Quick Start
│   ├── QUICK_START.md
│   ├── SETUP.md
│   └── SETUP_SUMMARY.md
│
├── 🔐 Credentials & Security
│   ├── ADD_CREDENTIALS_GUIDE.md
│   ├── ENV_TEMPLATE_GUIDE.md
│   ├── SECURITY.md
│   └── ZOD_CLI_GUIDE.md
│
├── ⚙️ Environment Management
│   ├── ENVMAN_FEATURES.md
│   ├── JUSTFILE_GUIDE.md
│   └── SHELL_ALIASES.md
│
├── 📝 Obsidian Integration
│   ├── OBSIDIAN_CLI_GUIDE.md
│   ├── OBSIDIAN_FILE_CREATION.md
│   └── BRIDGE.md
│
├── 🧹 Code Quality
│   ├── DEAD_CODE_GUIDE.md
│   ├── DEAD_CODE_CHECK_FINAL.md
│   ├── KNIP_VS_PYTHON.md
│   └── FIXES_APPLIED.md
│
└── 🚢 Deployment
    ├── PATH_TO_PROD_RUNBOOK.md
    ├── DEPLOY_QUICK_REF.md
    └── ORCHESTRATION_GUIDE.md
```

---

## 🎯 Common Tasks

### Getting Started
1. Read [`QUICK_START.md`](QUICK_START.md)
2. Run `just setup`
3. Follow [`SETUP.md`](SETUP.md)

### Adding Credentials
1. Read [`ADD_CREDENTIALS_GUIDE.md`](ADD_CREDENTIALS_GUIDE.md)
2. Run `just add-credentials`

### Daily Workflows
- **Morning routine:** `morning` (see [`SHELL_ALIASES.md`](SHELL_ALIASES.md))
- **Check vault:** `obs-stats`
- **Check dead code:** `just check-dead-code`

### Deployment
1. Read [`PATH_TO_PROD_RUNBOOK.md`](PATH_TO_PROD_RUNBOOK.md)
2. Follow checklist in [`DEPLOY_QUICK_REF.md`](DEPLOY_QUICK_REF.md)

---

## 🔍 Finding Information

### By Topic

**Need to add API keys?**
→ [`ADD_CREDENTIALS_GUIDE.md`](ADD_CREDENTIALS_GUIDE.md)

**Setting up environments?**
→ [`ENVMAN_FEATURES.md`](ENVMAN_FEATURES.md)

**Using Obsidian CLI?**
→ [`OBSIDIAN_CLI_GUIDE.md`](OBSIDIAN_CLI_GUIDE.md)

**Deploying to production?**
→ [`PATH_TO_PROD_RUNBOOK.md`](PATH_TO_PROD_RUNBOOK.md)

**Finding dead code?**
→ [`DEAD_CODE_GUIDE.md`](DEAD_CODE_GUIDE.md)

**Shell shortcuts?**
→ [`SHELL_ALIASES.md`](SHELL_ALIASES.md)

---

## 📊 Statistics

- **Total guides:** 20
- **Quick starts:** 3
- **Security docs:** 4
- **Integration guides:** 3
- **Deployment guides:** 3
- **Code quality:** 4
- **Environment management:** 3

---

## 🔗 Related Resources

- **Main README:** [`../README.md`](../README.md)
- **Scripts:** [`../scripts/`](../scripts/)
- **Justfile:** [`../justfile`](../justfile)
- **Templates:** [`../.env.template`](../.env.template)

---

**Last updated:** 2026-07-15
