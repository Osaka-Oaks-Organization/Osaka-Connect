# 🚀 Platform Monorepo Setup Guide

> Complete guide to scaffolding and setting up the OsakaOaks platform monorepo

**Last Updated:** 2026-07-16

---

## 📋 Overview

The platform monorepo contains:
- **5 apps** - Deployable applications (each = 1 Vercel project)
- **7 packages** - Shared libraries
- **Docs** - Documentation
- **Infra** - Infrastructure as code (OpenTofu - Week 9)

---

## 🎯 Quick Start

### **Step 1: Scaffold the Structure**

```bash
# Run the scaffold script
just scaffold-platform

# Or manually
bash scripts/scaffold-platform.sh
```

This creates the complete `platform/` directory with:
- All directory structure
- All configuration files
- Package.json files for all apps/packages
- TypeScript configurations
- ESLint configurations
- Git hooks
- CI/CD pipeline
- Documentation

---

### **Step 2: Install Dependencies**

```bash
cd platform
pnpm install
```

---

### **Step 3: Verify Setup**

```bash
# Check all packages
pnpm run type-check

# Run tests
pnpm run test

# Lint
pnpm run lint
```

---

### **Step 4: Start Development**

```bash
# Run all apps in dev mode
pnpm dev

# Or run specific app
cd apps/nihongo
pnpm dev
```

---

## 🏗️ Architecture

### **Apps (5 Deployable Units)**

#### 1. **ledgerlens** (`apps/ledgerlens/`)
- **URL:** app.osakaoaks.org
- **Purpose:** Finance tracking app
- **Tech:** Next.js + Vercel
- **Structure:** Standard 5-layer (app/domain/infra/ports/ui)

#### 2. **nihongo** (`apps/nihongo/`)
- **URL:** shiritori.osakaoaks.org
- **Purpose:** Japanese language learning (shiritori + practice MERGED)
- **Tech:** Next.js + Firebase + Vercel
- **Firebase:** ✅ (Firestore, Auth, Hosting)
- **Structure:**
  - `domain/kana/` - Mora engine (コーヒー → い)
  - `domain/shiritori/` - Game rules (PURE logic)
  - `domain/srs/` - Spaced repetition system
  - `domain/profile/` - Per-app logic (NEVER shared)
  - `infra/` - Firebase integration (ONLY here)
  - `ui/game/` - Shiritori UI
  - `ui/practice/` - Practice UI

#### 3. **vc-staff** (`apps/vc-staff/`)
- **URL:** staff.osakaoaks.org
- **Purpose:** Staff management portal
- **Tech:** Next.js + Vercel
- **Structure:** Standard 5-layer

#### 4. **veterans** (`apps/veterans/`)
- **URL:** [Custom domain] (PUBLIC site)
- **Purpose:** Veteran services (IAL2 identity verification)
- **Tech:** Next.js + Firebase + Vercel
- **Firebase:** ✅ (Auth, Firestore)
- **Special:** Contains `api/` directory - the ONLY backend in repo
- **Auth:** login.gov + ID.me (IAL2 compliance)
- **Structure:**
  - `api/auth/` - OAuth endpoints for login.gov & ID.me
  - Standard 5-layer frontend

#### 5. **www** (`apps/www/`)
- **URL:** osakaoaks.org
- **Purpose:** Public business website
- **Tech:** Next.js + Vercel
- **Structure:** Standard 5-layer

---

### **Packages (Shared Libraries)**

#### 1. **@platform/access** (`packages/access/`)
- **Purpose:** Authorization (PURE, source-agnostic)
- **Rule:** No Firebase, no React - pure logic
- **Exports:** `AccessPolicy`, `canRead()`, `canWrite()`

#### 2. **@platform/audit** (`packages/audit/`)
- **Purpose:** Audit logging for regulated data
- **Consumers:** 3+ apps (earns its place)
- **Exports:** `AuditLog`, `logAudit()`

#### 3. **@platform/auth-federal** (`packages/auth-federal/`)
- **Purpose:** login.gov + ID.me integration
- **Consumer:** `veterans` app only
- **Note:** A WALL, not for sharing
- **Exports:** OIDC helpers, token validation

