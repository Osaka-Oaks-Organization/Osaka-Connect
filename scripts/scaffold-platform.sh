#!/bin/bash
set -e

PLATFORM_ROOT="/Users/m1876041/Documents/MYHOME/CODE/platform"

echo "🚀 Scaffolding Platform Monorepo"
echo "================================"
echo ""
echo "Target: $PLATFORM_ROOT"
echo ""

if [ -d "$PLATFORM_ROOT" ]; then
    echo "⚠️  Warning: $PLATFORM_ROOT already exists"
    read -p "Remove and recreate? (y/N): " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        echo "🗑️  Removing existing platform directory..."
        rm -rf "$PLATFORM_ROOT"
    else
        echo "❌ Aborted"
        exit 1
    fi
fi

echo "📁 Creating directory structure..."

cd /Users/m1876041/Documents/MYHOME/CODE

mkdir -p platform/{.githooks,docs/api,infra/{envs/prod,modules}}

mkdir -p platform/apps/{ledgerlens,nihongo,vc-staff,veterans,www}

for app in ledgerlens vc-staff www; do
    mkdir -p "platform/apps/$app/src"/{app,domain,infra,ports,ui}
    touch "platform/apps/$app/src"/{app,domain,infra,ports,ui}/.gitkeep
done

mkdir -p platform/apps/nihongo/src/{app,ports}
mkdir -p platform/apps/nihongo/src/domain/{dictionary,kana,profile,shiritori,srs}
mkdir -p platform/apps/nihongo/src/ui/{game,practice}
mkdir -p platform/apps/nihongo/src/infra
touch platform/apps/nihongo/src/{app,infra,ports,ui}/.gitkeep
touch platform/apps/nihongo/src/ui/{game,practice}/.gitkeep

mkdir -p platform/apps/veterans/src/{app,domain,infra,ports,ui}
mkdir -p platform/apps/veterans/api/auth
touch platform/apps/veterans/src/{app,domain,infra,ports,ui}/.gitkeep
touch platform/apps/veterans/api/auth/.gitkeep

mkdir -p platform/packages/{access,audit,auth-federal,auth-org,config,firebase,ui}/src
mkdir -p platform/packages/config/{eslint,tailwind,tsconfig}

echo "✅ Directory structure created"
echo ""
echo "📝 Creating root configuration files..."

cat > platform/package.json << 'EOF'
{
  "name": "platform",
  "version": "1.0.0",
  "private": true,
  "description": "OsakaOaks Platform - Monorepo",
  "scripts": {
    "dev": "turbo run dev",
    "build": "turbo run build",
    "test": "turbo run test",
    "lint": "turbo run lint",
    "format": "prettier --write \"**/*.{ts,tsx,md,json}\"",
    "clean": "turbo run clean && rm -rf node_modules",
    "type-check": "turbo run type-check"
  },
  "devDependencies": {
    "@turbo/gen": "^2.0.0",
    "prettier": "^3.3.0",
    "turbo": "^2.0.0",
    "typescript": "^5.5.0"
  },
  "engines": {
    "node": ">=20.0.0",
    "pnpm": ">=9.0.0"
  },
  "packageManager": "pnpm@9.4.0"
}
EOF

cat > platform/pnpm-workspace.yaml << 'EOF'
packages:
  - 'apps/*'
  - 'packages/*'
EOF

cat > platform/turbo.json << 'EOF'
{
  "$schema": "https://turbo.build/schema.json",
  "globalDependencies": ["**/.env"],
  "pipeline": {
    "build": {
      "dependsOn": ["^build"],
      "outputs": [".next/**", "!.next/cache/**", "dist/**"]
    },
    "dev": {
      "cache": false,
      "persistent": true
    },
    "test": {
      "dependsOn": ["^build"],
      "outputs": ["coverage/**"]
    },
    "lint": {
      "dependsOn": ["^build"]
    },
    "type-check": {
      "dependsOn": ["^build"]
    },
    "clean": {
      "cache": false
    }
  }
}
EOF

