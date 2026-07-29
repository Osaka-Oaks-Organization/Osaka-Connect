# Vercel CLI — Admin & Owner Runbook

**Audience:** Team Owners / Admins who deploy, manage access, and respond to incidents.
**Scope:** `vercel` CLI — auth, scopes, deploys, promotion, rollback, env vars, CI/CD, billing.

> Verify your CLI version: `vercel --version`. Vercel ships the CLI weekly; command surface below reflects mid-2026 docs. Run `vercel help <command>` for authoritative flags on your version.

---

## Table of Contents

1. [Mental Model](#1-mental-model)
2. [Install & Upgrade](#2-install--upgrade)
3. [Authentication](#3-authentication)
4. [Scopes, Teams & Linking](#4-scopes-teams--linking)
5. [Project Anatomy](#5-project-anatomy)
6. [Deployments](#6-deployments)
7. [Environments & Targets](#7-environments--targets)
8. [Promotion & Staged Production](#8-promotion--staged-production)
9. [Rollback Procedures](#9-rollback-procedures)
10. [Environment Variables & Secrets](#10-environment-variables--secrets)
11. [Local Development](#11-local-development)
12. [CI/CD Setup](#12-cicd-setup)
13. [Access Control & Billing](#13-access-control--billing)
14. [Incident Runbooks](#14-incident-runbooks)
15. [Troubleshooting](#15-troubleshooting)
16. [Quick Reference Card](#16-quick-reference-card)

---

## 1. Mental Model

Vercel is **immutable deployments + a mutable pointer**.

```
Every push  →  a new Deployment (permanent, immutable, own URL)
                     │
                     ├── Preview deployment    → xyz-abc123.vercel.app
                     └── Production deployment → xyz-abc123.vercel.app
                                                       │
                              Production domains ──────┘  (an ALIAS pointing at one deployment)
                                                       
        example.com  ────────► deployment_abc  (the "Current" deployment)
```

**This single fact explains almost everything:**

- Deployments are **never modified**. You never "update prod" — you build a new deployment and **repoint the domain**.
- **Rollback = repointing the alias.** No rebuild. Instant. That's why it's called *Instant Rollback*.
- **Promotion = repointing the alias.** Also no rebuild.
- Old deployments stay reachable forever at their unique URL (subject to plan retention).

### Vercel vs Firebase mental model

| | Firebase | Vercel |
|---|---|---|
| Deploy unit | Mutates the live site | New immutable deployment |
| Rollback | Redeploy old code / Console history | Repoint alias — instant, no rebuild |
| Config source of truth | `firebase.json` in repo | Dashboard project settings **+** `vercel.json` |
| Env vars | `.env` + Secret Manager | Vercel-hosted, pulled with `vercel env pull` |
| Org unit | GCP project + IAM | Team (scope) |

**The biggest gotcha for Firebase people:** on Vercel, a lot of config lives in the **dashboard**, not the repo. Build command, install command, root directory, node version, env vars — all dashboard-side by default. `vercel.json` overrides some but not all. Know which is which.

---

## 2. Install & Upgrade

### npm / pnpm

```bash
pnpm i -g vercel
npm i -g vercel
```

### Pin it per-project (recommended — avoids version drift across the team and CI)

```bash
pnpm add -D vercel
npx vercel --version
```

```json
{
  "scripts": {
    "deploy": "vercel deploy --prod",
    "preview": "vercel deploy",
    "pull": "vercel pull --environment=development",
    "dev": "vercel dev"
  },
  "devDependencies": {
    "vercel": "^48.0.0"
  }
}
```

### Native binaries (experimental — good for slim CI containers)

Native CLI binaries are available as an experimental opt-in install, useful in environments where installing and maintaining Node.js is unnecessary or inconvenient, such as lightweight containers or CI jobs.

```bash
pnpm i -g @vercel/vc-native -f      # -f required: replaces the standard vercel/vc bin links
```

Runs on macOS, Linux, and Windows across x64 and arm64.

### Upgrade

```bash
vercel --version
vercel upgrade                # upgrade to latest
vercel upgrade --dry-run      # see what would change
vercel upgrade --enable-auto  # auto-update
```

---

## 3. Authentication

### Interactive (local dev)

```bash
vercel login                 # email magic link
vercel login you@corp.com
vercel login --github        # OAuth via GitHub
vercel whoami                # who am I right now?
vercel logout
```

Credentials land in `~/.local/share/com.vercel.cli/auth.json` (Linux) / `~/Library/Application Support/com.vercel.cli/` (macOS).

### CI / non-interactive

Vercel CLI requires login before accessing resources. In CI where manual input isn't possible, create a token on your tokens page and authenticate via either the `VERCEL_TOKEN` environment variable or the `--token` option.

**Use the env var, not the flag.** Using `VERCEL_TOKEN` is recommended for CI/CD because it avoids exposing the token in command-line arguments, which can be visible in process lists and logs. If both are provided, `--token` takes precedence.

```bash
# ✅ Correct
export VERCEL_TOKEN="xxxx"
vercel deploy --prod --yes

# ❌ Token leaks into `ps`, shell history, and CI logs
vercel deploy --prod --token="xxxx"
```

### Token management

```bash
vercel tokens ls
vercel tokens add "GitHub Actions — myapp prod"
vercel tokens rm tok_abc123
```

**Token hygiene for owners:**

- One token **per system**, named for that system. Never a shared "CI token."
- Tokens inherit **your full account access**. A personal token on a Hobby account can nuke every project you own.
- On Team plans, prefer a **dedicated service/bot account** added to the team with a scoped role, and issue the token from *that* account.
- Rotate quarterly. `vercel tokens ls` shows creation dates — audit them.
- Revoke immediately on offboarding.

### Global options (work on nearly every command)

| Flag | Meaning |
|---|---|
| `--scope <slug>` | Run against a specific team/personal scope |
| `--token <t>` | Auth token (prefer `VERCEL_TOKEN`) |
| `--cwd <path>` | Run as if in another directory |
| `--yes` / `-y` | Skip confirmation prompts — **required in CI** |
| `--non-interactive` | Error instead of prompting |
| `--debug` / `-d` | Verbose output |
| `--local-config <f>` | Use a different `vercel.json` |
| `--global-config <d>` | Use a different config dir (useful for multi-account CI) |
| `--no-color` | Plain output for logs |

---

## 4. Scopes, Teams & Linking

### Scopes

A **scope** is either your personal account or a team. Almost every mistake in Vercel admin traces back to being in the wrong scope.

```bash
vercel whoami                  # current user
vercel switch                  # interactive scope picker
vercel switch my-team          # switch directly
vercel teams ls                # teams I belong to
vercel deploy --scope my-team  # override for one command
```

### Linking a directory to a project

```bash
vercel link                      # interactive: pick scope + project
vercel link --yes                # accept defaults
vercel link --project my-app
vercel link ./apps/web           # link a subdirectory (monorepo)
```

This writes `.vercel/project.json`:

```json
{
  "projectId": "prj_xxxxxxxxxxxx",
  "orgId": "team_xxxxxxxxxxxx"
}
```

> **`.vercel/` must be gitignored.** The CLI adds it automatically. In CI you supply `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID` as env vars instead of committing this file.

### Projects

```bash
vercel project ls
vercel project add my-new-app
vercel project inspect my-app
vercel project rm my-app          # ⚠️ destructive
vercel open                       # open current project in dashboard
```

### Git connection

```bash
vercel git ls
vercel git connect                # link the repo → auto-deploy on push
vercel git connect https://github.com/org/repo
vercel git disconnect
```

---

## 5. Project Anatomy

### Where config actually lives

| Setting | Lives in | Overridable in `vercel.json`? |
|---|---|---|
| Build command | Dashboard | ✅ `buildCommand` |
| Output directory | Dashboard | ✅ `outputDirectory` |
| Install command | Dashboard | ✅ `installCommand` |
| Framework preset | Dashboard | ✅ `framework` |
| Root directory | Dashboard | ❌ **Dashboard only** |
| Node version | Dashboard | ❌ (use `engines` in `package.json`) |
| Environment variables | Dashboard / CLI | ❌ (never commit them) |
| Production branch | Dashboard | ❌ |
| Headers / redirects / rewrites | — | ✅ |
| Cron jobs | — | ✅ `crons` |
| Function region/memory | Dashboard defaults | ✅ `functions` |

**Owner takeaway:** `vercel.json` is *not* a complete infrastructure-as-code story. Root directory, production branch, and env vars are dashboard state. Document them, or you can't rebuild the project from the repo.

### `vercel.json` — annotated

```jsonc
{
  "$schema": "https://openapi.vercel.sh/vercel.json",

  "framework": "nextjs",
  "buildCommand": "pnpm build",
  "installCommand": "pnpm install --frozen-lockfile",
  "outputDirectory": ".next",

  "regions": ["iad1"],                      // pin function region near your DB

  "functions": {
    "app/api/heavy/route.ts": {
      "memory": 3009,
      "maxDuration": 60
    }
  },

  "headers": [
    {
      "source": "/assets/(.*)",
      "headers": [
        { "key": "Cache-Control", "value": "public, max-age=31536000, immutable" }
      ]
    },
    {
      "source": "/(.*)",
      "headers": [
        { "key": "X-Content-Type-Options", "value": "nosniff" },
        { "key": "X-Frame-Options", "value": "DENY" },
        { "key": "Strict-Transport-Security", "value": "max-age=63072000; includeSubDomains; preload" }
      ]
    }
  ],

  "redirects": [
    { "source": "/old", "destination": "/new", "permanent": true }
  ],

  "rewrites": [
    { "source": "/api/legacy/:path*", "destination": "https://old-api.example.com/:path*" }
  ],

  "crons": [
    { "path": "/api/cron/daily", "schedule": "0 10 * * *" }
  ],

  "git": {
    "deploymentEnabled": { "main": true, "dependabot/**": false }
  }
}
```

### `.gitignore` essentials

```gitignore
.vercel/
.env
.env.local
.env.*.local
.next/
.turbo/
node_modules/
```

---

## 6. Deployments

### The command

```bash
vercel                  # deploy to PREVIEW (default, no subcommand needed)
vercel deploy           # same thing
vercel deploy --prod    # deploy to PRODUCTION
```

> **Note the asymmetry vs Firebase:** bare `vercel` is *safe* — it goes to preview. Bare `firebase deploy` is *dangerous* — it goes to prod. Muscle memory transfers badly. Be aware.

### Key deploy flags

| Flag | Effect |
|---|---|
| `--prod` | Deploy to production target |
| `--target=<env>` | Deploy to a custom environment (e.g. `staging`) |
| `--prebuilt` | Upload `.vercel/output` — skip Vercel's build step |
| `--skip-domain` | Production deploy **without** assigning domains (staged) |
| `--archive=tgz` | Upload as tarball — faster for many small files |
| `--force` | Skip the build cache |
| `--yes` / `-y` | No prompts |
| `--regions <r>` | Where functions run |
| `--public` | Expose source at `/_src` — ⚠️ rarely what you want |
| `--env KEY=val` | One-off build-time env var |
| `--build-env KEY=val` | Build-only env var |
| `--meta key=value` | Attach metadata (great for tracing deploys to PRs) |

### Two deploy models — pick one

| | **Git-connected (recommended)** | **CLI-driven** |
|---|---|---|
| Trigger | Push to branch | `vercel deploy --prod` |
| Build runs on | Vercel | Vercel or your CI |
| Preview URLs | Automatic per PR, with comments | Manual |
| Rollback | Dashboard / `vercel rollback` | Same |
| Best for | 95% of teams | Monorepos with custom orchestration, air-gapped builds, non-Git sources |

**Recommendation: use Git integration.** It's the proven path — automatic previews, PR comments, commit metadata, and correct env var scoping for free. Reach for CLI deploys only when you have a specific reason.

### Build locally, deploy prebuilt

Useful when you need the build to run in *your* CI (private registries, secrets that can't go to Vercel, custom toolchains).

```bash
vercel pull --yes --environment=production   # fetch project settings + env vars
vercel build --prod                          # builds into .vercel/output
vercel deploy --prebuilt --prod --yes        # upload the artifact
```

This is the **canonical CI sequence.** Memorize it.

### Inspect and list

```bash
vercel list                          # recent deployments for linked project
vercel list my-app
vercel list --meta gitBranch=main

vercel inspect <url-or-id>           # full detail on one deployment
vercel inspect <url> --logs          # include build logs
vercel inspect <url> --wait          # block until build finishes

vercel redeploy <url-or-id>          # rebuild an existing deployment
vercel remove <url>                  # delete a deployment
vercel remove my-app --safe --yes    # bulk remove, skip aliased ones
```

---

## 7. Environments & Targets

Vercel has three built-in environments plus custom ones:

| Environment | Created by | Env vars scope |
|---|---|---|
| **Production** | Push to production branch, or `--prod` | Production |
| **Preview** | Any other branch / plain `vercel` | Preview (optionally per-branch) |
| **Development** | `vercel dev` / local | Development |
| **Custom** (e.g. `staging`) | `vercel deploy --target=staging` | That environment's vars |

```bash
vercel target ls                     # list custom environments
vercel deploy --target=staging
```

Custom environments give you a stable, named, domain-attached environment that isn't production — the thing most teams fake with a second project. Use them instead of duplicating projects.

---

## 8. Promotion & Staged Production

### Why this matters

Default behavior: push to `main` → build → **domains flip automatically**. No human gate. For many teams that's fine. For anything with real users, you want a gate.

### Staged production deploy (the gate)

The `--skip-domain` option disables automatic promotion (aliasing) of domains to a new production deployment. You then use `vercel promote` to complete the domain assignment later. It must be used with `--prod`.

```bash
# 1. Build and deploy to production — but DON'T flip traffic
vercel deploy --prod --skip-domain --yes
# → https://myapp-a1b2c3.vercel.app  (built as production, domains NOT assigned)

# 2. Test that exact deployment. Smoke tests, manual QA, whatever.
vercel curl /api/health --deployment https://myapp-a1b2c3.vercel.app
vercel httpstat / --deployment https://myapp-a1b2c3.vercel.app

# 3. When satisfied — flip the domains. No rebuild.
vercel promote https://myapp-a1b2c3.vercel.app
vercel promote status
```

To make this the default for Git pushes, turn off **Auto-assign Custom Production Domains** in Project Settings.

### Promoting a preview to production

```bash
vercel promote <preview-url>          # prompts for confirmation
vercel promote <preview-url> --yes    # skip the prompt
```

⚠️ Promoting a **preview** deployment results in a **new production deployment** (it was built with preview env vars, so it must be rebuilt with production ones). Promoting a deployment already built for production is instant.

```bash
vercel promote <url> --timeout=5m     # default is 3m
vercel promote <url> --timeout=0      # fire and forget
```

### Rolling releases (canary)

Gradually shift traffic instead of an all-at-once flip.

```bash
vercel rolling-release configure --cfg='{...}'
vercel rolling-release start --dpl=<deployment-id>
vercel rolling-release approve --dpl=<deployment-id>    # advance to next stage
vercel rolling-release complete --dpl=<deployment-id>   # go to 100%
```

Enable in Project Settings → Build & Deployment → Rolling Releases. **Enable Skew Protection alongside it** — Vercel explicitly recommends this, because during a rolling release two versions serve simultaneously and clients can otherwise request assets from the wrong build.

> If you disable Rolling Releases via config while one is in progress, that alone does not stop the active release — you must still call `complete` or `rollback` to resolve it.

---

## 9. Rollback Procedures

### The core command

```bash
vercel rollback                     # interactive: pick a deployment
vercel rollback <url-or-id>         # roll back to a specific one
vercel rollback status              # check pending rollback
vercel rollback status my-app
```

Rolling back promotes a previous deployment to production and repoints the domains. **No rebuild. Seconds, not minutes.**

### ⚠️ The three things everyone gets wrong

**1. Rollback freezes your pipeline.**

After a rollback, Vercel turns off auto-assignment of production domains. New pushes to your production branch **won't replace the rolled-back deployment**. This is deliberate — it stops the bad deploy from immediately re-shipping. But it means your CI will appear to "work" while nothing reaches users.

**Undo it by promoting:**

```bash
vercel promote <deployment-url>
```

Promoting restores auto-assignment of production domains and returns the project to normal deploy behavior.

**2. Hobby plan can only go back one deployment.**

On the Hobby plan you can only roll back to the **previous** production deployment. Passing an earlier deployment ID or URL returns an error — you need Pro to roll back further.

**3. No parallel rollbacks.**

Only one deployment can be rolled back at a time per project. The rolled-back deployment stays disabled in your list and can be re-reverted later.

### Incident sequence — production is broken

```bash
# 1. Confirm the problem
vercel logs --environment production --status-code 5xx --since 30m

# 2. Roll back NOW. Restore service first, investigate second.
vercel rollback <last-good-url-or-id>
vercel rollback status

# 3. Verify
curl -I https://example.com
vercel curl /api/health

# 4. Now investigate the bad deployment
vercel list
vercel inspect <bad-url> --logs

# 5. If the cause spans several deploys, bisect
vercel bisect
vercel bisect --good <known-good-url> --bad <known-bad-url>

# 6. Fix, deploy to preview, verify
git checkout -b hotfix && ...
vercel deploy

# 7. Ship — this also un-freezes the pipeline
vercel deploy --prod --skip-domain --yes
vercel promote <new-url>
```

### Rollback comparison

| Method | Speed | Notes |
|---|---|---|
| Dashboard → Deployments → ⋮ → Instant Rollback | ~seconds | Easiest under pressure. Filter list by `main`. |
| `vercel rollback <url>` | ~seconds | Scriptable |
| `vercel promote <url>` | ~seconds | Same effect, **and** re-enables auto-assign |
| `git revert` + push | minutes | Full rebuild — slowest, but leaves clean history |

**Recommendation:** `vercel rollback` to stop the bleeding, then `git revert` for the permanent fix, then `vercel promote` on the fixed deployment to unfreeze.

---

## 10. Environment Variables & Secrets

### The model

Env vars live **on Vercel**, scoped per environment. You pull them down; you don't commit them.

```bash
vercel env ls
vercel env ls production
vercel env ls preview my-branch

vercel env add API_KEY production            # prompts for value
vercel env add API_KEY preview
vercel env add API_KEY production < secret.txt
echo -n "value" | vercel env add API_KEY production

vercel env update API_KEY production
vercel env rm API_KEY production

vercel env pull                              # → .env.local (development)
vercel env pull --environment=production
vercel env pull .env.prod --environment=production

vercel env run -- npm run script             # run a command with env injected
```

### Sensitive vs plain

Mark secrets as **Sensitive** in the dashboard. Sensitive values are write-only — they can never be read back, by anyone, including you. That's the point.

Trade-off: `vercel env pull` won't retrieve them either. Keep the canonical copy in your password manager.

### The `NEXT_PUBLIC_` trap

Anything prefixed `NEXT_PUBLIC_` (or `VITE_`, `REACT_APP_`) is **inlined into the client bundle at build time**. It is public. Permanently. In every deployment artifact.

```bash
# Audit your own bundle for leaks:
grep -r "NEXT_PUBLIC_" .next/static/ | head
```

**Owner checklist:** grep every `NEXT_PUBLIC_*` var and confirm each one is genuinely safe to publish.

### Env var precedence at build

```
--env / --build-env flag  >  Vercel dashboard (matching environment)  >  .env files in repo
```

### Local files

| File | Purpose | Commit? |
|---|---|---|
| `.env.local` | Written by `vercel env pull` | ❌ Never |
| `.env.development` | Local defaults, non-secret | ✅ OK |
| `.env.production` | ⚠️ Usually a mistake — use Vercel dashboard | ❌ |
| `.env.example` | Documentation of required keys | ✅ Yes — do this |

---

## 11. Local Development

```bash
vercel dev                    # replicate the Vercel runtime locally
vercel dev --port 3000
vercel dev --listen 0.0.0.0:3000
```

`vercel dev` emulates routing, rewrites, headers, and serverless functions. For Next.js, `next dev` is faster and usually preferred — reach for `vercel dev` when you specifically need to test `vercel.json` routing behavior.

```bash
vercel pull --environment=development     # sync env vars before dev
vercel build                              # test the build locally
```

**Best practice:** `vercel pull` before starting work each day. Env vars change under you.

---

## 12. CI/CD Setup

### Step 1 — Create a scoped token

Dashboard → Settings → Tokens. **Scope it to a single team**, not "full account."

Better: create a bot/service account, invite it to the team with the minimum role, generate the token from that account.

### Step 2 — Get the IDs

```bash
vercel link
cat .vercel/project.json
# { "projectId": "prj_...", "orgId": "team_..." }
```

Store as CI secrets/variables:
- `VERCEL_TOKEN` (secret)
- `VERCEL_ORG_ID` (variable)
- `VERCEL_PROJECT_ID` (variable)

### Step 3 — GitHub Actions: production

```yaml
# .github/workflows/deploy-prod.yml
name: Deploy Production
on:
  push:
    branches: [main]

concurrency:
  group: prod-deploy
  cancel-in-progress: false      # never cancel a prod deploy mid-flight

env:
  VERCEL_ORG_ID: ${{ vars.VERCEL_ORG_ID }}
  VERCEL_PROJECT_ID: ${{ vars.VERCEL_PROJECT_ID }}
  VERCEL_TOKEN: ${{ secrets.VERCEL_TOKEN }}

jobs:
  deploy:
    runs-on: ubuntu-latest
    environment: production        # gate with required reviewers
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 20, cache: npm }

      - run: npm ci
      - run: npm test

      - name: Pull Vercel env & settings
        run: npx vercel pull --yes --environment=production

      - name: Build
        run: npx vercel build --prod

      - name: Deploy (staged — no traffic yet)
        id: deploy
        run: |
          URL=$(npx vercel deploy --prebuilt --prod --skip-domain --yes)
          echo "url=$URL" >> $GITHUB_OUTPUT

      - name: Smoke test
        run: |
          curl -fsS "${{ steps.deploy.outputs.url }}/api/health" || exit 1

      - name: Promote to production
        run: npx vercel promote "${{ steps.deploy.outputs.url }}" --yes
```

**Why staged + promote instead of plain `--prod`:** you get a real production-built artifact you can smoke test *before* any user sees it, and promotion is a separate, auditable step. This is the proven pattern.

### Step 4 — GitHub Actions: PR previews

```yaml
# .github/workflows/preview.yml
name: Preview
on: pull_request

env:
  VERCEL_ORG_ID: ${{ vars.VERCEL_ORG_ID }}
  VERCEL_PROJECT_ID: ${{ vars.VERCEL_PROJECT_ID }}
  VERCEL_TOKEN: ${{ secrets.VERCEL_TOKEN }}

jobs:
  preview:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 20, cache: npm }
      - run: npm ci
      - run: npx vercel pull --yes --environment=preview
      - run: npx vercel build
      - id: deploy
        run: echo "url=$(npx vercel deploy --prebuilt --yes --meta pr=${{ github.event.number }})" >> $GITHUB_OUTPUT
      - uses: actions/github-script@v7
        with:
          script: |
            github.rest.issues.createComment({
              issue_number: context.issue.number,
              owner: context.repo.owner,
              repo: context.repo.repo,
              body: `🔍 Preview: ${{ steps.deploy.outputs.url }}`
            })
```

> If you use the native Git integration, **disable it** before running CLI deploys from CI, or you'll get double deployments for every push.

### Deploy hooks (trigger from a CMS, cron, anything)

```bash
vercel deploy-hooks ls
vercel deploy-hooks create cms-rebuild --ref main
vercel deploy-hooks rm hook_abc123
```

Then `curl -X POST https://api.vercel.com/v1/integrations/deploy/prj_xxx/yyy`.

---

## 13. Access Control & Billing

### Teams

```bash
vercel teams ls
vercel teams add                     # create a team
vercel teams invite you@corp.com
vercel switch my-team
```

Member roles and permissions are managed in the **dashboard** (Team Settings → Members), not the CLI. Roles vary by plan — Owner, Member, Developer, Billing, Viewer, and Contributor exist across Pro/Enterprise, with more granular options on Enterprise.

> Verify the exact role matrix for your plan at `vercel.com/docs/rbac` — this has changed a few times.

### Owner checklist

- [ ] **At least two Owners.** Single owner = bus factor of one.
- [ ] Human members get the least privilege that works. Not everyone needs Owner.
- [ ] **Spend limit configured** (Settings → Billing → Spend Management). Vercel bandwidth/function overages are the #1 surprise bill.
- [ ] Every token audited — `vercel tokens ls`. Named, scoped, dated, rotated.
- [ ] **Deployment Protection** on previews (Settings → Deployment Protection). Preview URLs are public by default on some plans.
- [ ] Production branch is protected in Git, requires review.
- [ ] Auto-assign domains **off** if you want a promotion gate.
- [ ] `NEXT_PUBLIC_*` vars audited for leaked secrets.
- [ ] Firewall / attack mode understood before you need it.
- [ ] Domains have auto-renew on and a registrar contact that isn't a departed employee.

### Billing & usage

```bash
vercel usage
vercel usage --from 2026-01-01 --to 2026-01-31
vercel usage --breakdown daily
vercel contract                      # commitment info (Enterprise)
vercel contract --format json
vercel buy pro
```

### Domains, DNS, certs

```bash
vercel domains ls
vercel domains check example.com
vercel domains price example.com
vercel domains buy example.com
vercel domains add example.com my-project
vercel domains rm example.com

vercel dns ls example.com
vercel dns add example.com sub A 76.76.21.21
vercel dns rm rec_abc123

vercel certs ls
vercel certs issue example.com
vercel certs rm cert_abc123

vercel alias set <deployment-url> example.com    # manual alias
vercel alias ls
vercel alias rm example.com
```

### Firewall

```bash
vercel firewall overview
vercel firewall rules list
vercel firewall ip-blocks block 1.2.3.4
vercel firewall attack-mode enable     # under active attack
vercel firewall publish                # changes are staged until published
```

> **`vercel firewall publish` is required.** Rule changes do nothing until published. This bites people mid-incident.

---

## 14. Incident Runbooks

### 🔴 Production is down / erroring

```bash
# 1. Confirm
vercel logs --environment production --status-code 5xx --since 30m

# 2. ROLL BACK. Do this before diagnosing.
vercel rollback <last-good-url>
vercel rollback status

# 3. Verify
curl -I https://example.com

# 4. Now diagnose
vercel inspect <bad-url> --logs
vercel bisect --good <good> --bad <bad>

# 5. Fix, then promote the fix (this also un-freezes auto-assign)
vercel deploy --prod --skip-domain --yes
vercel promote <new-url>
```

**Remember:** while rolled back, auto-assign is OFF. Pushes to `main` will build but not go live. Communicate this to the team or someone will spend an hour confused.

### 🔴 Deployed a secret to the client bundle

A secret in `NEXT_PUBLIC_*` is in every built artifact, permanently.

```bash
# 1. ROTATE THE SECRET AT THE SOURCE. This is the only real fix.
#    Rolling back does not help — the old deployment URL still serves it.

# 2. Remove the var
vercel env rm NEXT_PUBLIC_LEAKED_KEY production

# 3. Redeploy
vercel deploy --prod --yes

# 4. Delete the exposed deployments
vercel list
vercel remove <exposed-url> --yes
```

### 🔴 Bill spiked

```bash
vercel usage --breakdown daily
```

Usual suspects, in order:
1. **Unoptimized images** — Image Optimization transformations are metered.
2. **A function in a hot loop** or an accidental recursive fetch.
3. **Bot/scraper traffic** — check Firewall → Traffic. Enable attack mode or add a rule.
4. **ISR revalidating far too often** — check `revalidate` values.
5. **Large `maxDuration` functions** — GB-hours add up fast.

```bash
vercel firewall overview
vercel firewall attack-mode enable      # if it's traffic-driven
```

Then set a **spend limit** in the dashboard so it can't happen again.

### 🔴 Stale content after deploy

```bash
vercel cache purge                    # everything
vercel cache purge --type cdn
vercel cache purge --type data
vercel cache invalidate --tag products
```

### 🔴 A deployment must be destroyed (legal / leak)

```bash
vercel list
vercel remove <url> --yes
vercel remove my-project --safe --yes    # bulk; --safe skips aliased deployments
```

---

## 15. Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| `Error: Not authorized` | Wrong scope | `vercel whoami`, `vercel switch <team>`, or `--scope` |
| Deploy goes to the wrong project | Stale `.vercel/project.json` | `rm -rf .vercel && vercel link` |
| Build works locally, fails on Vercel | Missing env var, or case-sensitive path (macOS is case-insensitive, Linux isn't) | `vercel env ls`; check import casing |
| Env var not available at build | Wrong environment scope | `vercel env ls production` — vars are per-environment |
| Two deployments per push | Git integration **and** CI both deploying | Disable one |
| Rollback done but pushes don't go live | Auto-assign disabled by the rollback | `vercel promote <url>` |
| Can't roll back more than one deploy | Hobby plan limit | Upgrade to Pro |
| `vercel dev` behaves differently from prod | Emulation gaps | Test on a preview deployment instead |
| Firewall rule has no effect | Not published | `vercel firewall publish` |
| Function times out | Exceeds `maxDuration` | Raise in `vercel.json`, or move work off the request path |
| `413` on deploy | Too many/large files | `--archive=tgz`; check `.vercelignore` |
| Monorepo builds everything on every push | No ignore step | Set **Ignored Build Step** in project settings (e.g. `npx turbo-ignore`) |

### Debug

```bash
vercel deploy --debug
vercel inspect <url> --logs
vercel logs <url> --follow
vercel activity ls --since 7d          # audit trail: who did what
vercel activity ls --type deployment --since 7d
vercel alerts
```

`vercel activity` is the audit log. When someone asks "who promoted that?", this is the answer.

---

## 16. Quick Reference Card

### Identity & scope

```bash
vercel login
vercel whoami
vercel switch my-team
vercel teams ls
vercel link
vercel project ls
vercel open
```

### Deploy

```bash
vercel                                    # → preview
vercel deploy --prod                      # → production (flips traffic)
vercel deploy --prod --skip-domain        # → production, staged (no traffic)
vercel deploy --target=staging
vercel build --prod && vercel deploy --prebuilt --prod
vercel redeploy <url>
```

### Promote & roll back

```bash
vercel promote <url>              # flip traffic; re-enables auto-assign
vercel promote status
vercel rollback <url>             # instant revert; DISABLES auto-assign
vercel rollback status
vercel bisect --good <a> --bad <b>
```

### Env

```bash
vercel env ls production
vercel env add KEY production
vercel env rm KEY production
vercel env pull --environment=production
vercel env run -- npm start
```

### Observe

```bash
vercel list
vercel inspect <url> --logs
vercel logs <url> --follow
vercel logs --environment production --status-code 5xx --since 30m
vercel activity ls --since 7d
vercel usage --breakdown daily
vercel metrics schema
```

### Ops

```bash
vercel cache purge --type cdn
vercel firewall attack-mode enable && vercel firewall publish
vercel domains ls
vercel certs ls
vercel tokens ls
```

---

## Appendix A — Firebase → Vercel Translation Table

| Task | Firebase | Vercel |
|---|---|---|
| Log in | `firebase login` | `vercel login` |
| List accounts | `firebase login:list` | `vercel whoami` |
| Switch org | *(N/A — projects only)* | `vercel switch <team>` |
| List projects | `firebase projects:list` | `vercel project ls` |
| Set active project | `firebase use prod` | `vercel link` (per-directory) |
| Deploy prod | `firebase deploy --only hosting` | `vercel deploy --prod` |
| Deploy preview | `firebase hosting:channel:deploy x` | `vercel` (bare) |
| Promote preview → prod | `firebase hosting:clone a:x a:live` | `vercel promote <url>` |
| Roll back | Console → Release history | `vercel rollback <url>` |
| Read logs | `firebase functions:log` | `vercel logs <url>` |
| Local emulation | `firebase emulators:start` | `vercel dev` |
| Set a secret | `firebase functions:secrets:set K` | `vercel env add K production` |
| Pull env locally | *(`.env` files in repo)* | `vercel env pull` |
| CI auth | Service account + GOOGLE_APPLICATION_CREDENTIALS | `VERCEL_TOKEN` env var |
| Audit log | Cloud Logging | `vercel activity ls` |

## Appendix B — Deploy Decision Table

| I want to... | Command |
|---|---|
| Preview a change | `vercel` |
| Ship to prod, immediately | `vercel deploy --prod --yes` |
| Ship to prod, with a gate | `vercel deploy --prod --skip-domain --yes` → test → `vercel promote <url>` |
| Ship to prod gradually | `vercel rolling-release start --dpl=<id>` |
| Ship to a named env | `vercel deploy --target=staging` |
| Build in my own CI | `vercel pull` → `vercel build --prod` → `vercel deploy --prebuilt --prod` |
| Undo a bad prod deploy | `vercel rollback <last-good-url>` |
| Resume normal deploys after rollback | `vercel promote <url>` |
| Rebuild without code change | `vercel redeploy <url>` |

## Appendix C — Recommended Repo Layout

```
myapp/
├── vercel.json                   # headers, redirects, crons — COMMIT
├── .vercelignore                 # what not to upload — COMMIT
├── .env.example                  # documents required keys — COMMIT
├── .gitignore                    # must include .vercel/ and .env.local
├── .github/workflows/
│   ├── deploy-prod.yml           # main → staged → smoke test → promote
│   └── preview.yml               # PR → preview + comment
├── docs/
│   ├── RUNBOOK.md                # this file
│   └── PROJECT-SETTINGS.md       # ⚠️ document dashboard-only settings
├── src/
└── package.json                  # vercel pinned in devDependencies
```

> **`PROJECT-SETTINGS.md` is not optional.** Root directory, production branch, node version, ignored build step, and the *names* of all env vars live only in the dashboard. If they aren't documented, nobody can rebuild the project.

## Appendix D — Owner Onboarding Checklist

Thirty minutes. Do it once per project.

```bash
# 1. Confirm scope and access
vercel whoami
vercel teams ls
vercel project ls

# 2. Audit tokens — every one should be named, scoped, and recognized
vercel tokens ls

# 3. Audit env vars across all environments
vercel env ls production
vercel env ls preview
vercel env ls development

# 4. Check for client-side secret leaks
vercel env ls production | grep -i "NEXT_PUBLIC\|VITE_\|REACT_APP"

# 5. Review recent activity
vercel activity ls --since 30d

# 6. Baseline the spend
vercel usage --breakdown daily

# 7. Confirm rollback works BEFORE you need it
vercel list
vercel rollback status
```

**Then, in the dashboard (CLI can't do these):**

- [ ] Spend limit set (Billing → Spend Management)
- [ ] Second Owner added (Members)
- [ ] Deployment Protection on for previews
- [ ] Auto-assign Custom Production Domains → **off** if you want a promotion gate
- [ ] Skew Protection on (essential if using rolling releases)
- [ ] Production branch documented and Git-protected
- [ ] Dashboard-only settings copied into `docs/PROJECT-SETTINGS.md`

---

*Verify version-specific behavior at https://vercel.com/docs/cli — the CLI ships weekly and the command surface (rolling releases, custom environments, firewall, routes) has expanded substantially. `vercel help <command>` is authoritative for your installed version.*