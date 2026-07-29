# 🚀 Vercel Dashboard to CLI Mapping

> Complete mapping of Vercel Dashboard sections to CLI commands

**Last Updated:** 2026-07-16  
**Purpose:** Map every Vercel dashboard section to its CLI equivalent

---

## 📋 Dashboard Navigation → CLI Commands

### **Overview**

**Dashboard:** Project overview, deployment status, quick stats

**CLI Commands:**
```bash
# Project overview
vercel project ls                        # List all projects
vercel list                              # List deployments for current project
vercel inspect <url>                     # Full deployment details

# Quick stats
vercel whoami                            # Current account/team
just vercel-projects                     # Comprehensive overview
```

---

### **Deployments**

**Dashboard:** View, manage, and inspect deployments

**CLI Commands:**
```bash
# List deployments
vercel list                              # Recent deployments (linked project)
vercel list <project-name>               # Deployments for specific project
vercel list --limit 20                   # Limit results
vercel list --meta gitBranch=main        # Filter by branch
vercel list --meta env=production        # Filter by environment

# Inspect deployment
vercel inspect <url>                     # Full deployment details
vercel inspect <url> --logs              # Include build logs
vercel inspect <url> --wait              # Wait for build to complete

# Manage deployments
vercel redeploy <url>                    # Redeploy existing deployment
vercel remove <url>                      # Delete deployment
vercel promote <url>                     # Promote deployment to production
vercel rollback                          # Rollback to previous deployment
vercel rollback <url>                    # Rollback to specific deployment

# Deployment metadata
vercel deploy --meta key=value           # Add metadata to deployment

# Just commands
just vercel-list                         # List deployments
just vercel-inspect <url>                # Inspect deployment
```

---

### **Logs**

**Dashboard:** View runtime and build logs

**CLI Commands:**
```bash
# View logs
vercel logs <url>                        # View logs for deployment
vercel logs <url> --follow               # Stream logs in real-time
vercel logs <url> --output <file>        # Save logs to file

# Filter logs
vercel logs --environment production     # Production logs only
vercel logs --status-code 5xx            # Server errors only
vercel logs --status-code 4xx            # Client errors only
vercel logs --since 30m                  # Last 30 minutes
vercel logs --since 1h                   # Last hour
vercel logs --since 1d                   # Last day
vercel logs --until "2024-01-01"         # Until specific date

# Build logs
vercel inspect <url> --logs              # Build logs included in inspect
vercel build --debug                     # Verbose build logs

# Runtime logs (via functions)
vercel logs <url> --limit 100            # Last 100 log entries
```

**Note:** For comprehensive log analysis, Vercel recommends using log drains (Datadog, Logtail, etc.)

---

### **Analytics**

**Dashboard:** Web analytics, page views, top pages

**CLI Commands:**
```bash
# No direct CLI equivalent for analytics dashboard
# Analytics are accessed via Vercel API

# Alternative: Access via API
curl -H "Authorization: Bearer $VERCEL_TOKEN" \
  "https://api.vercel.com/v1/analytics/<project-id>"

# View deployment performance
vercel inspect <url>                     # Includes performance metadata
```

**Recommendation:** Use Vercel Dashboard or API for analytics. No native CLI support.

---

### **Speed Insights**

**Dashboard:** Core Web Vitals, performance metrics

**CLI Commands:**
```bash
# No direct CLI support for Speed Insights
# Access via Vercel API or Dashboard

# View basic performance data
vercel inspect <url>                     # Includes build time, deployment size

# Alternative: Use Lighthouse CLI
npm install -g lighthouse
lighthouse https://your-app.vercel.app --view
```

**Recommendation:** Use Vercel Dashboard or integrate Lighthouse for performance testing.

---

### **Observability**

**Dashboard:** Monitors, log drains, integrations

**CLI Commands:**
```bash
# Log drains (requires API)
# Configured via Dashboard or API

# Monitor deployments
vercel inspect <url> --wait              # Monitor deployment status
vercel logs <url> --follow               # Monitor runtime logs

# Health checks (custom)
vercel curl /api/health                  # Test endpoint (requires vercel dev)
curl https://your-app.vercel.app/api/health

# Status monitoring
vercel list                              # Check deployment status
```