cat > platform/tsconfig.json << 'EOF'
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "esModuleInterop": true,
    "skipLibCheck": true,
    "strict": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noImplicitReturns": true,
    "noFallthroughCasesInSwitch": true
  }
}
EOF

cat > platform/.gitignore << 'EOF'
# Dependencies
node_modules/
.pnp
.pnp.js

# Testing
coverage/

# Next.js
.next/
out/
build/
dist/

# Environment
.env
.env.local
.env.development.local
.env.test.local
.env.production.local

# Vercel
.vercel/

# Firebase
.firebase/
firebase-debug.log
firestore-debug.log
ui-debug.log

# Debug
npm-debug.log*
yarn-debug.log*
yarn-error.log*
pnpm-debug.log*

# IDE
.vscode/
.idea/
*.swp
*.swo
*~

# OS
.DS_Store
Thumbs.db

# Turbo
.turbo/
EOF

cat > platform/.prettierrc << 'EOF'
{
  "semi": true,
  "trailingComma": "es5",
  "singleQuote": true,
  "printWidth": 100,
  "tabWidth": 2,
  "useTabs": false
}
EOF

cat > platform/.envrc << 'EOF'
# Platform root environment
export PLATFORM_ROOT="$(pwd)"
export NODE_ENV="development"

# Load app-specific .envrc files
dotenv_if_exists .env.local
EOF

cat > platform/README.md << 'EOF'
# OsakaOaks Platform

Monorepo for all OsakaOaks applications and shared packages.

## Structure

- `apps/` - Deployable applications (5 Vercel projects)
- `packages/` - Shared libraries
- `docs/` - Documentation
- `infra/` - Infrastructure as code (OpenTofu)

## Apps

1. **ledgerlens** - app.osakaoaks.org
2. **nihongo** - Japanese language learning (shiritori + practice)
3. **vc-staff** - staff.osakaoaks.org
4. **veterans** - Public veteran services (IAL2)
5. **www** - osakaoaks.org (public business site)

## Packages

- `@platform/access` - Authorization (PURE, source-agnostic)
- `@platform/audit` - Audit logging for regulated data
- `@platform/auth-federal` - login.gov + ID.me integration
- `@platform/auth-org` - Firebase Auth + custom claims
- `@platform/config` - Shared configs (ESLint, TS, Tailwind)
- `@platform/firebase` - Firebase client utilities
- `@platform/ui` - Shared UI components

## Getting Started

```bash
# Install dependencies
pnpm install

# Run all apps in dev mode
pnpm dev

# Build all apps
pnpm build

# Run tests
pnpm test

# Lint
pnpm lint
```

## Architecture Principles

- **Domain layer is PURE** - No Firebase, no React in domain/
- **Infrastructure isolation** - Firebase lives ONLY in infra/
- **Rule of three** - Shared packages earn their place (3+ consumers)
- **Per-app boundaries** - Profile logic stays in-app, never shared

## Development

Each app has its own:
- `.envrc` - Environment variables (direnv)
- `.projectrc` - Project-specific config
- `package.json` - Dependencies
- `tsconfig.json` - TypeScript config

See individual app READMEs for specific setup.
EOF

echo "✅ Root configuration files created"
echo ""
echo "📝 Creating app configurations..."

