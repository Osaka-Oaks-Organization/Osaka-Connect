# 🚦 Deployment Checks for Veterans App

**GitLab CI gates that must pass before production deployment**

---

## 🎯 Overview

Since you're using **GitLab** (not GitHub), Vercel's built-in Deployment Checks don't work. Instead, we use **GitLab CI stages** to gate deployments.

**Pipeline Flow:**
```
security → test → build → preview → verify → deploy:production
   ↓         ↓       ↓        ↓        ↓            ↓
gitleaks   tests   build   preview  smoke      production
           lint           deployment  tests      (manual)
           type                    lighthouse
```

**Key Rule:** Production deployment job only runs if ALL previous stages pass.

---

## ✅ Checks Configured

### 🔒 Security Stage

| Check | Blocks Deploy | Description |
|-------|---------------|-------------|
| **gitleaks** | ✅ Yes | Scans for secrets in code |

### 🧪 Test Stage

| Check | Blocks Deploy | Description |
|-------|---------------|-------------|
| **type-check** | ✅ Yes | TypeScript compilation |
| **lint** | ✅ Yes | ESLint rules (including pure-domain) |
| **test:unit** | ✅ Yes | Vitest unit tests |
| **build** | ✅ Yes | Next.js build succeeds |

### 🌐 Preview Stage

| Check | Blocks Deploy | Description |
|-------|---------------|-------------|
| **deploy:preview** | ✅ Yes | Vercel preview deployment |

### ✅ Verify Stage

| Check | Blocks Deploy | Description |
|-------|---------------|-------------|
| **smoke:preview** | ✅ Yes | Basic HTTP checks on preview URL |
| **lighthouse** | ⚠️ No | Performance metrics (informational) |
| **accessibility** | ⚠️ No | WCAG 2 AA compliance (informational) |

### 🚀 Deploy Stage

| Check | Blocks Deploy | Description |
|-------|---------------|-------------|
| **deploy:production** | Manual | Requires manual approval in GitLab |

---

## 📋 Setup Instructions

### 1. Include Checks in Main Pipeline

Edit `platform/.gitlab-ci.yml`:

```yaml
# Add to includes section
include:
  - local: 'apps/veterans/.gitlab/ci/deployment-checks.yml'
  - local: 'apps/veterans/.gitlab/ci/deploy-vercel.yml'

# Stages must be in this order
stages:
  - security
  - test
  - build
  - preview
  - verify
  - deploy
```

### 2. Add Vercel Deploy Job

Create `apps/veterans/.gitlab/ci/deploy-vercel.yml`:

```yaml
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# Vercel Deployments
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

# Preview Deployment (automatic)
deploy:preview:veterans:
  stage: preview
  image: node:20-alpine
  before_script:
    - npm install -g vercel@latest
  script:
    - cd apps/veterans
    - |
      DEPLOYMENT_URL=$(vercel deploy \
        --token=$VERCEL_TOKEN \
        --cwd=. \
        --build-env NEXT_PUBLIC_APP_URL=$CI_ENVIRONMENT_URL \
        2>&1 | tee /dev/stderr | grep -o 'https://[^[:space:]]*')
    - echo "VERCEL_PREVIEW_URL=${DEPLOYMENT_URL#https://}" >> deploy.env
    - echo "✅ Preview deployed to $DEPLOYMENT_URL"
  artifacts:
    reports:
      dotenv: apps/veterans/deploy.env
  environment:
    name: preview/$CI_COMMIT_REF_SLUG
    url: https://$VERCEL_PREVIEW_URL
    on_stop: cleanup:preview:veterans
  rules:
    - if: '$CI_COMMIT_BRANCH == "main"'
    - if: '$CI_PIPELINE_SOURCE == "merge_request_event"'
  needs:
    - job: check:build
      artifacts: false

# Production Deployment (manual approval required)
deploy:production:veterans:
  stage: deploy
  image: node:20-alpine
  before_script:
    - npm install -g vercel@latest
  script:
    - cd apps/veterans
    - |
      vercel deploy --prod \
        --token=$VERCEL_TOKEN \
        --cwd=. \
        --build-env NEXT_PUBLIC_APP_URL=https://veterans.osakaoaks.org
    - echo "✅ Deployed to production: https://veterans.osakaoaks.org"
  environment:
    name: production
    url: https://veterans.osakaoaks.org
  rules:
    - if: '$CI_COMMIT_BRANCH == "main"'
      when: manual
  needs:
    - job: check:smoke:preview
    - job: check:build

# Cleanup preview deployments
cleanup:preview:veterans:
  stage: deploy
  image: node:20-alpine
  before_script:
    - npm install -g vercel@latest
  script:
    - cd apps/veterans
    - vercel remove $CI_ENVIRONMENT_SLUG --token=$VERCEL_TOKEN --yes || true
  environment:
    name: preview/$CI_COMMIT_REF_SLUG
    action: stop
  rules:
    - if: '$CI_PIPELINE_SOURCE == "merge_request_event"'
      when: manual
```

