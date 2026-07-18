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