create_app_config() {
    local app=$1
    local has_firebase=$2
    
    cat > "platform/apps/$app/package.json" << EOF
{
  "name": "@platform/$app",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "eslint . --ext .ts,.tsx",
    "type-check": "tsc --noEmit",
    "test": "vitest"
  },
  "dependencies": {
    "next": "^14.2.0",
    "react": "^18.3.0",
    "react-dom": "^18.3.0"
  },
  "devDependencies": {
    "@platform/config": "workspace:*",
    "@types/node": "^20.14.0",
    "@types/react": "^18.3.0",
    "@types/react-dom": "^18.3.0",
    "eslint": "^8.57.0",
    "typescript": "^5.5.0",
    "vitest": "^1.6.0"
  }
}
EOF

    cat > "platform/apps/$app/tsconfig.json" << EOF
{
  "extends": "@platform/config/tsconfig/base.json",
  "compilerOptions": {
    "baseUrl": ".",
    "paths": {
      "@/*": ["./src/*"]
    },
    "jsx": "preserve",
    "lib": ["dom", "dom.iterable", "esnext"],
    "incremental": true,
    "plugins": [
      {
        "name": "next"
      }
    ]
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}
EOF

    cat > "platform/apps/$app/.eslintrc.cjs" << 'EOF'
module.exports = {
  extends: ['@platform/config/eslint'],
  root: true,
};
EOF

    cat > "platform/apps/$app/.envrc" << EOF
# $app environment
dotenv_if_exists .env.local

# Load platform root
source_up

export APP_NAME="$app"
EOF

    cat > "platform/apps/$app/.projectrc" << EOF
# Project: $app
PROJECT_NAME="$app"
PROJECT_TYPE="nextjs"
DEPLOY_TARGET="vercel"
EOF

    if [ "$has_firebase" = "true" ]; then
        cat > "platform/apps/$app/.firebaserc" << EOF
{
  "projects": {
    "default": "$app-prod"
  }
}
EOF

        cat > "platform/apps/$app/firebase.json" << 'EOF'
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
EOF

        cat > "platform/apps/$app/firestore.rules" << 'EOF'
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if false;
    }
  }
}
EOF

        cat > "platform/apps/$app/firestore.indexes.json" << 'EOF'
{
  "indexes": [],
  "fieldOverrides": []
}
EOF
    fi
}

create_app_config "ledgerlens" "false"
create_app_config "nihongo" "true"
create_app_config "vc-staff" "false"
create_app_config "veterans" "true"
create_app_config "www" "false"

echo "✅ App configurations created"
echo ""
echo "📝 Creating nihongo domain files..."

cat > platform/apps/nihongo/src/domain/kana/index.ts << 'EOF'
export * from './mora';
export * from './normalize';
export * from './tables';
EOF

cat > platform/apps/nihongo/src/domain/kana/mora.ts << 'EOF'
import { normalize } from './normalize';
import { HIRAGANA_TO_MORA } from './tables';

export function getLastMora(word: string): string | null {
  const normalized = normalize(word);
  if (!normalized) return null;
  
  const lastChar = normalized[normalized.length - 1];
  return HIRAGANA_TO_MORA[lastChar] || lastChar;
}

export function getFirstMora(word: string): string | null {
  const normalized = normalize(word);
  if (!normalized) return null;
  
  const firstChar = normalized[0];
  return HIRAGANA_TO_MORA[firstChar] || firstChar;
}
EOF

cat > platform/apps/nihongo/src/domain/kana/mora.test.ts << 'EOF'
import { describe, it, expect } from 'vitest';
import { getLastMora, getFirstMora } from './mora';

describe('getLastMora', () => {
  it('extracts last mora from コーヒー', () => {
    expect(getLastMora('コーヒー')).toBe('い');
  });
});

describe('getFirstMora', () => {
  it('extracts first mora from word', () => {
    expect(getFirstMora('いぬ')).toBe('い');
  });
});
EOF

cat > platform/apps/nihongo/src/domain/kana/normalize.ts << 'EOF'
export function normalize(text: string): string {
  return text.normalize('NFKC');
}
EOF

cat > platform/apps/nihongo/src/domain/kana/tables.ts << 'EOF'
export const HIRAGANA_TO_MORA: Record<string, string> = {
  'あ': 'あ', 'い': 'い', 'う': 'う', 'え': 'え', 'お': 'お',
  'か': 'か', 'き': 'き', 'く': 'く', 'け': 'け', 'こ': 'こ',
};
EOF

cat > platform/apps/nihongo/src/infra/rules.test.ts << 'EOF'
import { describe, it, expect } from 'vitest';

describe('Firestore rules', () => {
  it('placeholder test', () => {
    expect(true).toBe(true);
  });
});
EOF

echo "✅ Nihongo domain files created"
echo ""
echo "📝 Creating veterans API structure..."

cat > platform/apps/veterans/api/auth/README.md << 'EOF'
# Veterans Auth API

The ONLY backend in the repo.

