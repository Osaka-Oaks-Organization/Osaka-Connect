# 🚀 Vercel Deployment Guide

Complete guide for deploying VeteransConnect to Vercel using CLI and GitLab CI/CD automation.

---

## 📋 **Prerequisites**

### 1. Vercel Account & Token

- Sign up at [vercel.com](https://vercel.com)
- Create a team/personal account
- Generate access token: [vercel.com/account/tokens](https://vercel.com/account/tokens)

### 2. Vercel CLI (Already Installed ✅)

```bash
# Verify installation
vercel --version

# Login to your account
vercel login
```

---

## 🔧 **Method 1: Manual CLI Deployment**

### Initial Setup

```bash
# Navigate to project
cd /Users/m1876041/Documents/MYHOME/CODE/platform/apps/veterans

# Link to Vercel project (first time only)
vercel link

# Follow prompts:
# - Scope: Choose your team/personal account
# - Link to existing project? N (for new) or Y (for existing)
# - Project name: veterans-connect (or your choice)
# - Directory: ./ (current directory)
```

### Deploy to Preview

```bash
# Deploy to preview environment
vercel

# Or with build logs
vercel --debug
```

### Deploy to Production

```bash
# Deploy to production
vercel --prod

# Force rebuild
vercel --prod --force
```

### Environment Variables (Important!)

```bash
# Add environment variables via CLI
vercel env add SESSION_SECRET production
vercel env add OKTA_CLIENT_ID production
vercel env add OKTA_CLIENT_SECRET production
vercel env add OKTA_ISSUER production
vercel env add OKTA_ORG_URL production
vercel env add DATABASE_URL production

# Or add all at once from .env file
vercel env pull .env.vercel.production
```

---

## 🤖 **Method 2: GitLab CI/CD Automation**

### Step 1: Add GitLab CI/CD Variables

Go to **Settings → CI/CD → Variables** in your GitLab project and add:

| Variable            | Value              | Protected | Masked |
| ------------------- | ------------------ | --------- | ------ |
| `VERCEL_TOKEN`      | Your Vercel token  | ✅        | ✅     |
| `VERCEL_ORG_ID`     | Your Vercel org ID | ✅        | ❌     |
| `VERCEL_PROJECT_ID` | Your project ID    | ✅        | ❌     |

**Get Org & Project IDs:**

```bash
# After running `vercel link`, check .vercel/project.json
cat .vercel/project.json
```

### Step 2: Updated `.gitlab-ci.yml`

The GitLab pipeline now includes Vercel deployment stages:

- **`deploy:vercel:preview`** - Preview deployments for branches
- **`deploy:vercel:production`** - Production deployments for main/master

**Preview Deployment:**

```yaml
deploy:vercel:preview:
  stage: deploy
  script:
    - npm install -g vercel
    - vercel pull --yes --environment=preview --token=$VERCEL_TOKEN
    - vercel build --token=$VERCEL_TOKEN
    - vercel deploy --prebuilt --token=$VERCEL_TOKEN
  rules:
    - if: $CI_COMMIT_BRANCH != $CI_DEFAULT_BRANCH
```

**Production Deployment:**

```yaml
deploy:vercel:production:
  stage: deploy
  script:
    - npm install -g vercel
    - vercel pull --yes --environment=production --token=$VERCEL_TOKEN
    - vercel build --prod --token=$VERCEL_TOKEN
    - vercel deploy --prebuilt --prod --token=$VERCEL_TOKEN
  rules:
    - if: $CI_COMMIT_BRANCH == $CI_DEFAULT_BRANCH
    - if: $CI_COMMIT_BRANCH == "main"
```

### Step 3: Trigger Deployment

```bash
# Commit and push to trigger CI/CD
git add .
git commit -m "feat: add Vercel deployment pipeline"
git push origin main

# Watch pipeline in GitLab
# https://gitlab.com/your-org/veterans/-/pipelines
```

---

## 🔐 **Environment Variables Setup**

### Required Variables

Add these in **Vercel Dashboard → Project → Settings → Environment Variables**:

#### Production Environment

```bash
# Session & Security
SESSION_SECRET=<your-44-char-secret>

# Okta Workforce SSO
OKTA_CLIENT_ID=0oa161j3w34Vhe0Pw698
OKTA_CLIENT_SECRET=<your-secret>
OKTA_ISSUER=https://login.osakaoaks.org/oauth2/default
OKTA_ORG_URL=https://login.osakaoaks.org

# Login.gov (if configured)
LOGIN_GOV_CLIENT_ID=<your-client-id>
LOGIN_GOV_PRIVATE_KEY=<your-private-key>
LOGIN_GOV_ISSUER=https://idp.int.identitysandbox.gov

# Database (Neon/Postgres)
DATABASE_URL=postgresql://user:pass@host/db?sslmode=require

# App URL (Vercel will set automatically)
NEXT_PUBLIC_APP_URL=https://veterans-connect.vercel.app

# Optional: VA Lighthouse API
VA_LIGHTHOUSE_API_KEY=<your-api-key>

# Disable telemetry
NEXT_TELEMETRY_DISABLED=1
```

#### Preview/Development Environment

Same variables but with sandbox/test values.

---

## 📦 **Deployment Configuration**

### `vercel.json`

Already configured:

```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "framework": "nextjs",
  "installCommand": "npm install",
  "buildCommand": "prisma generate && npm run build"
}
```

### `.vercelignore`

Created to exclude:

- Documentation files
- Test files
- Docker configs
- CI/CD configs
- Local development files

---

## 🧪 **Testing Deployments**

### Preview Deployment

Every branch push creates a preview URL:

```bash
# Push feature branch
git checkout -b feature/new-feature
git push origin feature/new-feature

# GitLab CI will deploy to:
# https://veterans-connect-<hash>.vercel.app
```

### Production Deployment

```bash
# Merge to main/master
git checkout main
git merge feature/new-feature
git push origin main

# GitLab CI will deploy to:
# https://veterans-connect.vercel.app
```

### Local Testing Before Deploy

```bash
# Build locally to test
npm run build

# Start production server
npm run start

# Visit http://localhost:3003
```

---

## 📊 **Deployment Workflow**

### Automated GitLab CI/CD Flow

```
┌─────────────────────────────────────────────────────┐
│ Push to branch (feature/*)                          │
└────────────────────┬────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────┐
│ GitLab CI: lint → test → build                      │
└────────────────────┬────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────┐
│ Vercel: Preview Deployment                          │
│ URL: veterans-connect-abc123.vercel.app             │
└────────────────────┬────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────┐
│ Test preview deployment                              │
│ • Okta login                                         │
│ • Login.gov integration                              │
│ • Staff dashboard                                    │
└────────────────────┬────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────┐
│ Merge to main                                        │
└────────────────────┬────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────┐
│ GitLab CI: lint → test → build                      │
└────────────────────┬────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────┐
│ Vercel: Production Deployment ✅                    │
│ URL: veterans-connect.vercel.app                    │
└─────────────────────────────────────────────────────┘
```

---

## 🎯 **Quick Commands Reference**

### Manual Deployment

```bash
# Preview
vercel

# Production
vercel --prod

# With custom domain
vercel --prod --alias veterans-connect.com
```

### Environment Management

```bash
# List env vars
vercel env ls

# Add new env var
vercel env add VARIABLE_NAME production

# Pull env vars locally
vercel env pull .env.vercel

# Remove env var
vercel env rm VARIABLE_NAME production
```

### Project Management

```bash
# List projects
vercel list

# View project info
vercel inspect

# Remove project
vercel remove veterans-connect
```

### Logs & Debugging

```bash
# View runtime logs
vercel logs

# View build logs
vercel logs --build

# Follow logs
vercel logs --follow
```

---

## 🐛 **Troubleshooting**

### Build Failures

**Error: "MODULE_NOT_FOUND"**

```bash
# Ensure all dependencies are in package.json
npm install --save missing-package

# Clear cache and rebuild
vercel --force --prod
```

**Error: "Prisma Client not generated"**

```bash
# Add to build command in vercel.json
"buildCommand": "prisma generate && npm run build"
```

### Environment Variable Issues

**Error: "SESSION_SECRET must be set"**

```bash
# Add to Vercel dashboard or via CLI
vercel env add SESSION_SECRET production
# Paste your 44-char secret
```

**Error: "OKTA_CLIENT_SECRET is invalid"**

```bash
# Verify in Okta Admin Console
# Update in Vercel
vercel env rm OKTA_CLIENT_SECRET production
vercel env add OKTA_CLIENT_SECRET production
```

### Redirect URI Mismatch

**Error: "redirect_uri does not match"**

Update redirect URIs in Okta/Login.gov:

```
Preview:  https://veterans-connect-<hash>.vercel.app/api/auth/okta/callback
Production: https://veterans-connect.vercel.app/api/auth/okta/callback
```

Or use wildcard (if supported):

```
https://*.vercel.app/api/auth/okta/callback
```

### Database Connection Issues

**Error: "connect ETIMEDOUT"**

```bash
# Ensure DATABASE_URL allows Vercel IPs
# For Neon: Enable "IP Allow List" with Vercel's IP ranges
# Or use connection pooling
```

---

## 🔍 **Monitoring & Analytics**

### Vercel Dashboard

Monitor deployments at:

- **Deployments**: vercel.com/your-team/veterans-connect
- **Analytics**: vercel.com/your-team/veterans-connect/analytics
- **Logs**: vercel.com/your-team/veterans-connect/logs

### GitLab Integration

View pipeline status in GitLab:

- **Pipelines**: gitlab.com/your-org/veterans/-/pipelines
- **Environments**: gitlab.com/your-org/veterans/-/environments

---

## 📝 **npm Scripts**

Add to `package.json`:

```json
{
  "scripts": {
    "deploy": "vercel",
    "deploy:prod": "vercel --prod",
    "deploy:preview": "vercel",
    "vercel:env": "vercel env pull",
    "vercel:logs": "vercel logs",
    "vercel:link": "vercel link"
  }
}
```

Usage:

```bash
npm run deploy:preview    # Deploy to preview
npm run deploy:prod       # Deploy to production
npm run vercel:env        # Pull env vars
npm run vercel:logs       # View logs
```

---

## ✅ **Post-Deployment Checklist**

- [ ] **Initial Setup**
  - [ ] Vercel CLI installed & logged in
  - [ ] Project linked: `vercel link`
  - [ ] Environment variables added

- [ ] **GitLab CI/CD**
  - [ ] `VERCEL_TOKEN` added to GitLab
  - [ ] `VERCEL_ORG_ID` added to GitLab
  - [ ] `VERCEL_PROJECT_ID` added to GitLab
  - [ ] `.gitlab-ci.yml` updated with deploy stage

- [ ] **DNS & Domains**
  - [ ] Custom domain added (if applicable)
  - [ ] SSL certificate provisioned
  - [ ] DNS records updated

- [ ] **OAuth Providers**
  - [ ] Okta redirect URIs updated
  - [ ] Login.gov redirect URIs updated
  - [ ] Test Okta login on production
  - [ ] Test Login.gov login on production

- [ ] **Database**
  - [ ] `DATABASE_URL` configured
  - [ ] Prisma migrations applied
  - [ ] Connection pooling enabled (if needed)

- [ ] **Testing**
  - [ ] Preview deployment tested
  - [ ] Production deployment tested
  - [ ] All auth flows working
  - [ ] Staff dashboard accessible

---

## 🚀 **Ready to Deploy!**

### Quick Start

```bash
# 1. Login to Vercel
vercel login

# 2. Link project
vercel link

# 3. Deploy to production
vercel --prod

# 4. Set up GitLab CI/CD (add variables in GitLab)
# Then push to main branch to trigger automated deployment
```

---

## 📚 **Resources**

- **Vercel Docs**: [vercel.com/docs](https://vercel.com/docs)
- **Next.js on Vercel**: [nextjs.org/learn/basics/deploying-nextjs-app](https://nextjs.org/learn/basics/deploying-nextjs-app)
- **Vercel CLI**: [vercel.com/docs/cli](https://vercel.com/docs/cli)
- **GitLab CI/CD**: [docs.gitlab.com/ee/ci](https://docs.gitlab.com/ee/ci)

---

**Need help?** Check the troubleshooting section or review deployment logs! 🎯
