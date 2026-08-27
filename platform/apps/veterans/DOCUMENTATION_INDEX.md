# VeteransConnect Documentation Index

**Quick reference for all documentation files**

---

## 📁 Documentation Structure

```
platform/apps/veterans/
│
├── 📘 Core Documentation
│   ├── README.md                          ⭐ Start here (overview, quick start)
│   ├── RUNBOOK.md                         ⭐ Operations guide (NEW)
│   ├── DOCUMENTATION_SUMMARY.md           📋 Navigation guide (NEW)
│   ├── DOCUMENTATION_INDEX.md             📋 This file (NEW)
│   └── ARCHITECTURE.md                    🏗️ System design
│
├── 🚀 Setup & Configuration
│   ├── ENV_VARIABLES_NEEDED.md           🔧 Environment variables
│   ├── OKTA_ENV_SETUP.md                 🔐 Okta setup guide
│   ├── LOGIN_GOV_ENV_SETUP.md            🔐 Login.gov setup guide
│   ├── OKTA_KEY_INFO.md                  🔑 Okta key details
│   ├── DOCKER.md                         🐳 Docker guide
│   └── QUICK_START_PORTAL.md             ⚡ Fast setup
│
├── 🏢 Government Contracting
│   ├── docs/GOVCON_BUILD_REFERENCE.md
│   ├── docs/COMPANY_INFORMATION.md
│   ├── docs/PRE_LAUNCH_CHECKLIST.md
│   └── GOVCON_LANDING_PAGE.md
│
├── 🔐 Identity & Authentication
│   ├── docs/IDENTITY_BROKER_SETUP.md
│   ├── docs/LOGIN_GOV_INTEGRATION_2026.md
│   ├── docs/OKTA_DEVELOPER_SETUP.md
│   ├── docs/IDENTITY_BROKER_QUICKSTART.md
│   └── SESSION_MANAGEMENT.md
│
├── 🎨 Design & UI/UX
│   ├── docs/DESIGN_SYSTEM.md
│   ├── docs/DESIGN_QUICK_START.md
│   ├── DESIGN_SYSTEM_DELIVERED.md
│   └── docs/UI_UX_DESIGN_REFERENCE.md
│
├── 🔌 Features & Integrations
│   ├── docs/CUSTOMER_PORTAL_SETUP.md      (16 VA APIs)
│   ├── docs/EDUCATION_INTEGRATION.md
│   ├── docs/SHIPPING_TRACKING_INTEGRATION.md
│   ├── INTEGRATIONS_DELIVERED.md
│   └── INTEGRATION_GUIDE.md
│
├── 🚢 Deployment & Operations
│   ├── PRODUCTION_DEPLOYMENT.md
│   ├── VERCEL_DEPLOYMENT.md
│   ├── docker-compose.prod.yml
│   ├── docker-compose.dev.yml
│   └── Makefile
│
└── 📚 Reference & Advanced
    ├── docs/ENHANCED_ARCHITECTURE.md
    ├── docs/NAVIGATION_GUIDE.md
    ├── docs/AI_INFERENCE_PROVIDERS.md
    ├── STACK_SETUP.md
    └── CI_LOCAL.md
```

---

## 🎯 Quick Access by Role

### 👨‍💻 Developers (New to Project)
**Start here:**
1. `README.md` - Overview and quick start
2. `ENV_VARIABLES_NEEDED.md` - Set up environment
3. `docs/IDENTITY_BROKER_SETUP.md` - Configure authentication

**Then review:**
- `ARCHITECTURE.md` - Understand system design
- `docs/DESIGN_SYSTEM.md` - UI/UX guidelines

---

### 🔧 DevOps / Operations
**Essential reading:**
1. **`RUNBOOK.md`** ⭐ - Complete operations guide
2. `PRODUCTION_DEPLOYMENT.md` - Deployment procedures
3. `DOCKER.md` - Container management