**Recommendation:** Configure observability integrations (Datadog, Sentry, etc.) via Dashboard.

---

### **Firewall**

**Dashboard:** DDoS protection, rate limiting, bot protection

**CLI Commands:**
```bash
# Firewall configuration is Dashboard-only
# No CLI support

# View firewall logs via API
curl -H "Authorization: Bearer $VERCEL_TOKEN" \
  "https://api.vercel.com/v1/firewall/logs/<project-id>"

# IP blocking via headers (in vercel.json)
{
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        {
          "key": "X-Frame-Options",
          "value": "DENY"
        }
      ]
    }
  ]
}
```

**Recommendation:** Configure firewall rules via Dashboard. Monitor via logs.

---

### **CDN**

**Dashboard:** Edge network, cache settings, purge cache

**CLI Commands:**
```bash
# Cache purge (requires new deployment)
vercel deploy --prod                     # New deployment = cache invalidation

# View CDN details
vercel inspect <url>                     # Shows deployment regions

# Configure cache headers (vercel.json)
{
  "headers": [
    {
      "source": "/static/(.*)",
      "headers": [
        {
          "key": "Cache-Control",
          "value": "public, max-age=31536000, immutable"
        }
      ]
    }
  ]
}

# Edge config (for dynamic CDN behavior)
vercel env pull                          # Pull edge config
```

**Recommendation:** Configure CDN behavior via `vercel.json`. Deploy to invalidate cache.

---

### **Environment Variables**

**Dashboard:** Manage environment variables and secrets

**CLI Commands:**
```bash
# List environment variables
vercel env ls                            # List all env vars
vercel env ls production                 # Production env vars only
vercel env ls preview                    # Preview env vars only
vercel env ls development                # Development env vars only

# Add environment variable
vercel env add                           # Interactive mode
vercel env add KEY                       # Add specific key
vercel env add KEY production            # Add for production only
vercel env add KEY production preview    # Add for multiple environments

# Remove environment variable
vercel env rm KEY                        # Remove env var
vercel env rm KEY production             # Remove from production only

# Pull environment variables (local development)
vercel env pull                          # Pull to .env.local
vercel env pull .env.development         # Pull to specific file
vercel env pull --environment=production # Pull production vars

# One-off env var for deployment
vercel deploy --env KEY=value            # Build-time + runtime
vercel deploy --build-env KEY=value      # Build-time only

# Just commands (custom)
just vercel-env-list                     # List env vars (if added to justfile)
just vercel-env-pull                     # Pull env vars
```

**Security Note:** Never commit `.env` files. Use `vercel env pull` in development.

---

### **Domains**

**Dashboard:** Custom domains, DNS, SSL certificates

**CLI Commands:**
```bash
# List domains
vercel domains ls                        # List all domains
vercel domains ls <project-name>         # Domains for specific project

# Add domain
vercel domains add <domain>              # Add domain to current project
vercel domains add <domain> <project>    # Add domain to specific project

# Remove domain
vercel domains rm <domain>               # Remove domain

# Inspect domain
vercel domains inspect <domain>          # Domain details

# Buy domain (via Vercel)
vercel domains buy <domain>              # Purchase domain

# Transfer domain
vercel domains transfer-in <domain>      # Transfer domain to Vercel

# DNS records (managed via Dashboard or API)
# No direct CLI support for DNS record management

# SSL certificates (automatic)
# Vercel handles SSL automatically for all domains
```

**Recommendation:** Use Dashboard for DNS management. CLI for domain assignment.

---

### **Connect**

**Dashboard:** Git integrations, connected repositories

**CLI Commands:**
```bash
# Link project to Git (done via Dashboard)
# No direct CLI support

# Link local project to Vercel project
vercel link                              # Interactive linking
vercel link --project=<project-name>     # Link to specific project

# Check link status
vercel whoami                            # Shows current scope
cat .vercel/project.json                 # View project link details

# Deploy from CLI (if not using Git integration)
vercel deploy --prod                     # Manual deployment
```

