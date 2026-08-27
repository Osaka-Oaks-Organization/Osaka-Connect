# 🚀 Vercel CLI Deployment Guide

**Deploy using CLI instead of dashboard settings**

---

## 📦 Setup Vercel CLI

```bash
# Install globally
npm install -g vercel@latest

# Or use with npx (no install)
npx vercel --version
```

---

## 🔗 Link Project

```bash
cd ~/Documents/MYHOME/CODE/platform/apps/veterans

# Link to your existing Vercel project
vercel link

# Follow prompts:
# ? Set up "~/Documents/MYHOME/CODE/platform/apps/veterans"? Y
# ? Which scope? jorelfujis-projects
# ? Link to existing project? Y
# ? What's the name of your existing project? veterans
```

This creates `.vercel/project.json`:
```json
{
  "orgId": "...",
  "projectId": "..."
}
```

---

## ⚙️ Configure Build Settings

### Option 1: Use `vercel.json` (Recommended)

Create `vercel.json` at **app root** (`platform/apps/veterans/vercel.json`):

```json
{
  "buildCommand": "cd ../.. && pnpm install --frozen-lockfile && pnpm --filter @platform/veterans build",
  "installCommand": null,
  "framework": "nextjs",
  "outputDirectory": ".next"
}
```

**Note:** When `installCommand` is `null`, Vercel skips auto-install (since we do it in buildCommand).

### Option 2: Use CLI Flags

No `vercel.json` needed, just use flags:

```bash
vercel \
  --build-env NEXT_PUBLIC_APP_URL=https://veterans.vercel.app \
  --build-env DATABASE_URL="$DATABASE_URL"
```

---

## 🧪 Test Build Locally

```bash
cd ~/Documents/MYHOME/CODE/platform/apps/veterans

# Pull environment variables from Vercel
vercel env pull .env.local

# Build exactly like Vercel will
vercel build

# Should create .vercel/output/
ls -la .vercel/output/
```

If this fails, your cloud deploy will fail too. Fix it locally first.

---

## 🚀 Deploy Commands

### Preview Deployment (Branch/PR)

```bash
cd ~/Documents/MYHOME/CODE/platform/apps/veterans

# Deploy preview
vercel

# Or with custom alias
vercel --name my-feature-test
```

**Output:**
```
🔍  Inspect: https://vercel.com/...
✅  Preview: https://veterans-abc123.vercel.app
```

### Production Deployment

```bash
# Deploy to production
vercel --prod

# Or promote existing preview
vercel promote https://veterans-abc123.vercel.app
```

---

## 🔐 Environment Variables

### View Current Variables

```bash
# List all environment variables
vercel env ls

# Pull to local file
vercel env pull .env.local
```

### Add Variables

```bash
# Add to all environments
vercel env add DATABASE_URL

# Add to specific environment
vercel env add NEXT_PUBLIC_API_URL production
```

### Using .env files

Create `.env.production`:
```bash
DATABASE_URL=postgresql://...
NEXT_PUBLIC_APP_URL=https://veterans.osakaoaks.org
OPENAI_API_KEY=sk-...
```

Then:
```bash
# Upload to Vercel
vercel env add < .env.production
```

---

## 📋 Full Deployment Script

Create `scripts/deploy.sh`:

```bash
#!/bin/bash
set -euo pipefail

ENV=${1:-preview}  # preview or production
VERCEL_ARGS=""

if [ "$ENV" = "production" ]; then
  VERCEL_ARGS="--prod"
fi

cd "$(dirname "$0")/../apps/veterans"

echo "🔍 Checking git status..."
if ! git diff-index --quiet HEAD --; then
  echo "⚠️  You have uncommitted changes"
  read -p "Continue anyway? (y/n) " -n 1 -r
  echo
  if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    exit 1
  fi
fi

echo "📦 Testing build locally..."
vercel build

echo "🚀 Deploying to $ENV..."
vercel deploy $VERCEL_ARGS --yes

echo "✅ Deployment complete!"
```

Usage:
```bash
# Deploy preview
bash scripts/deploy.sh preview

# Deploy production
bash scripts/deploy.sh production
```

---

## 🐛 Troubleshooting

### Build Fails with "No projects found"

**Cause:** pnpm workspace not detected

**Fix:** Ensure `buildCommand` starts with `cd ../..`:
```json
{
  "buildCommand": "cd ../.. && pnpm install && pnpm --filter @platform/veterans build"
}
```