#### 4. **@platform/auth-org** (`packages/auth-org/`)
- **Purpose:** Firebase Auth + custom claims
- **Consumers:** `nihongo`, `veterans`, `vc-staff`
- **Exports:**
  - `admin.ts` - Server-side auth (set custom claims)
  - `client.ts` - Client-side auth (signIn, signOut)
  - `claims.ts` - Custom claims types & validation

#### 5. **@platform/config** (`packages/config/`)
- **Purpose:** Shared configurations
- **Contents:**
  - `eslint/` - ESLint configs
    - `index.js` - Standard config
    - `pure-domain.js` - Domain layer enforcer (blocks Firebase/React imports)
  - `tailwind/` - Tailwind config
  - `tsconfig/` - Base TypeScript config
- **Note:** Shared from day one

#### 6. **@platform/firebase** (`packages/firebase/`)
- **Purpose:** Firebase client utilities
- **Consumers:** Apps with Firebase
- **Exports:** Firestore helpers, Auth wrappers

#### 7. **@platform/ui** (`packages/ui/`)
- **Purpose:** Shared UI components
- **Rule:** Rule of three (3+ consumers to earn place)
- **Status:** EMPTY until 3+ apps need same component

---

## 📂 Directory Structure

```
platform/
├── .githooks/
│   └── pre-push                     # Lint + type-check + test before push
├── apps/
│   ├── ledgerlens/                  # app.osakaoaks.org
│   ├── nihongo/                     # shiritori + practice MERGED
│   │   ├── src/
│   │   │   ├── domain/              # PURE - no Firebase, no React
│   │   │   │   ├── kana/            # Mora engine
│   │   │   │   ├── profile/         # Per-app (NEVER shared)
│   │   │   │   ├── shiritori/       # Game rules
│   │   │   │   └── srs/             # Spaced repetition
│   │   │   ├── infra/               # Firebase ONLY here
│   │   │   └── ui/
│   │   │       ├── game/            # Shiritori UI
│   │   │       └── practice/        # Practice UI
│   │   ├── .firebaserc
│   │   └── firebase.json
│   ├── vc-staff/                    # staff.osakaoaks.org
│   ├── veterans/                    # PUBLIC, IAL2
│   │   ├── api/                     # ONLY backend in repo
│   │   │   └── auth/                # login.gov + ID.me
│   │   ├── .firebaserc
│   │   └── firebase.json
│   └── www/                         # osakaoaks.org
├── packages/
│   ├── access/                      # PURE authorization
│   ├── audit/                       # Audit logging
│   ├── auth-federal/                # login.gov + ID.me
│   ├── auth-org/                    # Firebase Auth
│   ├── config/                      # ESLint, TS, Tailwind
│   ├── firebase/                    # Firebase utils
│   └── ui/                          # Shared components (rule of 3)
├── docs/
│   ├── BREAK-GLASS.md               # Emergency procedures
│   └── CLIENT-IDS.md                # Project IDs, OAuth clients
├── infra/                           # OpenTofu (Week 9)
│   ├── envs/prod/
│   └── modules/
├── .envrc                           # Direnv config
├── .gitignore
├── .gitlab-ci.yml                   # CI/CD pipeline
├── package.json                     # Root package.json
├── pnpm-workspace.yaml              # Workspace config
├── tsconfig.json                    # Root TS config
└── turbo.json                       # Turbo config
```

---

## 🎨 Architecture Principles

### **1. Domain Layer is PURE**

```typescript
// ❌ WRONG - Domain importing Firebase
import { firestore } from 'firebase/firestore';

// ✅ CORRECT - Domain is pure logic
export function calculateScore(word: string): number {
  return word.length * 10;
}
```

**Enforced by:** `packages/config/eslint/pure-domain.js`

---

### **2. Infrastructure Isolation**

Firebase lives **ONLY** in `infra/`:

```
apps/nihongo/
├── src/
│   ├── domain/              # PURE - no Firebase
│   ├── infra/               # Firebase ONLY here
│   │   ├── auth.ts          # Firebase Auth wrapper
│   │   └── db.ts            # Firestore wrapper
│   └── ui/                  # React components
```

---

### **3. Per-App Boundaries**

Profile logic stays in-app, **NEVER** shared:

```
apps/nihongo/
├── src/
│   ├── domain/
│   │   └── profile/         # Nihongo-specific profile
│   │       ├── rules.ts     # Profile validation rules
│   │       └── types.ts     # Profile types
```