**Recommendation:** Set up Git integration via Dashboard. Use CLI for manual deployments.

---

### **Integrations**

**Dashboard:** Third-party integrations (Sentry, Datadog, etc.)

**CLI Commands:**
```bash
# No direct CLI support for integration management
# Integrations are configured via Dashboard or Marketplace

# View installed integrations (via API)
curl -H "Authorization: Bearer $VERCEL_TOKEN" \
  "https://api.vercel.com/v8/integrations"

# Trigger integration webhooks (custom)
# Depends on specific integration
```

**Recommendation:** Manage integrations via Vercel Dashboard or Integration Marketplace.

---

### **Storage**

**Dashboard:** Vercel KV, Postgres, Blob storage

**CLI Commands:**
```bash
# Vercel KV (Redis)
vercel kv                                # KV commands (if available)
# Note: Most KV operations done via SDK in code

# Vercel Postgres
vercel postgres                          # Postgres commands (if available)
# Note: Access via connection string in env vars

# Vercel Blob
vercel blob                              # Blob storage commands (if available)
# Note: Most blob operations done via SDK in code

# Environment setup for storage
vercel env pull                          # Pull storage connection strings
vercel link                              # Link to project with storage
```

**Recommendation:** Configure storage via Dashboard. Access via SDKs and connection strings.

---

### **Flags**

**Dashboard:** Feature flags, edge config

**CLI Commands:**
```bash
# Edge Config (for feature flags)
vercel env pull                          # Pull edge config as env vars

# No direct CLI for feature flag management
# Use Edge Config API or Dashboard

# Configure flags in code
# Access via @vercel/edge-config SDK
```

**Recommendation:** Manage feature flags via Dashboard or Edge Config API.

---

### **Agent**

**Dashboard:** Vercel AI Agent configuration

**CLI Commands:**
```bash
# No CLI support for Agent configuration
# Managed via Dashboard

# Deploy agent endpoints
vercel deploy --prod                     # Deploy agent code
vercel logs <url> --follow               # Monitor agent logs
```

**Recommendation:** Configure AI Agent via Dashboard.

---

### **AI Gateway**

**Dashboard:** AI model routing, caching, rate limiting

**CLI Commands:**
```bash
# No direct CLI support
# Configured via Dashboard

# Deploy AI Gateway endpoints
vercel deploy --prod                     # Deploy gateway code

# Monitor AI Gateway
vercel logs <url> --follow               # Monitor gateway logs
vercel logs --environment production     # Production logs
```

**Recommendation:** Configure AI Gateway via Dashboard. Monitor via logs.

---

### **Sandboxes**

**Dashboard:** Ephemeral preview environments

**CLI Commands:**
```bash
# Create preview deployment (similar to sandbox)
vercel deploy                            # Creates preview deployment
vercel deploy --meta pr=123              # Tag with PR number

# List preview deployments
vercel list --meta env=preview           # Filter preview deployments

# Remove preview deployment
vercel remove <url>                      # Delete specific deployment
```

**Recommendation:** Use Git integration for automatic preview deployments.

---

### **Workflows**

**Dashboard:** CI/CD workflows, GitHub Actions integration

**CLI Commands:**
```bash
# No direct CLI support
# Workflows configured via Dashboard or .github/workflows/

# Manual deployment (bypasses workflow)
vercel deploy --prod --yes               # Direct deployment

# View deployment triggered by workflow
vercel list --meta gitCommitSha=<sha>    # Find deployment by commit

# Example workflow file (.github/workflows/deploy.yml)
# See CI/CD section in main runbook
```

**Recommendation:** Configure workflows via Dashboard or Git provider (GitHub Actions, etc.).

---

### **Images**

**Dashboard:** Image optimization settings

