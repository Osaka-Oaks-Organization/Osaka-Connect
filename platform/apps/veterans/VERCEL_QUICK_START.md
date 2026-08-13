# ⚡ Vercel Quick Start Guide

Get your app deployed to Vercel in 5 minutes!

---

## 🚀 **Deploy Now (CLI)**

### Step 1: Link Project (First Time Only)

```bash
# Navigate to project
cd /Users/m1876041/Documents/MYHOME/CODE/platform/apps/veterans

# Login to Vercel
vercel login

# Link to Vercel project
vercel link
```

**Follow the prompts:**

- **Set up and deploy?** Y
- **Which scope?** Choose your team/personal account
- **Link to existing project?** N (create new)
- **What's your project's name?** veterans-connect
- **In which directory is your code?** ./ (press Enter)

This creates `.vercel/` folder with project config.

### Step 2: Deploy to Production

```bash
# Deploy to production
vercel --prod
```

**Done!** Your app is live at: `https://veterans-connect.vercel.app`

---

## 🔐 **Set Environment Variables**

### Option A: Via CLI (Recommended)

```bash
# Session secret (44+ chars)
vercel env add SESSION_SECRET production

# Okta credentials
vercel env add OKTA_CLIENT_ID production
vercel env add OKTA_CLIENT_SECRET production
vercel env add OKTA_ISSUER production
vercel env add OKTA_ORG_URL production

# Database (optional)
vercel env add DATABASE_URL production
```

Paste the values when prompted.

### Option B: Via Dashboard