**For incidents:**
- `RUNBOOK.md` - Incident Response section
- `RUNBOOK.md` - Troubleshooting Guide section

---

### 🏢 Product / Business
**Key documents:**
1. `README.md` - What is VeteransConnect
2. `docs/GOVCON_BUILD_REFERENCE.md` - GovCon site overview
3. `docs/PRE_LAUNCH_CHECKLIST.md` - Launch readiness

---

### 🎨 Designers
**Design resources:**
1. `docs/DESIGN_SYSTEM.md` - Complete design system
2. `docs/DESIGN_QUICK_START.md` - Quick reference
3. `docs/UI_UX_DESIGN_REFERENCE.md` - Best practices

---

### 🔐 Security / Compliance
**Security documentation:**
1. `docs/IDENTITY_BROKER_SETUP.md` - Identity architecture
2. `docs/LOGIN_GOV_INTEGRATION_2026.md` - IAL2 implementation
3. `SESSION_MANAGEMENT.md` - Session security
4. `ARCHITECTURE.md` - Security principles

---

## 📖 Documentation by Task

### Setting Up Local Development
```
1. README.md - Quick Start section
2. ENV_VARIABLES_NEEDED.md
3. DOCKER.md
```

### Deploying to Production
```
1. RUNBOOK.md - Deployment Procedures
2. PRODUCTION_DEPLOYMENT.md
3. VERCEL_DEPLOYMENT.md (if using Vercel)
```

### Configuring Authentication
```
1. docs/IDENTITY_BROKER_SETUP.md
2. OKTA_ENV_SETUP.md
3. LOGIN_GOV_ENV_SETUP.md
```

### Troubleshooting Issues
```
1. RUNBOOK.md - Troubleshooting Guide
2. DOCKER.md - Container issues
3. ARCHITECTURE.md - Design context
```

### Adding New Features
```
1. ARCHITECTURE.md - Understand patterns
2. docs/DESIGN_SYSTEM.md - UI components
3. docs/NAVIGATION_GUIDE.md - Routing
```

---

## 🆕 Recently Added (August 18, 2026)

- ✅ **RUNBOOK.md** - Complete operations guide
- ✅ **DOCUMENTATION_SUMMARY.md** - Navigation helper
- ✅ **DOCUMENTATION_INDEX.md** - This file
- ✅ **README.md** - Major update with operations section

---

## 📝 Document Status

| Document | Status | Last Updated |
|----------|--------|--------------|
| `RUNBOOK.md` | ✅ Complete | Aug 18, 2026 |
| `README.md` | ✅ Complete | Aug 18, 2026 |
| `ARCHITECTURE.md` | ✅ Current | Aug 3, 2026 |
| `OKTA_ENV_SETUP.md` | ✅ Current | Aug 17, 2026 |
| `LOGIN_GOV_ENV_SETUP.md` | ✅ Current | Aug 17, 2026 |

---

## 🔗 External Links

### Identity Providers
- [Login.gov Developers](https://developers.login.gov)
- [Login.gov Partner Portal (Sandbox)](https://dashboard.int.identitysandbox.gov/)
- [ID.me Developer Portal](https://developer.id.me)
- [Okta Developer](https://developer.okta.com)

### VA Integration
- [VA API Platform](https://developer.va.gov)
- [VA API Sandbox](https://sandbox-api.va.gov)

### Standards & Compliance
- [NIST SP 800-63-3](https://pages.nist.gov/800-63-3/) - IAL/AAL definitions
- [WCAG 2.1](https://www.w3.org/WAI/WCAG21/quickref/) - Accessibility guidelines

### Deployment Platforms
- [Vercel](https://vercel.com)
- [Docker Hub](https://hub.docker.com)

---

**Quick Tip:** Use `Cmd+F` (Mac) or `Ctrl+F` (Windows) to search this file for specific topics!

---

**Last Updated:** August 18, 2026  
**Version:** 1.0.0