**CLI Commands:**
```bash
# Image optimization is automatic in Next.js
# Configured via next.config.js or vercel.json

# Configure in vercel.json
{
  "images": {
    "domains": ["example.com"],
    "sizes": [640, 750, 828, 1080, 1200],
    "formats": ["image/avif", "image/webp"]
  }
}

# Deploy with image config
vercel deploy --prod                     # Applies image optimization settings

# No CLI commands for image optimization management
```

**Recommendation:** Configure image optimization in `next.config.js` or `vercel.json`.

---

### **Usage**

**Dashboard:** Bandwidth, function execution, build minutes

**CLI Commands:**
```bash
# View usage (requires API)
curl -H "Authorization: Bearer $VERCEL_TOKEN" \
  "https://api.vercel.com/v1/billing/usage"

# Usage breakdown
vercel usage                             # If available (check vercel help usage)
vercel usage --breakdown daily           # Daily breakdown (if available)

# View deployment size (proxy for usage)
vercel inspect <url>                     # Shows deployment size
vercel list                              # Shows build duration
```

**Recommendation:** Monitor usage via Dashboard. Use API for programmatic access.

---

### **Support**

**Dashboard:** Contact support, view tickets

**CLI Commands:**
```bash
# No CLI support for support tickets

# Get help
vercel help                              # CLI help
vercel help <command>                    # Command-specific help
vercel --version                         # Check version

# Useful for support requests
vercel inspect <url>                     # Deployment details
vercel inspect <url> --logs              # Logs for support
vercel whoami                            # Account info
```

**Recommendation:** Contact support via Dashboard or email (support@vercel.com).

---

### **Settings**

**Dashboard:** Project settings, team settings, billing

---

#### **Settings → General**

**Dashboard:** Project name, ID, toolbar, preview suffix, data preferences

**CLI Commands:**
```bash
# View project information
vercel project ls                        # List projects with names
cat .vercel/project.json                 # View local project link (includes ID)
vercel whoami                            # Current team/account

# Project ID (needed for API calls)
cat .vercel/project.json                 # Shows projectId
# Example: {"projectId":"prj_Z49vnvPHk3wka9sChzLDoHzVJdZI","orgId":"..."}

# Preview deployment suffix (vercel.json - limited)
# Cannot set custom preview domain via CLI
# Configure via Dashboard

# Vercel Toolbar settings
# Dashboard-only configuration

# Data preferences
# Dashboard-only setting

# Transfer project
# Dashboard-only operation
```

**Recommendation:** Most General settings are Dashboard-only. Use `vercel project ls` to list projects.

---

#### **Settings → Build and Deployment**

**Dashboard:** Build command, output directory, install command, framework preset

**CLI Commands:**
```bash
# Pull build settings
vercel pull                              # Downloads .vercel/project.json with settings

# View build settings
cat .vercel/project.json                 # Contains build configuration

# Override build settings (vercel.json)
{
  "buildCommand": "npm run build",
  "outputDirectory": "dist",
  "installCommand": "npm install",
  "framework": "nextjs",
  "devCommand": "npm run dev"
}

# Deploy with custom build command
vercel deploy --build-env NODE_ENV=production

# Skip build (prebuilt)
vercel build --prod                      # Build locally
vercel deploy --prebuilt --prod          # Deploy prebuilt

# View build logs
vercel inspect <url> --logs              # See build output
```

**Recommendation:** Configure defaults in Dashboard. Override with `vercel.json` for per-branch differences.

---

#### **Settings → Environments**

**Dashboard:** Configure production, preview, development targets

**CLI Commands:**
```bash
# List environment targets
vercel env ls                            # List env vars per environment
vercel target ls                         # List custom targets (if available)

# Deploy to specific environment
vercel deploy --prod                     # Production
vercel deploy                            # Preview (default)
vercel deploy --target=staging           # Custom environment

# Pull environment-specific settings
vercel pull --environment=production     # Pull production config
vercel pull --environment=preview        # Pull preview config
vercel pull --environment=development    # Pull development config

# Environment variables per environment
vercel env add KEY production            # Add to production only
vercel env add KEY preview               # Add to preview only
vercel env add KEY development           # Add to development only
vercel env add KEY production preview    # Add to multiple environments
```