## Endpoints

- `/api/auth/login.gov` - login.gov OIDC
- `/api/auth/id.me` - ID.me OIDC  
- `/api/auth/callback` - OAuth callback handler

## IAL2 Compliance

This app requires Identity Assurance Level 2 (IAL2) authentication.

See: `packages/auth-federal/` for implementation.
EOF

echo "✅ Veterans API structure created"
echo ""
echo "📝 Creating package configurations..."

create_package_config() {
    local pkg=$1
    local description=$2
    
    cat > "platform/packages/$pkg/package.json" << EOF
{
  "name": "@platform/$pkg",
  "version": "1.0.0",
  "private": true,
  "description": "$description",
  "main": "./src/index.ts",
  "types": "./src/index.ts",
  "scripts": {
    "test": "vitest",
    "type-check": "tsc --noEmit",
    "lint": "eslint . --ext .ts"
  },
  "devDependencies": {
    "@platform/config": "workspace:*",
    "typescript": "^5.5.0",
    "vitest": "^1.6.0"
  }
}
EOF

    touch "platform/packages/$pkg/src/index.ts"
}

create_package_config "access" "Authorization - PURE, source-agnostic"
create_package_config "audit" "Audit logging for regulated data"
create_package_config "auth-federal" "login.gov + ID.me integration"
create_package_config "auth-org" "Firebase Auth + custom claims"
create_package_config "firebase" "Firebase client utilities"
create_package_config "ui" "Shared UI components (rule of three)"

cat > platform/packages/access/src/index.ts << 'EOF'
export interface AccessPolicy {
  canRead: (userId: string, resource: string) => boolean;
  canWrite: (userId: string, resource: string) => boolean;
}

export function createAccessPolicy(): AccessPolicy {
  return {
    canRead: () => false,
    canWrite: () => false,
  };
}
EOF

cat > platform/packages/access/src/index.test.ts << 'EOF'
import { describe, it, expect } from 'vitest';
import { createAccessPolicy } from './index';

describe('AccessPolicy', () => {
  it('denies by default', () => {
    const policy = createAccessPolicy();
    expect(policy.canRead('user1', 'resource1')).toBe(false);
  });
});
EOF

cat > platform/packages/audit/src/index.ts << 'EOF'
export interface AuditLog {
  userId: string;
  action: string;
  resource: string;
  timestamp: Date;
}

export function logAudit(log: AuditLog): void {
  console.log('[AUDIT]', log);
}
EOF

cat > platform/packages/audit/src/index.test.ts << 'EOF'
import { describe, it, expect } from 'vitest';
import { logAudit } from './index';

describe('logAudit', () => {
  it('logs audit event', () => {
    expect(() => logAudit({
      userId: 'user1',
      action: 'read',
      resource: 'document1',
      timestamp: new Date(),
    })).not.toThrow();
  });
});
EOF

cat > platform/packages/auth-org/src/index.ts << 'EOF'
export * from './admin';
export * from './claims';
export * from './client';
EOF

cat > platform/packages/auth-org/src/admin.ts << 'EOF'
export interface AdminAuth {
  setCustomClaims(uid: string, claims: Record<string, any>): Promise<void>;
}
EOF

cat > platform/packages/auth-org/src/admin.test.ts << 'EOF'
import { describe, it, expect } from 'vitest';

describe('AdminAuth', () => {
  it('placeholder', () => {
    expect(true).toBe(true);
  });
});
EOF

cat > platform/packages/auth-org/src/claims.ts << 'EOF'
export interface CustomClaims {
  role?: string;
  org?: string;
}

export function validateClaims(claims: any): claims is CustomClaims {
  return typeof claims === 'object';
}
EOF

cat > platform/packages/auth-org/src/claims.test.ts << 'EOF'
import { describe, it, expect } from 'vitest';
import { validateClaims } from './claims';

describe('validateClaims', () => {
  it('validates claims object', () => {
    expect(validateClaims({ role: 'admin' })).toBe(true);
  });
});
EOF