1. Go to [vercel.com](https://vercel.com)
2. Select your project → **Settings** → **Environment Variables**
3. Add each variable:

| Name                 | Value (from .env.local)                      | Environment |
| -------------------- | -------------------------------------------- | ----------- |
| `SESSION_SECRET`     | Your 44-char secret                          | Production  |
| `OKTA_CLIENT_ID`     | `0oa161j3w34Vhe0Pw698`                       | Production  |
| `OKTA_CLIENT_SECRET` | Your Okta secret                             | Production  |
| `OKTA_ISSUER`        | `https://login.osakaoaks.org/oauth2/default` | Production  |
| `OKTA_ORG_URL`       | `https://login.osakaoaks.org`                | Production  |
| `DATABASE_URL`       | Your Neon/Postgres URL                       | Production  |

### Step 3: Redeploy with Env Vars

```bash
# Force rebuild with new env vars
vercel --prod --force
```

---

## 🤖 **GitLab CI/CD Automation**

### Step 1: Get Vercel IDs

```bash
# After running `vercel link`, get project details
cat .vercel/project.json
```

**Copy these values:**

- `orgId` - Your Vercel organization ID
- `projectId` - Your project ID

### Step 2: Add GitLab Variables

Go to your GitLab project:
**Settings → CI/CD → Variables → Add Variable**

| Key                 | Value                                                                                 | Protected | Masked |
| ------------------- | ------------------------------------------------------------------------------------- | --------- | ------ |
| `VERCEL_TOKEN`      | Your Vercel token from [vercel.com/account/tokens](https://vercel.com/account/tokens) | ✅        | ✅     |
| `VERCEL_ORG_ID`     | From `.vercel/project.json`                                                           | ✅        | ❌     |
| `VERCEL_PROJECT_ID` | From `.vercel/project.json`                                                           | ✅        | ❌     |

**Get Vercel Token:**

1. Go to [vercel.com/account/tokens](https://vercel.com/account/tokens)
2. Click **Create**
3. Name: `GitLab CI`
4. Scope: Full Account
5. **Copy token** (you'll only see it once!)

### Step 3: Push to GitLab

```bash
# Commit Vercel config files
git add .vercelignore .gitlab-ci.yml vercel.json package.json
git commit -m "feat: add Vercel deployment pipeline"

# Push to trigger CI/CD
git push origin main
```

**Watch the pipeline:**

- Go to GitLab → **CI/CD → Pipelines**
- Click latest pipeline
- Manual trigger: Click ▶️ on `deploy:vercel:production`

---

## 📋 **Quick Commands**

### Deploy Commands

```bash
# Preview deployment (auto URL)
npm run deploy

# Production deployment
npm run deploy:prod

# Or use vercel directly
vercel                    # Preview
vercel --prod            # Production
vercel --prod --force    # Force rebuild
```

### Environment Management

```bash
# Pull env vars to local
npm run vercel:env

# View logs
npm run vercel:logs

# List deployments
vercel list

# Inspect current deployment
vercel inspect
```

---

## 🧪 **Test Your Deployment**

### 1. Check Deployment URL

```bash
# After deployment, visit:
open https://veterans-connect.vercel.app

# Or your custom domain:
open https://your-domain.com
```

### 2. Test Okta Login

```
1. Click "Okta login" button
2. Authenticate with Okta
3. Should redirect to /staff dashboard
```

### 3. Verify Environment Variables

```bash
# Check build logs
vercel logs --build

# Should see:
# ✓ Environment variables loaded
# ✓ SESSION_SECRET: [REDACTED]
# ✓ OKTA_CLIENT_ID: 0oa161j3w34Vhe0Pw698
```

---

## 🔧 **Update Okta Redirect URIs**

### Vercel Deployment URLs

Add these to Okta Admin Console:

**Production:**

```
https://veterans-connect.vercel.app/api/auth/okta/callback
```

**Preview (wildcard):**

```
https://*.vercel.app/api/auth/okta/callback
```

**Custom Domain (if you have one):**

```
https://your-domain.com/api/auth/okta/callback
```

### How to Update

1. Go to **Okta Admin Console**
2. **Applications → Applications**
3. Select your OIDC app
4. **General → General Settings → Edit**
5. **Sign-in redirect URIs** → Add URLs above
6. **Save**

---

## 🎯 **Deployment Checklist**

### Initial Setup

- [x] Vercel CLI installed (`vercel --version`)
- [ ] Logged in to Vercel (`vercel login`)
- [ ] Project linked (`vercel link`)
- [ ] Environment variables added
- [ ] Deployed to production (`vercel --prod`)

### GitLab CI/CD

- [ ] `VERCEL_TOKEN` added to GitLab
- [ ] `VERCEL_ORG_ID` added to GitLab
- [ ] `VERCEL_PROJECT_ID` added to GitLab
- [ ] Pipeline triggered successfully

### OAuth Configuration

- [ ] Okta redirect URIs updated
- [ ] Login.gov redirect URIs updated (if using)
- [ ] Test Okta login on production
- [ ] Test staff dashboard access

### Domain & DNS (Optional)

- [ ] Custom domain added in Vercel
- [ ] DNS records updated
- [ ] SSL certificate provisioned
- [ ] Okta redirect URIs updated for custom domain

---

## 🐛 **Quick Troubleshooting**

### Build Failed

```bash
# Check logs
vercel logs --build

# Common fix: clear cache and rebuild
vercel --prod --force
```

### Env Vars Not Loading

```bash
# List current env vars
vercel env ls

# Re-add missing variable
vercel env add VARIABLE_NAME production

# Redeploy
vercel --prod --force
```

### Redirect URI Mismatch

```
Error: redirect_uri does not match
```

**Fix:**

1. Get your Vercel URL: `vercel inspect`
2. Add to Okta redirect URIs
3. Test again

### Database Connection Error

```bash
# Verify DATABASE_URL is set
vercel env ls | grep DATABASE

# Check if Vercel IPs are allowed in Neon
# Add Vercel IPs to your database allowlist
```

---

## 📊 **Monitor Your Deployment**

### Vercel Dashboard

- **Deployments**: [vercel.com/dashboard](https://vercel.com/dashboard)
- **Analytics**: Check performance & usage
- **Logs**: Real-time function logs

### GitLab Pipeline

- **Pipelines**: `gitlab.com/your-org/veterans/-/pipelines`
- **Environments**: `gitlab.com/your-org/veterans/-/environments`

---

## 🎉 **Success!**

Your app is now live on Vercel! 🚀

**Next steps:**

1. Test all functionality
2. Monitor logs for errors
3. Set up custom domain (optional)
4. Configure alerting (optional)

---

## 📚 **More Resources**

- **Full Guide**: `VERCEL_DEPLOYMENT.md`
- **Vercel Docs**: [vercel.com/docs](https://vercel.com/docs)
- **GitLab CI/CD**: See `.gitlab-ci.yml`

**Need help?** Check `VERCEL_DEPLOYMENT.md` for detailed troubleshooting! 💡