**Recommendation:** Use CLI for environment-specific deployments and env vars.

---

#### **Settings → Git**

**Dashboard:** Connected Git repository, production branch, ignored build step

**CLI Commands:**
```bash
# Git integration is Dashboard-only setup
# Once connected, Git metadata flows automatically

# Link local project to Vercel
vercel link                              # Creates .vercel/ directory

# View Git metadata in deployments
vercel inspect <url>                     # Shows Git commit, branch, repo
vercel list --meta gitBranch=main        # Filter by branch
vercel list --meta gitCommitSha=<sha>    # Filter by commit

# Deploy with Git metadata (manual deploys)
vercel deploy --meta gitCommitSha=abc123
vercel deploy --meta gitBranch=feature-x
vercel deploy --meta gitCommitMessage="Fix bug"

# Production branch configuration
# Dashboard-only setting
```

**Recommendation:** Set up Git integration via Dashboard. Metadata flows automatically.

---

#### **Settings → Deployment Protection**

**Dashboard:** Password protection, trusted IPs, Vercel Authentication

**CLI Commands:**
```bash
# Deployment protection is Dashboard-only
# No CLI support for configuring protection

# Deploy with protection enabled (inherits settings)
vercel deploy                            # Uses project protection settings

# Access protected deployment
# Requires authentication via browser or auth token

# Custom protection via middleware (vercel.json + code)
# middleware.ts or middleware.js
export function middleware(request) {
  const basicAuth = request.headers.get('authorization')
  // Custom auth logic
}
```

**Recommendation:** Configure protection via Dashboard. Implement custom auth in code if needed.

---

#### **Settings → Passport (Beta)**

**Dashboard:** Advanced authentication features

**CLI Commands:**
```bash
# Passport is Dashboard-only (Beta feature)
# No CLI support

# Deploy with Passport enabled (inherits settings)
vercel deploy --prod
```

**Recommendation:** Configure Passport via Dashboard.

---

#### **Settings → Functions**

**Dashboard:** Function regions, memory, timeout, Node.js version

**CLI Commands:**
```bash
# Configure functions in vercel.json
{
  "functions": {
    "api/*.js": {
      "memory": 1024,
      "maxDuration": 10,
      "regions": ["iad1", "sfo1"]
    }
  }
}

# Deploy with function configuration
vercel deploy --prod                     # Applies vercel.json settings

# Override function regions at deploy time
vercel deploy --regions iad1,sfo1

# View function settings
vercel inspect <url>                     # Shows function configuration

# Pull function settings
vercel pull                              # Downloads function config
cat .vercel/project.json                 # View function defaults
```

**Recommendation:** Configure function defaults in Dashboard. Override with `vercel.json` per route.

---

#### **Settings → Cron Jobs**

**Dashboard:** Scheduled function execution

**CLI Commands:**
```bash
# Configure cron jobs in vercel.json
{
  "crons": [
    {
      "path": "/api/cleanup",
      "schedule": "0 0 * * *"
    },
    {
      "path": "/api/backup",
      "schedule": "0 */6 * * *"
    }
  ]
}

# Deploy with cron jobs
vercel deploy --prod                     # Activates cron jobs

# View cron job configuration
cat vercel.json                          # View cron definitions
vercel inspect <url>                     # Shows active crons

# Test cron endpoint manually
curl https://your-app.vercel.app/api/cleanup

# Cron job logs
vercel logs <url> --since 24h            # View recent cron executions
```

**Recommendation:** Define crons in `vercel.json`. Monitor via logs.

---

#### **Settings → Microfrontends**

**Dashboard:** Configure remote modules, shared dependencies

**CLI Commands:**
```bash
# Microfrontends configuration is primarily in code
# No specific CLI commands

# Configure in vercel.json (if needed)
{
  "builds": [
    {
      "src": "package.json",
      "use": "@vercel/static-build"
    }
  ]
}

# Deploy microfrontends
vercel deploy --prod                     # Deploys with MFE config

# View deployment structure
vercel inspect <url>                     # Shows build configuration
```