**Why?** Different apps have different profile needs. Sharing creates coupling.

---

### **4. Rule of Three**

Packages earn their place:

```
packages/ui/                 # EMPTY until 3+ consumers
```

Only create shared package when:
1. Used by 3+ apps
2. Logic is identical across consumers
3. Maintenance burden is worth it

---

## ⚙️ Configuration

### **Root `package.json`**

```json
{
  "name": "platform",
  "private": true,
  "scripts": {
    "dev": "turbo run dev",
    "build": "turbo run build",
    "test": "turbo run test",
    "lint": "turbo run lint"
  },
  "engines": {
    "node": ">=20.0.0",
    "pnpm": ">=9.0.0"
  },
  "packageManager": "pnpm@9.4.0"
}
```

---

### **Workspace Config (`pnpm-workspace.yaml`)**

```yaml
packages:
  - 'apps/*'
  - 'packages/*'
```

---

### **Turbo Config (`turbo.json`)**

```json
{
  "pipeline": {
    "build": {
      "dependsOn": ["^build"],
      "outputs": [".next/**", "dist/**"]
    },
    "dev": {
      "cache": false,
      "persistent": true
    },
    "test": {
      "dependsOn": ["^build"]
    }
  }
}
```

---

## 🔧 Per-App Configuration

Each app has:

### **`package.json`**

```json
{
  "name": "@platform/nihongo",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "test": "vitest"
  },
  "dependencies": {
    "next": "^14.2.0",
    "react": "^18.3.0"
  },
  "devDependencies": {
    "@platform/config": "workspace:*"
  }
}
```

---

### **`tsconfig.json`**

```json
{
  "extends": "@platform/config/tsconfig/base.json",
  "compilerOptions": {
    "baseUrl": ".",
    "paths": {
      "@/*": ["./src/*"]
    }
  }
}
```

---

### **`.eslintrc.cjs`**

```javascript
module.exports = {
  extends: ['@platform/config/eslint'],
  root: true,
};
```

---

### **`.envrc`** (direnv)

```bash
# Load platform root
source_up

# App-specific vars
export APP_NAME="nihongo"
dotenv_if_exists .env.local
```

---

### **`.projectrc`**

```bash
PROJECT_NAME="nihongo"
PROJECT_TYPE="nextjs"
DEPLOY_TARGET="vercel"
```

---

## 🔥 Firebase Apps

Apps with Firebase (`nihongo`, `veterans`) have additional files:

### **`.firebaserc`**

```json
{
  "projects": {
    "default": "nihongo-prod"
  }
}
```

---

### **`firebase.json`**

```json
{
  "firestore": {
    "rules": "firestore.rules",
    "indexes": "firestore.indexes.json"
  },
  "hosting": {
    "public": "out",
    "ignore": ["firebase.json", "**/.*", "**/node_modules/**"]
  }
}
```

---

### **`firestore.rules`**

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if false;
    }
  }
}
```

---

## 🚀 Development Workflow

### **Start All Apps**

```bash
cd platform
pnpm dev
```

Runs all apps concurrently with Turbo.

---

### **Work on Single App**

```bash
cd platform/apps/nihongo
pnpm dev
```

---

### **Run Tests**

```bash
# All tests
pnpm test

# Specific app
cd apps/nihongo
pnpm test

# Watch mode
pnpm test -- --watch
```

---

### **Type Check**

```bash
# All packages
pnpm run type-check

# Specific app
cd apps/nihongo
pnpm run type-check
```

---

### **Lint**

```bash
# All packages
pnpm lint

# Specific app
cd apps/nihongo
pnpm lint
```

---

## 📦 Adding Dependencies

### **App-Specific Dependency**

```bash
cd apps/nihongo
pnpm add firebase
```

---

### **Shared Dependency (to package)**

```bash
cd packages/auth-org
pnpm add firebase-admin
```

---

### **Workspace Dependency**

```bash
cd apps/nihongo
pnpm add @platform/auth-org
```

Auto-resolves to `workspace:*`.

---

## 🎯 Deployment

### **Vercel (Automatic)**

Git integration enabled:
- Push to `main` → deploys to production
- Push to feature branch → preview deployment

---

### **Manual Deploy**

```bash
cd apps/nihongo
vercel deploy --prod
```

---

### **CI/CD Pipeline**

`.gitlab-ci.yml` configured:

```yaml
stages:
  - test
  - build
  - deploy