cat > platform/packages/auth-org/src/client.ts << 'EOF'
export interface AuthClient {
  signIn(email: string, password: string): Promise<void>;
  signOut(): Promise<void>;
}
EOF

echo "✅ Package configurations created"
echo ""
echo "📝 Creating config package..."

cat > platform/packages/config/package.json << 'EOF'
{
  "name": "@platform/config",
  "version": "1.0.0",
  "private": true,
  "description": "Shared configurations",
  "files": [
    "eslint",
    "tailwind",
    "tsconfig"
  ]
}
EOF

cat > platform/packages/config/eslint/index.js << 'EOF'
module.exports = {
  extends: ['eslint:recommended', 'plugin:@typescript-eslint/recommended'],
  parser: '@typescript-eslint/parser',
  plugins: ['@typescript-eslint'],
  rules: {
    '@typescript-eslint/no-unused-vars': 'error',
    '@typescript-eslint/no-explicit-any': 'warn',
  },
};
EOF

cat > platform/packages/config/eslint/pure-domain.js << 'EOF'
module.exports = {
  extends: ['./index.js'],
  rules: {
    'no-restricted-imports': [
      'error',
      {
        patterns: [
          'firebase*',
          'react',
          'react-dom',
          '@firebase/*',
          'next',
          'next/*',
        ],
        message: 'Domain layer must be PURE. No Firebase, no React.',
      },
    ],
  },
};
EOF

cat > platform/packages/config/tailwind/index.js << 'EOF'
module.exports = {
  theme: {
    extend: {},
  },
  plugins: [],
};
EOF

cat > platform/packages/config/tsconfig/base.json << 'EOF'
{
  "$schema": "https://json.schemastore.org/tsconfig",
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "esModuleInterop": true,
    "skipLibCheck": true,
    "strict": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noImplicitReturns": true,
    "noFallthroughCasesInSwitch": true
  }
}
EOF

echo "✅ Config package created"
echo ""
echo "📝 Creating docs..."

cat > platform/docs/BREAK-GLASS.md << 'EOF'
# Break Glass Procedures

Emergency access procedures for production systems.

## When to Break Glass

- Critical production outage
- Security incident requiring immediate access
- Data recovery emergency

## Procedure

1. Notify team lead
2. Document reason in incident log
3. Use emergency access credentials from 1Password (Emergency vault)
4. Perform minimal necessary actions
5. Revoke emergency access immediately after
6. Complete post-incident review within 24 hours

## Emergency Contacts

- Team Lead: [REDACTED]
- Security: [REDACTED]
- On-call: [REDACTED]

## Emergency Access

Credentials stored in 1Password:
- Vault: "Emergency"
- Item: "Break Glass - Production Admin"
EOF

cat > platform/docs/CLIENT-IDS.md << 'EOF'
# Client IDs and Project IDs

## Vercel Projects

1. **ledgerlens**
   - Project ID: `prj_xxx`
   - URL: app.osakaoaks.org

2. **nihongo**
   - Project ID: `prj_xxx`
   - URL: shiritori.osakaoaks.org

3. **vc-staff**
   - Project ID: `prj_xxx`
   - URL: staff.osakaoaks.org

4. **veterans**
   - Project ID: `prj_xxx`
   - URL: [custom domain]

5. **www**
   - Project ID: `prj_xxx`
   - URL: osakaoaks.org

## Firebase Projects

- **nihongo**: `nihongo-prod`
- **veterans**: `veterans-prod`

## OAuth Client IDs

### login.gov
- Client ID: [REDACTED]
- Redirect URI: https://[veterans-domain]/api/auth/callback

### ID.me
- Client ID: [REDACTED]
- Redirect URI: https://[veterans-domain]/api/auth/callback

## API Keys

Stored in 1Password - Work vault
EOF

cat > platform/docs/api/README.md << 'EOF'
# API Documentation

## Veterans Auth API

The only backend API in the monorepo.

### Endpoints

#### POST /api/auth/login.gov
Initiates login.gov OIDC flow

#### POST /api/auth/id.me
Initiates ID.me OIDC flow

#### GET /api/auth/callback
OAuth callback handler

### Authentication