**Recommendation:** Configure MFE in code (Webpack Module Federation, etc.). Deploy normally.

---

#### **Settings → Project Members**

**Dashboard:** Invite team members, manage access

**CLI Commands:**
```bash
# Project members are managed at team level
# No direct CLI support for project-level permissions

# View team members
vercel teams ls                          # List teams
vercel whoami                            # Current team

# Switch team context
vercel switch <team>                     # Switch to team

# Team member management requires Dashboard or API
curl -H "Authorization: Bearer $VERCEL_TOKEN" \
  "https://api.vercel.com/v1/teams/<team-id>/members"
```

**Recommendation:** Manage team members via Dashboard.

---

#### **Settings → Drains**

**Dashboard:** Log drains to external services (Datadog, Logtail, etc.)

**CLI Commands:**
```bash
# Log drains are configured via Dashboard or API
# No CLI support

# View log drain configuration (via API)
curl -H "Authorization: Bearer $VERCEL_TOKEN" \
  "https://api.vercel.com/v1/integrations/log-drains"

# Once configured, all logs flow to drain automatically
vercel deploy --prod                     # Logs sent to configured drains

# Test by viewing logs
vercel logs <url> --follow               # See what's being sent
```

**Recommendation:** Configure log drains via Dashboard or integration marketplace.

---

#### **Settings → Security**

**Dashboard:** Security headers, CORS, CSP

**CLI Commands:**
```bash
# Configure security headers in vercel.json
{
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        {
          "key": "X-Content-Type-Options",
          "value": "nosniff"
        },
        {
          "key": "X-Frame-Options",
          "value": "DENY"
        },
        {
          "key": "X-XSS-Protection",
          "value": "1; mode=block"
        },
        {
          "key": "Strict-Transport-Security",
          "value": "max-age=63072000; includeSubDomains; preload"
        },
        {
          "key": "Content-Security-Policy",
          "value": "default-src 'self'; script-src 'self' 'unsafe-inline'"
        }
      ]
    }
  ]
}

# Deploy with security headers
vercel deploy --prod                     # Applies headers

# Test security headers
curl -I https://your-app.vercel.app      # View response headers

# CORS configuration
{
  "headers": [
    {
      "source": "/api/(.*)",
      "headers": [
        { "key": "Access-Control-Allow-Origin", "value": "*" },
        { "key": "Access-Control-Allow-Methods", "value": "GET,POST,PUT,DELETE" },
        { "key": "Access-Control-Allow-Headers", "value": "Content-Type" }
      ]
    }
  ]
}
```

**Recommendation:** Define security headers in `vercel.json`. Test with curl.

---

#### **Settings → Networking**

**Dashboard:** Custom domains, SSL, redirects, rewrites

**CLI Commands:**
```bash
# Domains
vercel domains ls                        # List domains
vercel domains add <domain>              # Add domain
vercel domains rm <domain>               # Remove domain

# SSL certificates (automatic)
# Vercel handles SSL automatically
# No CLI commands needed

# Redirects in vercel.json
{
  "redirects": [
    {
      "source": "/old-path",
      "destination": "/new-path",
      "permanent": true
    },
    {
      "source": "/blog/:slug",
      "destination": "/news/:slug",
      "statusCode": 301
    }
  ]
}

# Rewrites in vercel.json
{
  "rewrites": [
    {
      "source": "/api/:path*",
      "destination": "https://api.example.com/:path*"
    }
  ]
}

# Deploy with networking config
vercel deploy --prod                     # Applies redirects/rewrites

# Test redirects
curl -I https://your-app.vercel.app/old-path
```

**Recommendation:** Configure domains via CLI. Define redirects/rewrites in `vercel.json`.

---

#### **Settings → Activity**

**Dashboard:** Audit log, deployment history, member activity