test:
  script:
    - pnpm run lint
    - pnpm run type-check
    - pnpm run test

deploy:nihongo:
  only:
    - main
  script:
    - cd apps/nihongo
    - npx vercel --prod --token=$VERCEL_TOKEN
```

---

## 🔐 Environment Variables

### **Per-App `.env.local`**

```bash
# apps/nihongo/.env.local
NEXT_PUBLIC_FIREBASE_API_KEY=xxx
NEXT_PUBLIC_FIREBASE_PROJECT_ID=nihongo-prod
```

---

### **Pull from Vercel**

```bash
cd apps/nihongo
vercel env pull
```

---

### **Direnv Integration**

Each app's `.envrc`:

```bash
source_up                    # Load platform root
export APP_NAME="nihongo"
dotenv_if_exists .env.local  # Load app env vars
```

---

## 🧪 Testing

### **Domain Tests (Pure)**

```typescript
// apps/nihongo/src/domain/kana/mora.test.ts
import { describe, it, expect } from 'vitest';
import { getLastMora } from './mora';

describe('getLastMora', () => {
  it('extracts last mora from コーヒー', () => {
    expect(getLastMora('コーヒー')).toBe('い');
  });
});
```

---

### **Integration Tests**

```typescript
// apps/nihongo/src/infra/rules.test.ts
import { describe, it } from 'vitest';

describe('Firestore rules', () => {
  it('denies unauthorized access', async () => {
    // Test Firestore rules
  });
});
```

---

## 🎣 Git Hooks

### **Pre-Push Hook**

`.githooks/pre-push`:

```bash
#!/bin/bash

echo "🔍 Running pre-push checks..."

pnpm run lint || exit 1
pnpm run type-check || exit 1
pnpm run test || exit 1

echo "✅ All checks passed"
```

---

### **Setup Hooks**

```bash
git config core.hooksPath .githooks
```

---

## 📖 Documentation

### **Break Glass Procedures**

`docs/BREAK-GLASS.md` - Emergency access procedures

---

### **Client IDs**

`docs/CLIENT-IDS.md` - Project IDs, OAuth clients, API keys

---

### **API Docs**

`docs/api/README.md` - Veterans auth API documentation

---

## 🚧 Infrastructure (Week 9)

OpenTofu configs in `infra/` - **NOT NOW**.

Future automation:
- Vercel projects
- Firebase projects
- Environment variables
- Access policies
- Log drains

---

## 📋 Checklist

After scaffolding, verify:

- [ ] `pnpm install` succeeds
- [ ] `pnpm run type-check` passes
- [ ] `pnpm run lint` passes
- [ ] `pnpm run test` passes
- [ ] `pnpm dev` starts all apps
- [ ] Git hooks are installed
- [ ] `.envrc` files load correctly
- [ ] Each app has proper structure

---

## 🆘 Troubleshooting

### **Problem: `pnpm install` fails**

```bash
# Clear cache
pnpm store prune

# Remove node_modules
rm -rf node_modules apps/*/node_modules packages/*/node_modules

# Reinstall
pnpm install
```

---

### **Problem: TypeScript errors**

```bash
# Rebuild all packages
pnpm run build

# Check specific app
cd apps/nihongo
pnpm run type-check
```

---

### **Problem: Import resolution fails**

Check `tsconfig.json` paths:

```json
{
  "compilerOptions": {
    "paths": {
      "@/*": ["./src/*"],
      "@platform/*": ["../../packages/*/src"]
    }
  }
}
```

---

## 🎯 Next Steps

After scaffolding:

1. **Install dependencies:** `cd platform && pnpm install`
2. **Setup Firebase projects** (nihongo, veterans)
3. **Create Vercel projects** (5 total)
4. **Configure environment variables**
5. **Setup Git hooks:** `git config core.hooksPath .githooks`
6. **Start development:** `pnpm dev`

---

## 📚 Related Docs

- **Vercel Setup:** `docs/VERCEL_DASHBOARD_TO_CLI_MAPPING.md`
- **1Password:** `docs/1PASSWORD_MIGRATION_GUIDE.md`
- **Project Inventory:** `docs/PROJECT_INVENTORY.md`

---

**Ready to scaffold?** Run `just scaffold-platform` 🚀