All endpoints require HTTPS.
Production requires IAL2 identity verification.

### Rate Limiting

- 10 requests per minute per IP
- 100 requests per hour per user

See `apps/veterans/api/` for implementation.
EOF

echo "✅ Docs created"
echo ""
echo "📝 Creating git hooks..."

cat > platform/.githooks/pre-push << 'EOF'
#!/bin/bash

echo "🔍 Running pre-push checks..."

pnpm run lint || {
    echo "❌ Lint failed"
    exit 1
}

pnpm run type-check || {
    echo "❌ Type check failed"
    exit 1
}

pnpm run test || {
    echo "❌ Tests failed"
    exit 1
}

echo "✅ All checks passed"
EOF

chmod +x platform/.githooks/pre-push

echo "✅ Git hooks created"
echo ""
echo "📝 Creating GitLab CI..."

cat > platform/.gitlab-ci.yml << 'EOF'
stages:
  - test
  - build
  - deploy

variables:
  PNPM_VERSION: "9.4.0"

.node_template:
  image: node:20
  before_script:
    - corepack enable
    - corepack prepare pnpm@${PNPM_VERSION} --activate
    - pnpm install --frozen-lockfile

test:
  extends: .node_template
  stage: test
  script:
    - pnpm run lint
    - pnpm run type-check
    - pnpm run test

build:
  extends: .node_template
  stage: build
  script:
    - pnpm run build
  artifacts:
    paths:
      - apps/*/out
      - apps/*/.next
    expire_in: 1 hour

deploy:ledgerlens:
  stage: deploy
  image: node:20
  only:
    - main
  script:
    - cd apps/ledgerlens
    - npx vercel --prod --token=$VERCEL_TOKEN

deploy:nihongo:
  stage: deploy
  image: node:20
  only:
    - main
  script:
    - cd apps/nihongo
    - npx vercel --prod --token=$VERCEL_TOKEN

deploy:vc-staff:
  stage: deploy
  image: node:20
  only:
    - main
  script:
    - cd apps/vc-staff
    - npx vercel --prod --token=$VERCEL_TOKEN

deploy:veterans:
  stage: deploy
  image: node:20
  only:
    - main
  script:
    - cd apps/veterans
    - npx vercel --prod --token=$VERCEL_TOKEN

deploy:www:
  stage: deploy
  image: node:20
  only:
    - main
  script:
    - cd apps/www
    - npx vercel --prod --token=$VERCEL_TOKEN
EOF

echo "✅ GitLab CI created"
echo ""
echo "📝 Creating infra skeleton..."

cat > platform/infra/README.md << 'EOF'
# Infrastructure as Code

OpenTofu configurations for platform infrastructure.

## NOT NOW - Week 9

Infrastructure automation is planned for Week 9.

For now, all infrastructure is managed via:
- Vercel Dashboard
- Firebase Console
- Manual configuration

## Future Structure

- `envs/prod/` - Production environment
- `envs/staging/` - Staging environment
- `modules/` - Reusable Terraform modules

## Resources to Automate

- Vercel projects and domains
- Firebase projects
- Environment variables
- Access policies
- Log drains
EOF

cat > platform/infra/envs/prod/versions.tf << 'EOF'
terraform {
  required_version = ">= 1.6"
  
  required_providers {
    vercel = {
      source  = "vercel/vercel"
      version = "~> 1.0"
    }
  }
}
EOF

touch platform/infra/modules/.gitkeep

echo "✅ Infrastructure skeleton created"
echo ""
echo "================================"
echo "✅ Platform monorepo scaffolded!"
echo "================================"
echo ""
echo "📁 Location: $PLATFORM_ROOT"
echo ""
echo "🚀 Next steps:"
echo ""
echo "  cd platform"
echo "  pnpm install"
echo "  pnpm dev"
echo ""
echo "📚 Structure:"
echo "  - 5 apps in apps/"
echo "  - 7 packages in packages/"
echo "  - Turbo + pnpm workspaces configured"
echo "  - Git hooks ready"
echo "  - CI/CD pipeline configured"
echo ""
echo "🎯 Ready to build!"