**CLI Commands:**
```bash
# View deployment activity
vercel list                              # Recent deployments
vercel list --limit 50                   # More deployments

# View deployment details
vercel inspect <url>                     # Full details including creator

# Filter deployments
vercel list --meta gitBranch=main        # By branch
vercel list --meta gitCommitSha=<sha>    # By commit

# Audit log requires API
curl -H "Authorization: Bearer $VERCEL_TOKEN" \
  "https://api.vercel.com/v1/teams/<team-id>/audit-log"
```

**Recommendation:** View deployment activity via CLI. Full audit log via Dashboard or API.

---

#### **Settings → Advanced**

**Dashboard:** Project deletion, transfer, danger zone operations

**CLI Commands:**
```bash
# Project removal (DANGEROUS)
# Dashboard-only for safety

# Remove all deployments (bulk delete)
vercel remove <project-name> --safe --yes  # Removes non-aliased deployments

# Transfer project
# Dashboard-only operation

# View project for transfer preparation
vercel project ls                        # List projects
cat .vercel/project.json                 # View project details

# Export project configuration before transfer
vercel pull                              # Download all settings
vercel env pull                          # Download env vars
# Save vercel.json, package.json, etc.
```

**Recommendation:** Use Dashboard for dangerous operations (delete, transfer). Backup via `vercel pull` first.

---

### **Settings - Complete Summary**

| Setting Section | CLI Support | Commands |
|----------------|-------------|----------|
| **General** | ⚠️ Partial | `vercel project ls`, view via `.vercel/project.json` |
| **Build & Deployment** | ✅ Good | `vercel pull`, configure via `vercel.json` |
| **Environments** | ✅ Full | `vercel deploy --target`, `vercel env` |
| **Git** | ⚠️ Partial | Setup via Dashboard, metadata via `--meta` |
| **Deployment Protection** | ❌ None | Dashboard-only |
| **Passport** | ❌ None | Dashboard-only (Beta) |
| **Functions** | ✅ Good | Configure via `vercel.json`, `--regions` flag |
| **Cron Jobs** | ✅ Full | Define in `vercel.json` |
| **Microfrontends** | ⚠️ Partial | Configure in code, deploy normally |
| **Project Members** | ❌ None | Dashboard or API |
| **Drains** | ❌ None | Dashboard or API |
| **Security** | ✅ Full | Configure headers in `vercel.json` |
| **Networking** | ✅ Good | `vercel domains`, redirects in `vercel.json` |
| **Activity** | ⚠️ Partial | `vercel list` for deployments, API for audit log |
| **Advanced** | ❌ None | Dashboard-only (safety) |

---

**Overall Settings CLI Coverage:** ⚠️ Partial

**Recommendation:** Use `vercel pull` to sync project configuration locally. Most infrastructure-as-code via `vercel.json`. Team/access management via Dashboard.

---

## 📊 CLI Coverage Summary

### **Main Dashboard Sections**

| Dashboard Section | CLI Support | Alternative |
|-------------------|-------------|-------------|
| Overview | ✅ Full | `vercel list`, `vercel inspect` |
| Deployments | ✅ Full | `vercel list`, `vercel promote`, `vercel rollback` |
| Logs | ✅ Full | `vercel logs`, `vercel inspect --logs` |
| Analytics | ❌ None | Dashboard or API |
| Speed Insights | ❌ None | Dashboard or Lighthouse |
| Observability | ⚠️ Partial | Configure via Dashboard, monitor via logs |
| Firewall | ❌ None | Dashboard only |
| CDN | ⚠️ Partial | Configure via `vercel.json` |
| Environment Variables | ✅ Full | `vercel env` commands |
| Domains | ✅ Good | `vercel domains` commands |
| Connect | ⚠️ Partial | `vercel link` for local |
| Integrations | ❌ None | Dashboard or Marketplace |
| Storage | ⚠️ Partial | Configure via Dashboard, use SDKs |
| Flags | ❌ None | Dashboard or Edge Config API |
| Agent | ❌ None | Dashboard only |
| AI Gateway | ❌ None | Dashboard only |
| Sandboxes | ⚠️ Partial | Preview deployments via `vercel deploy` |
| Workflows | ❌ None | Git provider or Dashboard |
| Images | ⚠️ Partial | Configure via `vercel.json` |
| Usage | ❌ None | Dashboard or API |
| Support | ❌ None | Dashboard or email |