### 3. Add CI/CD Variables

Go to GitLab: **Settings → CI/CD → Variables**

| Variable | Value | Protected | Masked |
|----------|-------|-----------|--------|
| `VERCEL_TOKEN` | (from vercel.com/account/tokens) | ✅ | ✅ |
| `VERCEL_ORG_ID` | (from .vercel/project.json) | ✅ | ❌ |
| `VERCEL_PROJECT_ID` | (from .vercel/project.json) | ✅ | ❌ |

Get your Vercel token:
```bash
# Create token at: https://vercel.com/account/tokens
# Scope: Full Account
# Expiration: No Expiration (or long-lived)
```

Get your project IDs:
```bash
cd platform/apps/veterans
vercel link
cat .vercel/project.json
```

### 4. Configure Manual Approval

In GitLab: **Settings → CI/CD → Protected Environments**

1. Add environment: `production`
2. Allowed to deploy: Choose specific users/roles
3. Approval rules: Require 1 approval

---

## 🚀 Usage

### Normal Flow (Merge to main)

```bash
# 1. Create MR
git checkout -b feature/my-change
git commit -am "feat: my change"
git push origin feature/my-change

# 2. Create Merge Request in GitLab
# Pipeline runs: security → test → build

# 3. Merge to main
# Pipeline runs full flow including preview deployment

# 4. After verify stage passes, manually trigger production
# Go to: Pipeline → deploy:production:veterans → Play button
```

### Pipeline Visualization

```
┌─────────────────────────────────────────────────────────┐
│ Stage: security                                         │
├─────────────────────────────────────────────────────────┤
│ check:security:gitleaks                       ✅ Pass   │
└─────────────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────────────┐
│ Stage: test                                             │
├─────────────────────────────────────────────────────────┤
│ check:typecheck                               ✅ Pass   │
│ check:lint                                    ✅ Pass   │
│ check:test:unit                               ✅ Pass   │
│ check:build                                   ✅ Pass   │
└─────────────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────────────┐
│ Stage: preview                                          │
├─────────────────────────────────────────────────────────┤
│ deploy:preview:veterans                       ✅ Pass   │
│ → https://veterans-abc123.vercel.app                    │
└─────────────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────────────┐
│ Stage: verify                                           │
├─────────────────────────────────────────────────────────┤
│ check:smoke:preview                           ✅ Pass   │
│   ✓ Health check: 200 OK                               │
│   ✓ Home page: 200 OK                                  │
│   ✓ Dashboard: 302 (redirect to auth)                  │
│ check:lighthouse                              ⚠️  Warn  │
│   Performance: 92/100                                   │
│ check:accessibility                           ⚠️  Warn  │
│   2 WCAG violations found                               │
└─────────────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────────────┐
│ Stage: deploy                                           │
├─────────────────────────────────────────────────────────┤
│ deploy:production:veterans                    ⏸️  Manual│
│ → Requires approval to promote                          │
└─────────────────────────────────────────────────────────┘
```

---

## 🔧 Customizing Checks

### Add E2E Tests with Playwright

Create `apps/veterans/.gitlab/ci/e2e-tests.yml`:

```yaml
check:e2e:
  stage: verify
  image: mcr.microsoft.com/playwright:v1.45.0-jammy
  dependencies:
    - deploy:preview:veterans
  script:
    - cd apps/veterans
    - npm ci
    - npx playwright install
    - npx playwright test --config=playwright.config.ts
  artifacts:
    when: always
    paths:
      - apps/veterans/playwright-report/
      - apps/veterans/test-results/
    expire_in: 30 days
  rules:
    - if: '$CI_COMMIT_BRANCH == "main"'
  allow_failure: false
```

Add Playwright config `apps/veterans/playwright.config.ts`:

```typescript
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: 'html',
  use: {
    baseURL: process.env.VERCEL_PREVIEW_URL 
      ? `https://${process.env.VERCEL_PREVIEW_URL}` 
      : 'http://localhost:3003',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
```

Create test `apps/veterans/e2e/dashboard.spec.ts`:

```typescript
import { test, expect } from '@playwright/test';

test('dashboard requires authentication', async ({ page }) => {
  await page.goto('/dashboard');
  
  // Should redirect to login
  await expect(page).toHaveURL(/\/api\/auth|\/login/);
});