### "ENOENT: no such file or directory, open '.next/BUILD_ID'"

**Cause:** Build succeeded but output missing

**Fix:** Check `turbo.json` has correct outputs:
```json
{
  "pipeline": {
    "build": {
      "outputs": [".next/**", "!.next/cache/**"]
    }
  }
}
```

### Environment Variables Not Available

**Cause:** Not set in Vercel

**Fix:**
```bash
# Check what's set
vercel env ls

# Add missing ones
vercel env add MISSING_VAR
```

### Build Works Locally, Fails on Vercel

**Common causes:**
1. Case-sensitive filesystem (macOS is case-insensitive, Vercel's Linux is not)
2. Missing environment variables
3. Different Node.js version

**Debug:**
```bash
# Use same Node version as Vercel
nvm use 20  # or whatever Vercel uses

# Build with exact Vercel environment
vercel build --debug
```

---

## 🎯 Complete Workflow

### First Time Setup

```bash
# 1. Install CLI
npm install -g vercel

# 2. Login
vercel login

# 3. Link project
cd ~/Documents/MYHOME/CODE/platform/apps/veterans
vercel link

# 4. Pull env vars
vercel env pull .env.local

# 5. Test build
vercel build
```

### Every Deployment

```bash
# For feature branches
git checkout -b feature/my-change
# ... make changes ...
git commit -am "feat: my change"
git push origin feature/my-change
vercel  # Deploy preview

# For production
git checkout main
git pull origin main
vercel --prod
```

---

## 🔄 CI/CD Integration (GitLab)

Add to `.gitlab-ci.yml`:

```yaml
deploy:preview:vercel:
  stage: deploy
  image: node:20-alpine
  before_script:
    - npm install -g vercel@latest
  script:
    - cd apps/veterans
    - vercel pull --yes --environment=preview --token=$VERCEL_TOKEN
    - vercel build --token=$VERCEL_TOKEN
    - vercel deploy --prebuilt --token=$VERCEL_TOKEN
  environment:
    name: preview/$CI_COMMIT_REF_SLUG
  rules:
    - if: '$CI_PIPELINE_SOURCE == "merge_request_event"'

deploy:production:vercel:
  stage: deploy
  image: node:20-alpine
  before_script:
    - npm install -g vercel@latest
  script:
    - cd apps/veterans
    - vercel pull --yes --environment=production --token=$VERCEL_TOKEN
    - vercel build --prod --token=$VERCEL_TOKEN
    - vercel deploy --prebuilt --prod --token=$VERCEL_TOKEN
  environment:
    name: production
    url: https://veterans.osakaoaks.org
  rules:
    - if: '$CI_COMMIT_BRANCH == "main"'
      when: manual
  needs:
    - check:typecheck
    - check:lint
    - check:test
```

**Add to GitLab CI/CD Variables:**
- `VERCEL_TOKEN` - from https://vercel.com/account/tokens
- `VERCEL_ORG_ID` - from `.vercel/project.json`
- `VERCEL_PROJECT_ID` - from `.vercel/project.json`

---

## 📊 Monitoring Deployments

```bash
# List recent deployments
vercel ls

# Get deployment details
vercel inspect <deployment-url>

# View logs
vercel logs <deployment-url>

# Cancel deployment
vercel remove <deployment-url>
```

---

## 🔒 Security Best Practices

1. **Never commit `.vercel/` directory**
   ```bash
   echo ".vercel/" >> .gitignore
   ```

2. **Use environment variables for secrets**
   ```bash
   vercel env add OPENAI_API_KEY production
   # Don't hardcode in vercel.json or code
   ```

3. **Restrict Vercel token scope**
   - Create token at: https://vercel.com/account/tokens
   - Scope: Only the projects you need
   - Expiration: Set an expiration date

4. **Use production protection**
   ```bash
   # Vercel Pro plan feature
   # Requires manual approval for production deploys
   ```

---

## 📚 Reference

- **Vercel CLI Docs:** https://vercel.com/docs/cli
- **vercel.json Schema:** https://vercel.com/docs/projects/project-configuration
- **Environment Variables:** https://vercel.com/docs/projects/environment-variables

---

**Last Updated:** August 14, 2026  
**Status:** Ready to use  
**Next:** Fix lockfile, then use `vercel deploy`