---

### **Settings Subsections**

| Settings Section | CLI Support | Alternative |
|-----------------|-------------|-------------|
| Settings → General | ⚠️ Partial | `vercel project ls`, `.vercel/project.json` |
| Settings → Build & Deployment | ✅ Good | `vercel pull`, `vercel.json` |
| Settings → Environments | ✅ Full | `vercel deploy --target`, `vercel env` |
| Settings → Git | ⚠️ Partial | Dashboard setup, `--meta` flags |
| Settings → Deployment Protection | ❌ None | Dashboard only |
| Settings → Passport (Beta) | ❌ None | Dashboard only |
| Settings → Functions | ✅ Good | `vercel.json`, `--regions` |
| Settings → Cron Jobs | ✅ Full | `vercel.json` crons |
| Settings → Microfrontends | ⚠️ Partial | Code configuration |
| Settings → Project Members | ❌ None | Dashboard or API |
| Settings → Drains | ❌ None | Dashboard or API |
| Settings → Security | ✅ Full | `vercel.json` headers |
| Settings → Networking | ✅ Good | `vercel domains`, `vercel.json` |
| Settings → Activity | ⚠️ Partial | `vercel list`, API for audit |
| Settings → Advanced | ❌ None | Dashboard only (safety) |

---

### **Overall Coverage**

- **✅ Full CLI Support:** 8 sections (Deployments, Logs, Env Vars, Environments, Cron Jobs, Security, etc.)
- **⚠️ Partial CLI Support:** 13 sections (Settings, CDN, Git, Storage, etc.)
- **❌ No CLI Support:** 15 sections (Analytics, Firewall, Integrations, Protection, etc.)

**Legend:**
- ✅ Full: Complete CLI coverage
- ⚠️ Partial: Some CLI support, some Dashboard-only
- ❌ None: Dashboard or API only

---

## 🎯 Quick Reference by Task

### **Deployment Management**
```bash
vercel list                              # List deployments
vercel inspect <url>                     # Inspect deployment
vercel promote <url>                     # Promote to production
vercel rollback                          # Rollback
vercel remove <url>                      # Delete deployment
```

### **Environment Management**
```bash
vercel env ls                            # List env vars
vercel env add                           # Add env var
vercel env pull                          # Pull to .env.local
vercel env rm KEY                        # Remove env var
```

### **Domain Management**
```bash
vercel domains ls                        # List domains
vercel domains add <domain>              # Add domain
vercel domains rm <domain>               # Remove domain
```

### **Monitoring & Logs**
```bash
vercel logs <url>                        # View logs
vercel logs <url> --follow               # Stream logs
vercel logs --status-code 5xx            # Error logs
vercel inspect <url> --logs              # Build logs
```

### **Project Management**
```bash
vercel project ls                        # List projects
vercel link                              # Link local to project
vercel pull                              # Pull project config
vercel whoami                            # Current account/team
```

---

## 📚 Related Documentation

- **Full Runbook:** `docs/runbooks/VERCEL_CLI_—_ADMIN_&_OWNER_RUNBOOK.md`
- **Quick Reference:** `docs/VERCEL_QUICK_REFERENCE.md`
- **Project Inventory:** `docs/PROJECT_INVENTORY.md`

---

## 💡 Best Practices

1. **Use CLI for:**
   - Deployments and rollbacks
   - Environment variables
   - Logs and monitoring
   - Domain management

2. **Use Dashboard for:**
   - Analytics and insights
   - Firewall configuration
   - Integration setup
   - Team and billing management
   - Storage configuration

3. **Use API for:**
   - Programmatic access
   - Custom integrations
   - Usage monitoring
   - Advanced automation

4. **Hybrid Approach:**
   - Configure via Dashboard
   - Deploy and manage via CLI
   - Monitor via both

---

**Need help?** Run `vercel help <command>` for command-specific documentation.