test('home page loads', async ({ page }) => {
  await page.goto('/');
  
  await expect(page.locator('h1')).toContainText('VeteransConnect');
  await expect(page.getByRole('link', { name: /sign in/i })).toBeVisible();
});
```

### Add Database Migration Check

```yaml
check:migrations:
  stage: test
  image: node:20-alpine
  script:
    - cd apps/veterans
    - npx prisma migrate diff \
        --from-schema-datamodel prisma/schema.prisma \
        --to-schema-datasource $DATABASE_URL \
        --exit-code
  rules:
    - if: '$CI_COMMIT_BRANCH == "main"'
      changes:
        - apps/veterans/prisma/schema.prisma
  allow_failure: false
```

### Add Bundle Size Check

```yaml
check:bundle-size:
  stage: test
  image: node:20-alpine
  script:
    - cd apps/veterans
    - pnpm run build
    - |
      # Get bundle size
      SIZE=$(du -sh .next/static | cut -f1)
      echo "Bundle size: $SIZE"
      
      # Check if over limit (e.g., 500KB)
      SIZE_BYTES=$(du -sb .next/static | cut -f1)
      MAX_SIZE=$((500 * 1024))  # 500KB
      
      if [ $SIZE_BYTES -gt $MAX_SIZE ]; then
        echo "❌ Bundle size ($SIZE_BYTES bytes) exceeds limit ($MAX_SIZE bytes)"
        exit 1
      fi
      
      echo "✅ Bundle size OK"
  rules:
    - if: '$CI_COMMIT_BRANCH == "main"'
  allow_failure: true  # Warning only
```

---

## 🐛 Troubleshooting

### Check Fails with "Cannot find module"

**Cause:** Missing dependencies in package.json

**Fix:**
```bash
cd platform/apps/veterans
pnpm add <missing-package>
git commit -am "fix: add missing dependency"
```

### Smoke Test Fails with 500 Error

**Cause:** Environment variables missing in Vercel

**Fix:**
1. Go to Vercel: Settings → Environment Variables
2. Add missing vars to Preview environment
3. Redeploy: `vercel --force`

### Preview Deployment URL Not Available

**Cause:** `deploy.env` artifact not passed correctly

**Fix:** Ensure preview job creates artifact:
```yaml
artifacts:
  reports:
    dotenv: apps/veterans/deploy.env
```

And verify job depends on it:
```yaml
needs:
  - job: deploy:preview:veterans
    artifacts: true
```

### Manual Deployment Button Not Showing

**Cause:** Rule conditions not met

**Fix:** Check pipeline runs on `main` branch:
```yaml
rules:
  - if: '$CI_COMMIT_BRANCH == "main"'
    when: manual
```

---

## 📊 Metrics & Reporting

### View Test Coverage

```bash
# In GitLab: Project → Analytics → Repository Analytics
# Shows coverage trend over time
```

### View Lighthouse Scores

```bash
# Download artifact from CI job
# Open .lighthouseci/lh-*.html in browser
```

### View Build Performance

```bash
# In GitLab: CI/CD → Pipelines → [pipeline] → Jobs
# See duration of each check
```

---

## ✅ Best Practices

1. **Keep checks fast** - All test stage jobs should complete in < 5 minutes
2. **Use artifacts** - Pass data between stages (build ID, coverage, etc.)
3. **Fail fast** - Put fastest checks first (lint before build)
4. **Cache dependencies** - Use pnpm cache to speed up installs
5. **Manual prod only** - Never auto-deploy to production
6. **Monitor check health** - Fix flaky tests immediately
7. **Document failures** - Add troubleshooting for common issues

---

## 🔐 Security Considerations

- ✅ Vercel token is masked and protected
- ✅ Production environment requires approval
- ✅ Gitleaks scans every commit
- ✅ Preview URLs are temporary (auto-cleanup)
- ⚠️ Preview deployments expose code to internet
  - Consider adding basic auth for preview envs
  - Vercel Pro: Use Deployment Protection

---

## 📚 Related Documentation

- **`.gitlab/ci/deployment-checks.yml`** - Check definitions (this config)
- **`.gitlab/ci/deploy-vercel.yml`** - Vercel deployment jobs (you need to create)
- **`VERCEL_FIX_CHECKLIST.md`** - Vercel setup
- **`docs/VERCEL_MONOREPO_CONFIG.md`** - Monorepo deployment
- **`ACTION_PLAN.md`** - Overall action items

---

**Last Updated:** August 14, 2026  
**Status:** Ready to implement  
**Next Step:** Add deployment jobs and CI variables
