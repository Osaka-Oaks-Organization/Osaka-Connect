# Okta — Admin & Owner Runbook

**Audience:** Super Admins / Org Owners who manage Okta configuration, promote changes between orgs, and respond to identity incidents.
**Scope:** CLI tooling (what exists, what's dead), API auth, Terraform-based config promotion, admin roles, incident response.

---

## ⚠️ Read This First — The Premise Is Different

If you came here expecting an `okta deploy` command analogous to `firebase deploy` or `vercel deploy --prod`: **it does not exist, and never did.**

The official `okta` CLI was a *developer bootstrap toy* — it created a dev org and scaffolded an OIDC app so you could run a sample project. It was never an admin tool. Its entire command surface was:

```
register              Sign up for a new Okta account
login                 Authorize the CLI tool
apps                  Manage Okta apps
start                 Create an Okta Sample Application
help
generate-completion
```

That's it. Six commands.

**And as of July 18, 2025, the Okta CLI is deprecated and no longer receives updates.** Okta's own site now points to the Okta CLI Client and the Okta PowerShell CLI for continued CLI operations, and to the samples at github.com/okta-samples for new projects. The deprecation aligned with the retirement of Developer Edition orgs (replaced by the Integrator Free Plan).

**So this runbook is about what actually works.** Okta "deployment" means *promoting identity configuration between orgs* — and the proven answer to that is **Terraform**, not a CLI.

---

## Table of Contents

1. [The Tooling Landscape](#1-the-tooling-landscape)
2. [Mental Model](#2-mental-model)
3. [Authentication — Tokens vs Service Apps](#3-authentication--tokens-vs-service-apps)
4. [Okta CLI Client](#4-okta-cli-client)
5. [Okta PowerShell CLI](#5-okta-powershell-cli)
6. [okta-aws-cli](#6-okta-aws-cli)
7. [Terraform — The Real Deployment Story](#7-terraform--the-real-deployment-story)
8. [Org Strategy & Promotion](#8-org-strategy--promotion)
9. [Rollback Procedures](#9-rollback-procedures)
10. [Admin Roles & Least Privilege](#10-admin-roles--least-privilege)
11. [CI/CD Setup](#11-cicd-setup)
12. [Incident Runbooks](#12-incident-runbooks)
13. [Troubleshooting](#13-troubleshooting)
14. [Quick Reference Card](#14-quick-reference-card)

---

## 1. The Tooling Landscape

| Tool | What it does | Status | Use for |
|---|---|---|---|
| **`okta` CLI** (`okta/okta-cli`) | Bootstrap dev org, scaffold sample app | ☠️ **Deprecated July 18, 2025** | Nothing. Don't start here. |
| **`okta-cli-client`** (`okta/okta-cli-client`) | Node CLI wrapping the Management API | ⚠️ **Beta** — Okta says don't use in production yet | Ad-hoc scripting, exploration |
| **Okta PowerShell CLI** (`okta/okta-powershell-cli`) | PowerShell module over the Management API | ✅ Supported | Windows shops, scripted admin |
| **Terraform Okta provider** (`okta/okta`) | Declarative config-as-code | ✅ **Mature, official** | ⭐ **Config, promotion, everything** |
| **Management API** (REST) | The actual control plane | ✅ Stable | Anything the above can't do |
| **Okta SDKs** (Go/Java/Python/.NET/JS) | Typed API clients | ✅ Supported | Custom tooling, bulk jobs |
| **`okta-aws-cli`** (`okta/okta-aws-cli`) | Okta as IdP for AWS CLI creds | ✅ Active | **Different problem entirely** — AWS access, not Okta admin |
| **`flypenguin/okta-cli`** (Python, `pip install okta-cli`) | Unofficial CLI wrapper over the REST API | ⚠️ Third-party | Bulk user ops, CSV import. **Not made or maintained by Okta.** |
| **Okta Workflows** | No-code automation | ✅ | Lifecycle automation, non-engineers |
| **Admin Console** | The GUI | ✅ | Break-glass, investigation, things Terraform can't reach |

### Recommendation

**Use Terraform.** It's the only option that gives you review, diff, rollback, and an audit trail — the things you actually wanted when you asked for a "deployment" story. Everything else is a script.

> Naming trap: `okta-cli` (Okta's, deprecated, Java), `okta-cli-client` (Okta's, beta, Node), and `okta-cli` (flypenguin's, third-party, Python, `pip install okta-cli`) are **three different tools with overlapping names**. The Python one explicitly notes it is not the same as Okta's own `okta` CLI. Read carefully before you `brew install` anything.

---

## 2. Mental Model

Okta is **not** like Firebase or Vercel:

| | Firebase / Vercel | Okta |
|---|---|---|
| Deploy unit | Code artifact | **Configuration state** |
| Environments | Free / cheap, self-serve | **Separate orgs** — you buy them |
| Rollback | Instant (repoint / redeploy) | ❌ **No built-in rollback** |
| Blast radius of a mistake | Site is broken | 🔴 **Everyone is locked out of everything** |
| Source of truth | Repo | Whatever's in the org, unless you enforce otherwise |

```
Okta Org  (tenant — e.g. acme.okta.com)
    ├── Users & Groups
    ├── Applications (SAML / OIDC / SWA)
    ├── Authentication Policies       ← 🔴 lock yourself out here
    ├── Global Session Policy         ← 🔴 or here
    ├── Network Zones                 ← 🔴 or here
    ├── Authenticators / MFA
    ├── Authorization Servers + scopes/claims
    ├── Identity Providers (inbound federation)
    ├── Directory integrations (AD/LDAP)
    ├── Admin roles + Resource Sets
    └── System Log (90-day retention)
```

**The three facts that should govern everything you do:**

1. **There is no rollback.** No `okta rollback`. No release history. If you apply a bad sign-on policy, the only fix is to apply a good one — and you may no longer be able to log in to do so.
2. **Okta is the front door to every other system.** A Vercel outage takes down a website. An Okta misconfiguration takes down *every SaaS app your company uses, simultaneously, including your ticketing system.*
3. **Config drift is the default.** Any admin can click anything in the Console. Without enforcement, your Terraform state and reality diverge within a week.

**Therefore:** break-glass account first, Terraform second, everything else third.

---

## 3. Authentication — Tokens vs Service Apps

Every tool above authenticates one of two ways. Choosing correctly is the single highest-leverage decision in this document.

### Option A — API Token (SSWS)

```bash
curl -H "Authorization: SSWS ${OKTA_API_TOKEN}" \
     -H "Accept: application/json" \
     "https://acme.okta.com/api/v1/users?limit=5"
```

| | |
|---|---|
| **Setup** | Admin Console → Security → API → Tokens → Create Token. 30 seconds. |
| **Permissions** | ☠️ **Inherits the full permissions of the creating user.** A Super Admin's token *is* Super Admin. |
| **Scoping** | Only via the admin role of the owning user |
| **Expiry** | Deactivates after inactivity (default ~30 days); does not otherwise auto-expire |
| **Risk** | 🔴 Long-lived bearer credential. Leak = total org compromise. |
| **Offboarding** | Token dies when the owning user is deactivated — **including tokens your CI depends on** |

### Option B — OAuth 2.0 Service App (private key JWT) ⭐

A service app authenticates with `client_credentials` using a private key, and receives an access token carrying **only the scopes you granted**.

| | |
|---|---|
| **Setup** | Create an API Services app, register a JWK, grant scopes, assign an admin role |
| **Permissions** | ✅ **Scoped.** `okta.users.read` means read users. Nothing else. |
| **Expiry** | Access tokens are short-lived (~1 hour) |
| **Risk** | 🟢 Private key never leaves your secret store; no long-lived bearer token in transit |
| **Offboarding** | Not tied to a human. Survives staff changes. |

Common scopes:

```
okta.users.read           okta.users.manage
okta.groups.read          okta.groups.manage
okta.apps.read            okta.apps.manage
okta.policies.read        okta.policies.manage
okta.logs.read
okta.roles.read           okta.roles.manage
```

### Comparison

| | API Token (SSWS) | OAuth Service App |
|---|---|---|
| Setup effort | Trivial | ~20 minutes, once |
| Least privilege | ❌ All-or-nothing | ✅ Per-scope |
| Tied to a human | ❌ Yes (breaks on offboarding) | ✅ No |
| Credential lifetime | Long-lived | ~1 hour |
| Rotation | Manual, disruptive | Key rotation, non-disruptive |
| **Verdict** | Local exploration only | ⭐ **Everything else** |

### 🔴 Owner mandate

**No API token in CI. Ever.** If your pipeline has an `OKTA_API_TOKEN` secret, that secret is equivalent to a permanent Super Admin session for whoever created it — and it will silently die the day that person leaves. Use a service app.

```bash
# Audit today:
curl -s -H "Authorization: SSWS ${TOKEN}" \
  "https://acme.okta.com/api/v1/api-tokens" | jq '.[] | {name, userId, lastUpdated}'
```

Every token should be named, dated, owned, and recognized. Anything you can't explain, revoke.

---

## 4. Okta CLI Client

`okta/okta-cli-client` — Node CLI over the Management API. **Beta.** Okta's own README says they don't recommend it for production yet and that interface-breaking changes may occur before 1.0.

### Config

`~/.okta/okta.yaml` (or `.okta.yaml` in project root):

```yaml
okta:
  client:
    connectionTimeout: 30
    orgUrl: "https://acme.okta.com"
    token: "{apiToken}"
```

Or with OAuth (preferred):

```yaml
okta:
  client:
    connectionTimeout: 30
    orgUrl: "https://acme.okta.com"
    authorizationMode: "PrivateKey"
    clientId: "{yourClientId}"
    scopes:
      - okta.users.read
      - okta.groups.manage
    privateKey: |
      -----BEGIN RSA PRIVATE KEY-----
      ...
      -----END RSA PRIVATE KEY-----
    privateKeyId: "{jwk kid}"
    requestTimeout: 0
  rateLimit:
    maxRetries: 4
```

Any config value can be set as an environment variable using `_` separators (e.g. `OKTA_CLIENT_ORGURL`).

### Usage — it's a thin API wrapper, so you pass raw JSON

```bash
# Groups
okta-cli-client group create --data '{
  "profile": { "name": "Engineering", "description": "Eng team" },
  "type": "OKTA_GROUP"
}'

okta-cli-client group replace --groupId <GROUP_ID> --data '{
  "profile": { "name": "Engineering-2", "description": "renamed" },
  "type": "OKTA_GROUP"
}'

# Applications
okta-cli-client application create --data '{
  "label": "My API Service",
  "name": "oidc_client",
  "signOnMode": "OPENID_CONNECT",
  "settings": {
    "oauthClient": {
      "application_type": "service",
      "grant_types": ["client_credentials"]
    }
  }
}'

# App ↔ group assignment
okta-cli-client applicationGroups assignGroupToApplication \
  --appId <APP_ID> --groupId <GROUP_ID> --data ""

okta-cli-client applicationGroups listApplicationGroupAssignments --appId <APP_ID>
```

**Honest assessment:** you're hand-writing Management API payloads with extra steps. If you're going to write the JSON anyway, `curl` is more portable and better documented. Use this for exploration; don't build on it.

---

## 5. Okta PowerShell CLI

`okta/okta-powershell-cli` — the other officially-blessed replacement. Supported, not beta.

```powershell
Install-Module -Name Okta.PowerShell

Set-OktaConfiguration -BaseUrl "https://acme.okta.com" -ApiKey "SSWS $env:OKTA_TOKEN"

Get-OktaUser -Limit 10
Get-OktaGroup -Q "Engineering"
Get-OktaApplication
New-OktaGroup -Group @{ profile = @{ name = "Contractors" } }
```

If you're a Windows/PowerShell shop, this is the better of the two CLI options — it's supported rather than beta, and it composes with the rest of your PowerShell tooling.

> Verify current cmdlet names against the repo — the module is generated from the API spec and cmdlets track it.

---

## 6. okta-aws-cli

**Different problem.** This does not administer Okta. It uses Okta as an IdP to get **AWS credentials**. Included because the name collision confuses people constantly.

```bash
brew install okta-aws-cli

# Human, interactive — device authorization flow
okta-aws-cli web --org-domain acme.okta.com --oidc-client-id 0oa... --aws-acct-fed-app-id 0oa...

# Machine-to-machine
okta-aws-cli m2m --org-domain acme.okta.com ...

# Validate config
okta-aws-cli debug
okta-aws-cli list-profiles
```

Config in `~/.okta/okta.yaml` under an `awscli` root section mapping IdP and role ARNs to friendly labels. `okta-aws-cli debug` validates it and tells you what it found.

> If you're using `segmentio/aws-okta`: **development and maintenance is halted.** Migrate to `okta-aws-cli`.

---

## 7. Terraform — The Real Deployment Story

This is the chapter that answers what you actually asked.

### Setup

```hcl
# versions.tf
terraform {
  required_version = ">= 1.6"
  required_providers {
    okta = {
      source  = "okta/okta"
      version = "~> 4.0"    # pin it; pin it hard
    }
  }

  backend "s3" {
    bucket         = "acme-tf-state"
    key            = "okta/prod/terraform.tfstate"
    region         = "us-east-1"
    dynamodb_table = "acme-tf-locks"
    encrypt        = true
  }
}

# provider.tf — OAuth service app, NOT an API token
provider "okta" {
  org_name       = var.okta_org_name      # "acme"
  base_url       = var.okta_base_url      # "okta.com" or "oktapreview.com"
  client_id      = var.okta_client_id
  private_key_id = var.okta_private_key_id
  private_key    = var.okta_private_key
  scopes = [
    "okta.groups.manage",
    "okta.apps.manage",
    "okta.users.manage",
    "okta.policies.manage",
    "okta.authorizationServers.manage",
  ]
  max_api_capacity = 50    # stay under rate limits — see §13
}
```

Environment variables (preferred over `.tfvars` for secrets):

```bash
export OKTA_ORG_NAME="acme"
export OKTA_BASE_URL="okta.com"
export OKTA_API_CLIENT_ID="0oa..."
export OKTA_API_PRIVATE_KEY_ID="kid..."
export OKTA_API_PRIVATE_KEY="$(cat private.pem)"
export OKTA_API_SCOPES="okta.groups.manage,okta.apps.manage"
```

### What you should manage in Terraform

```hcl
# Groups
resource "okta_group" "engineering" {
  name        = "Engineering"
  description = "Managed by Terraform — do not edit in console"
}

# Group rule (dynamic membership)
resource "okta_group_rule" "eng_by_dept" {
  name              = "Engineering by department"
  status            = "ACTIVE"
  group_assignments = [okta_group.engineering.id]
  expression_type   = "urn:okta:expression:1.0"
  expression_value  = "user.department == \"Engineering\""
}

# OIDC application
resource "okta_app_oauth" "internal_dashboard" {
  label          = "Internal Dashboard"
  type           = "web"
  grant_types    = ["authorization_code", "refresh_token"]
  redirect_uris  = ["https://dashboard.acme.com/callback"]
  response_types = ["code"]

  login_uri                  = "https://dashboard.acme.com"
  post_logout_redirect_uris  = ["https://dashboard.acme.com"]
  token_endpoint_auth_method = "client_secret_basic"

  lifecycle {
    ignore_changes = [groups]   # if assignments managed separately
  }
}

resource "okta_app_group_assignment" "dashboard_eng" {
  app_id   = okta_app_oauth.internal_dashboard.id
  group_id = okta_group.engineering.id
  priority = 1
}

# Authentication policy — ⚠️ HIGH BLAST RADIUS
resource "okta_app_signon_policy" "dashboard" {
  name        = "Dashboard Policy"
  description = "Managed by Terraform"
}

resource "okta_app_signon_policy_rule" "dashboard_mfa" {
  policy_id                   = okta_app_signon_policy.dashboard.id
  name                        = "Require MFA"
  access                      = "ALLOW"
  factor_mode                 = "2FA"
  re_authentication_frequency = "PT2H"
  constraints = [
    jsonencode({
      knowledge   = { required = true, reauthenticateIn = "PT2H" }
      possession  = { required = true, deviceBound = "REQUIRED" }
    })
  ]
}

# Network zone
resource "okta_network_zone" "office" {
  name     = "Corporate Offices"
  type     = "IP"
  gateways = ["203.0.113.0/24"]
}

# Custom authorization server
resource "okta_auth_server" "api" {
  name        = "acme-api"
  audiences   = ["https://api.acme.com"]
  description = "Managed by Terraform"
}

resource "okta_auth_server_scope" "read" {
  auth_server_id = okta_auth_server.api.id
  name           = "orders:read"
  description    = "Read orders"
  consent        = "IMPLICIT"
}
```

### What you should NOT manage in Terraform

| Don't manage | Why |
|---|---|
| **Individual users** | They come from your HR system / AD. Terraform state will fight your directory sync. |
| **The break-glass admin** | Must survive `terraform destroy` and a broken pipeline |
| **Your own admin account** | Don't let a plan lock you out |
| **The Terraform service app itself** | Chicken-and-egg: it can delete its own credentials mid-apply |
| **Anything you can't test** | Blast radius > convenience |

### Importing an existing org

You almost certainly have an org that predates Terraform. Import incrementally — do **not** try to import everything at once.

```bash
# 1. Start with the lowest-risk resource type: groups
terraform import okta_group.engineering 00g1a2b3c4d5e6f7g8h9

# 2. Generate config from state (TF 1.5+)
cat > import.tf <<'EOF'
import {
  to = okta_group.engineering
  id = "00g1a2b3c4d5e6f7g8h9"
}
EOF
terraform plan -generate-config-out=generated.tf

# 3. Verify the plan is EMPTY before moving on
terraform plan     # must show "No changes"

# 4. Only then move to apps, then policies. Policies last. Always.
```

**Import order, safest → most dangerous:**

```
Groups → Group Rules → Apps → App Assignments → Auth Servers →
Network Zones → Authentication Policies → Global Session Policy
```

### The workflow

```bash
terraform init
terraform fmt -check
terraform validate
terraform plan -out=tfplan          # ⭐ READ THIS. Every line.
terraform apply tfplan

# Drift detection — run this on a schedule
terraform plan -detailed-exitcode   # exit 2 = drift detected
```

### 🔴 The plan review rule

**Before every apply against production, grep the plan for these words:**

```bash
terraform show -no-color tfplan | grep -iE "destroy|policy|network_zone|signon|authenticator|admin"
```

Anything touching a sign-on policy, network zone, or authenticator is a **potential company-wide lockout**. Two humans review. No exceptions. This is the Okta equivalent of `DROP TABLE` — except it takes down your ability to log in and fix it.

---

## 8. Org Strategy & Promotion

### The awkward truth

Okta has no free preview environments. There is no `--target=staging`. Your options:

| Option | Cost | Fidelity | Notes |
|---|---|---|---|
| **Preview org** (`acme.oktapreview.com`) | Included with most contracts | Good | Gets features ~1 week before production. Separate org — **not a copy of prod.** |
| **Second production org** | 💰 Paid | Excellent | The real answer for large orgs. Negotiate at renewal. |
| **Integrator Free Plan** | Free | Low | Replaced Developer Edition. Feature-limited; fine for app-integration dev, not policy testing. |
| **Test in prod** | Free | Perfect | 🔴 No. |

> **Preview ≠ Staging.** Preview orgs receive early feature releases. That makes them useful for *forward-compatibility testing* and genuinely risky as a "staging" mirror, because they are running different code than production. Something that works in Preview can fail in Prod, and vice versa. Know which risk you're taking.

### Promotion via Terraform workspaces

```
okta-terraform/
├── modules/
│   ├── app-oidc/
│   ├── group-with-rule/
│   └── signon-policy/
├── envs/
│   ├── preview/
│   │   ├── main.tf          # module calls
│   │   ├── backend.tf       # separate state
│   │   └── terraform.tfvars # org_name = "acme", base_url = "oktapreview.com"
│   └── prod/
│       ├── main.tf          # SAME module calls
│       ├── backend.tf       # separate state
│       └── terraform.tfvars # org_name = "acme", base_url = "okta.com"
└── README.md
```

**Promotion = merge to main + apply the prod workspace.** The module code is identical; only the `tfvars` differ. That's the whole trick, and it's the same pattern that's worked for infrastructure for a decade.

```bash
cd envs/preview && terraform apply    # validate here
# open PR, review plan output, merge
cd envs/prod && terraform plan -out=tfplan
# 👀 two-human review
terraform apply tfplan
```

### Config drift enforcement

Terraform is worthless if admins click things in the Console. Enforce it:

1. **Scheduled drift check** — `terraform plan -detailed-exitcode` nightly; alert on exit code 2.
2. **Name things loudly** — every managed resource gets `description = "Managed by Terraform — do not edit in Console"`.
3. **Reduce who can click** — most admins should hold scoped custom roles, not Super Admin. See §10.
4. **Watch the System Log** for console-originated config changes:

```bash
curl -s -H "Authorization: SSWS ${TOKEN}" \
  "https://acme.okta.com/api/v1/logs?filter=eventType+sw+%22application.lifecycle%22&since=2026-07-01T00:00:00Z" \
  | jq '.[] | {eventType, actor: .actor.displayName, published}'
```

---

## 9. Rollback Procedures

### There is no rollback

Say it out loud. Okta has no release history, no instant revert, no `okta rollback`. Compare:

| Platform | Rollback |
|---|---|
| Vercel | `vercel rollback` — seconds, no rebuild |
| Firebase | Console release history — seconds |
| **Okta** | ❌ **Nothing. You apply a new config forward.** |

Your rollback mechanism is **git + Terraform**, and it only works if the change was made through Terraform in the first place.

```bash
git revert <bad-commit>
cd envs/prod
terraform plan -out=tfplan
terraform apply tfplan
```

**And that only works if you can still authenticate to run it.** Which is why the next section exists.

### 🔴 Break-glass account — set this up before anything else

If a policy change locks out every admin, you need a way back in that does not depend on the thing you just broke.

**Requirements:**

- [ ] A dedicated Super Admin account — not a human's daily driver
- [ ] Not federated; not dependent on your IdP, AD, or SSO chain
- [ ] **Excluded from the authentication policies and network zones you're about to change**
- [ ] Strong unique password + a hardware authenticator
- [ ] Credentials split and stored physically (safe / sealed envelope) *and* in a password manager that is not itself behind Okta
- [ ] Monitored — a System Log alert fires the instant it authenticates
- [ ] **Tested quarterly.** An untested break-glass account is a rumor.

```bash
# Alert on break-glass usage
curl -s -H "Authorization: SSWS ${TOKEN}" \
  "https://acme.okta.com/api/v1/logs?filter=actor.alternateId+eq+%22breakglass@acme.com%22&since=${SINCE}" \
  | jq '.[] | {eventType, published, ip: .client.ipAddress}'
```

> The recursion is the point: your incident response tooling (Slack, Jira, PagerDuty) is probably behind Okta. If Okta is down, you cannot open a ticket about Okta being down. Write the break-glass procedure on paper. Physically. Someone should know where it is.

### Change safety protocol for policies

```
1. Break-glass account verified working                     ← today, not during the incident
2. Change tested in Preview org
3. Terraform plan reviewed by two humans
4. Applied during business hours — never Friday, never on-call handoff
5. A second admin is logged in on a separate session, watching
6. Rollback commit prepared and ready to apply BEFORE you apply forward
7. Verify with a real test login before you close the ticket
```

---

## 10. Admin Roles & Least Privilege

### Standard roles

| Role | Scope |
|---|---|
| **Super Admin** | 🔴 Everything, including other admins and org settings |
| **Org Admin** | Most things; not apps or Super Admin assignment |
| **App Admin** | Apps + their assignments |
| **Group Admin** | Group membership |
| **Group Membership Admin** | Membership only, not group config |
| **Help Desk Admin** | Password resets, unlocks |
| **Read-Only Admin** | Look, don't touch |
| **Report Admin** | Reports + System Log |
| **API Access Management Admin** | Custom authorization servers |
| **Mobile Admin** | Device management |
| **Custom Admin Roles** | ⭐ Your own permission set + Resource Set |

> Role availability varies by SKU. Verify the current matrix in your Admin Console — Okta has revised this several times.

### Custom roles + resource sets

This is the feature that makes least privilege actually workable. A **custom role** is a permission bundle; a **resource set** scopes it to specific groups/apps. Together: "can manage membership of the Contractors group, and nothing else."

Use them. The default of handing out Super Admin because the granular roles are annoying is how orgs end up with fourteen Super Admins and no idea who changed the policy.

### 🔴 Owner checklist

- [ ] **Count your Super Admins.** More than ~4 is a finding. Each one can delete your company.
- [ ] Every Super Admin has phishing-resistant MFA (FIDO2 / hardware key). Not SMS. Not email.
- [ ] **At least two Super Admins** — bus factor. But not fourteen.
- [ ] Break-glass account exists, is excluded from policies, and was tested this quarter.
- [ ] Admin console access restricted by network zone — with break-glass excepted.
- [ ] Custom roles used instead of blanket Super Admin.
- [ ] Every API token inventoried: named, owned, dated, justified. Anything unexplained → revoke.
- [ ] CI uses an OAuth service app, not an API token.
- [ ] System Log exported to your SIEM. **Native retention is 90 days** — that is shorter than most breach dwell times.
- [ ] Terraform state is encrypted, locked, access-controlled (it contains secrets).
- [ ] Alerts wired for: new Super Admin granted, API token created, policy modified, break-glass login, impersonation.

```bash
# Who are your Super Admins? Run this now.
curl -s -H "Authorization: SSWS ${TOKEN}" \
  "https://acme.okta.com/api/v1/users?limit=200" \
| jq -r '.[].id' \
| while read -r uid; do
    roles=$(curl -s -H "Authorization: SSWS ${TOKEN}" \
      "https://acme.okta.com/api/v1/users/${uid}/roles" | jq -r '.[].type' | tr '\n' ',')
    [[ "$roles" == *"SUPER_ADMIN"* ]] && echo "$uid : $roles"
  done
```

---

## 11. CI/CD Setup

### Step 1 — Create the Terraform service app

Admin Console → Applications → Create App Integration → **API Services**.

1. Note the Client ID.
2. Generate an RSA keypair; register the **public** JWK on the app.
3. Grant only the scopes Terraform needs.
4. Assign the app an admin role — **a custom role scoped to a resource set**, not Super Admin.
5. Store the private key in your CI secret store.

```bash
# Generate the keypair
openssl genrsa -out okta-tf-private.pem 2048
openssl rsa -in okta-tf-private.pem -pubout -out okta-tf-public.pem
# Convert public key to JWK and paste into the app's Public Keys section
```

### Step 2 — GitHub Actions

```yaml
# .github/workflows/okta-terraform.yml
name: Okta Terraform

on:
  pull_request:
    paths: ['envs/**', 'modules/**']
  push:
    branches: [main]
    paths: ['envs/**', 'modules/**']

concurrency:
  group: okta-terraform-${{ github.ref }}
  cancel-in-progress: false     # never cancel an apply mid-flight

env:
  OKTA_ORG_NAME: acme
  OKTA_BASE_URL: okta.com
  OKTA_API_CLIENT_ID: ${{ vars.OKTA_CLIENT_ID }}
  OKTA_API_PRIVATE_KEY_ID: ${{ vars.OKTA_KEY_ID }}
  OKTA_API_PRIVATE_KEY: ${{ secrets.OKTA_PRIVATE_KEY }}
  OKTA_API_SCOPES: okta.groups.manage,okta.apps.manage,okta.policies.manage

jobs:
  plan:
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: envs/prod
    steps:
      - uses: actions/checkout@v4
      - uses: hashicorp/setup-terraform@v3
        with:
          terraform_version: 1.9.8

      - run: terraform init
      - run: terraform fmt -check -recursive
      - run: terraform validate

      - name: Plan
        id: plan
        run: |
          terraform plan -out=tfplan -no-color 2>&1 | tee plan.txt
          echo "exitcode=$?" >> $GITHUB_OUTPUT

      - name: Flag dangerous changes
        run: |
          if grep -qiE "destroy|okta_.*policy|network_zone|authenticator" plan.txt; then
            echo "::warning::⚠️ HIGH-RISK CHANGE — policy/zone/authenticator/destroy detected. Requires 2 approvals."
          fi

      - uses: actions/upload-artifact@v4
        with: { name: tfplan, path: envs/prod/tfplan }

      - name: Comment plan on PR
        if: github.event_name == 'pull_request'
        uses: actions/github-script@v7
        with:
          script: |
            const fs = require('fs');
            const plan = fs.readFileSync('envs/prod/plan.txt', 'utf8');
            github.rest.issues.createComment({
              issue_number: context.issue.number,
              owner: context.repo.owner,
              repo: context.repo.repo,
              body: `### Okta Terraform Plan\n\`\`\`\n${plan.slice(0, 60000)}\n\`\`\``
            })

  apply:
    needs: plan
    if: github.ref == 'refs/heads/main' && github.event_name == 'push'
    runs-on: ubuntu-latest
    environment: okta-production      # ⭐ required reviewers configured here
    defaults:
      run:
        working-directory: envs/prod
    steps:
      - uses: actions/checkout@v4
      - uses: hashicorp/setup-terraform@v3
      - uses: actions/download-artifact@v4
        with: { name: tfplan, path: envs/prod }
      - run: terraform init
      - run: terraform apply -auto-approve tfplan
```

**The `environment: okta-production` gate is the important line.** Configure required reviewers on it. An unattended `terraform apply` against your identity provider is an outage waiting for a schedule.

### Step 3 — Nightly drift detection

```yaml
name: Okta Drift Detection
on:
  schedule: [{ cron: '0 6 * * *' }]

jobs:
  drift:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: hashicorp/setup-terraform@v3
      - run: terraform init
        working-directory: envs/prod
      - id: drift
        continue-on-error: true
        run: terraform plan -detailed-exitcode -no-color
        working-directory: envs/prod
      - if: steps.drift.outcome == 'failure'
        run: echo "::error::Config drift detected — someone changed Okta in the Console"
        # → page the identity team
```

---

## 12. Incident Runbooks

### 🔴 API token compromised

```bash
# 1. REVOKE IMMEDIATELY
curl -X DELETE -H "Authorization: SSWS ${ADMIN_TOKEN}" \
  "https://acme.okta.com/api/v1/api-tokens/${COMPROMISED_TOKEN_ID}"

# 2. Determine blast radius — what did the token's owner have?
curl -s -H "Authorization: SSWS ${ADMIN_TOKEN}" \
  "https://acme.okta.com/api/v1/users/${OWNER_ID}/roles"

# 3. Pull everything the token did (System Log is your only forensic record — 90 days)
curl -s -H "Authorization: SSWS ${ADMIN_TOKEN}" \
  "https://acme.okta.com/api/v1/logs?filter=actor.id+eq+%22${OWNER_ID}%22&since=${SINCE}&limit=1000" \
  > incident-log.json

# 4. Look for persistence: new admins, new tokens, new apps, policy changes
jq '[.[] | select(.eventType | test("user.account.privilege|system.api_token|application.lifecycle|policy.lifecycle"))]' incident-log.json

# 5. Replace with an OAuth service app. Do not mint another token.
```

### 🔴 Locked out — bad policy applied

```
1. Break-glass account. This is what it's for.
2. Admin Console → Security → Authentication Policies → revert the rule manually.
3. If break-glass ALSO fails → Okta Support. Have your Org ID and a
   verified contact ready. This is slow. Hours, not minutes.
4. Post-incident: git revert + terraform apply so state matches reality.
5. Post-incident: why wasn't break-glass excluded from that policy?
```

**This is the incident this entire document exists to prevent.**

### 🔴 Suspicious authentication activity

```bash
SINCE="2026-07-14T00:00:00Z"

# Failed logins
curl -s -H "Authorization: SSWS ${TOKEN}" \
  "https://acme.okta.com/api/v1/logs?filter=eventType+eq+%22user.session.start%22+and+outcome.result+eq+%22FAILURE%22&since=${SINCE}" \
  | jq -r '.[] | [.published, .actor.alternateId, .client.ipAddress, .outcome.reason] | @tsv'

# MFA push fatigue / bombing — repeated denies
curl -s -H "Authorization: SSWS ${TOKEN}" \
  "https://acme.okta.com/api/v1/logs?filter=eventType+eq+%22user.authentication.auth_via_mfa%22+and+outcome.result+eq+%22FAILURE%22&since=${SINCE}" \
  | jq -r '.[] | [.published, .actor.alternateId, .client.ipAddress] | @tsv' | sort | uniq -c | sort -rn

# Admin privilege grants — should be a very short list
curl -s -H "Authorization: SSWS ${TOKEN}" \
  "https://acme.okta.com/api/v1/logs?filter=eventType+sw+%22user.account.privilege%22&since=${SINCE}" \
  | jq -r '.[] | [.published, .actor.displayName, .target[0].alternateId, .eventType] | @tsv'
```

**Contain a compromised user:**

```bash
# Suspend
curl -X POST -H "Authorization: SSWS ${TOKEN}" \
  "https://acme.okta.com/api/v1/users/${USER_ID}/lifecycle/suspend"

# Kill all active sessions (suspending alone does NOT do this)
curl -X DELETE -H "Authorization: SSWS ${TOKEN}" \
  "https://acme.okta.com/api/v1/users/${USER_ID}/sessions?oauthTokens=true"

# Reset MFA factors
curl -X POST -H "Authorization: SSWS ${TOKEN}" \
  "https://acme.okta.com/api/v1/users/${USER_ID}/lifecycle/reset_factors"
```

> ⚠️ Suspending a user does not terminate existing sessions or OAuth refresh tokens. You must clear sessions explicitly with `oauthTokens=true`. Miss this and the attacker stays logged in.

### 🔴 Terraform destroyed something important

```bash
# 1. Do NOT re-run apply. Stop.
# 2. Check state history (S3 versioning — you did enable it, right?)
aws s3api list-object-versions --bucket acme-tf-state --prefix okta/prod/terraform.tfstate

# 3. Recreate manually in the Console to restore service, THEN reconcile state
terraform import okta_group.engineering <new-id>
terraform plan   # must be empty before you walk away
```

Deleted Okta resources are generally **not recoverable**. Group memberships, app assignments, and policy rules are gone. This is why `terraform plan` review is mandatory and why `-auto-approve` on an interactive terminal is banned.

---

## 13. Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| `401 Unauthorized` | Token revoked, expired from inactivity, or owner deactivated | Check token status; check if the owning user still exists |
| `403 Forbidden` | Insufficient scope or admin role | Service app: check granted scopes **and** its assigned admin role — you need both |
| `429 Too Many Requests` | Rate limit | Back off; see below |
| `E0000001` API validation failed | Malformed payload | Response body names the field |
| Terraform: "resource already exists" | Created outside TF | `terraform import` it |
| Terraform plan shows constant diff | Provider normalizes a field, or console drift | `lifecycle { ignore_changes = [...] }`, or fix the drift |
| Users can't access an app | Group assignment vs authentication policy | Check both — they're separate systems |
| Preview works, prod doesn't | Preview runs newer code | Expected. Preview is not a mirror. |

### Rate limits

Okta enforces per-endpoint and org-wide rate limits, returning `429` when exceeded. Limits vary by endpoint, org type, and SKU — **read the headers, don't hardcode a number:**

```bash
curl -sD - -o /dev/null -H "Authorization: SSWS ${TOKEN}" \
  "https://acme.okta.com/api/v1/users?limit=1" | grep -i x-rate-limit

# x-rate-limit-limit:     600
# x-rate-limit-remaining: 598
# x-rate-limit-reset:     1752600000   (unix epoch)
```

**Mitigations:**
- Terraform: `max_api_capacity = 50` in the provider block (uses ≤50% of your budget, leaving headroom for humans and Console).
- SDKs: built-in retry with exponential backoff (`rateLimit: maxRetries: 4`).
- Bulk jobs: batch and sleep. Don't parallelize identity writes.
- Monitor the **Rate Limit Dashboard** in the Admin Console.

> A Terraform apply that exhausts your org's rate limit will lock out *interactive* admins too. Set `max_api_capacity`.

### System Log — your only forensic record

```bash
# 90-day native retention. Export to SIEM. This is not optional.
curl -s -H "Authorization: SSWS ${TOKEN}" \
  "https://acme.okta.com/api/v1/logs?since=${SINCE}&until=${UNTIL}&limit=1000"
```

Useful `filter` expressions:

```
eventType eq "user.session.start"
eventType sw "policy.lifecycle"
eventType sw "user.account.privilege"
eventType sw "system.api_token"
eventType sw "application.lifecycle"
actor.alternateId eq "user@acme.com"
outcome.result eq "FAILURE"
severity eq "WARN"
```

---

## 14. Quick Reference Card

### Which tool?

```
Bootstrap a sample app        → ☠️ okta CLI is dead. Use github.com/okta-samples/
Manage config declaratively   → ⭐ Terraform (okta/okta provider)
One-off admin query           → curl + Management API, or Okta PowerShell CLI
Windows-native scripting      → Okta PowerShell CLI
Bulk user CSV import          → flypenguin/okta-cli (third-party) or SDK
AWS credentials via Okta      → okta-aws-cli  (unrelated to Okta admin)
Lifecycle automation, no-code → Okta Workflows
Break-glass / investigation   → Admin Console
```

### Terraform

```bash
terraform init
terraform fmt -check -recursive
terraform validate
terraform plan -out=tfplan
terraform show -no-color tfplan | grep -iE "destroy|policy|zone|admin"   # ⭐ before every apply
terraform apply tfplan
terraform plan -detailed-exitcode      # exit 2 = drift
terraform import okta_group.eng 00g...
terraform state list
```

### API essentials

```bash
export OKTA_ORG="https://acme.okta.com"
export AUTH="Authorization: SSWS ${TOKEN}"

curl -s -H "$AUTH" "$OKTA_ORG/api/v1/users?limit=10"
curl -s -H "$AUTH" "$OKTA_ORG/api/v1/users/me"
curl -s -H "$AUTH" "$OKTA_ORG/api/v1/groups?q=Engineering"
curl -s -H "$AUTH" "$OKTA_ORG/api/v1/apps?limit=50"
curl -s -H "$AUTH" "$OKTA_ORG/api/v1/users/${UID}/roles"
curl -s -H "$AUTH" "$OKTA_ORG/api/v1/api-tokens"
curl -s -H "$AUTH" "$OKTA_ORG/api/v1/logs?since=${SINCE}&limit=100"
curl -sD - -o /dev/null -H "$AUTH" "$OKTA_ORG/api/v1/users?limit=1" | grep -i x-rate-limit
```

### Emergency

```bash
# Revoke a token
curl -X DELETE -H "$AUTH" "$OKTA_ORG/api/v1/api-tokens/${TOKEN_ID}"

# Suspend a user AND kill their sessions (both required)
curl -X POST   -H "$AUTH" "$OKTA_ORG/api/v1/users/${UID}/lifecycle/suspend"
curl -X DELETE -H "$AUTH" "$OKTA_ORG/api/v1/users/${UID}/sessions?oauthTokens=true"

# Reset MFA
curl -X POST -H "$AUTH" "$OKTA_ORG/api/v1/users/${UID}/lifecycle/reset_factors"

# Roll back a Terraform-managed change
git revert <sha> && terraform plan -out=tfplan && terraform apply tfplan
```

---

## Appendix A — Firebase / Vercel / Okta Comparison

| Task | Firebase | Vercel | Okta |
|---|---|---|---|
| Log in (CLI) | `firebase login` | `vercel login` | ☠️ CLI deprecated; API token / OAuth app |
| Deploy | `firebase deploy --only hosting` | `vercel deploy --prod` | `terraform apply` |
| Preview env | `hosting:channel:deploy` | `vercel` (bare) | 💰 Buy a Preview/second org |
| Promote | `hosting:clone a:x a:live` | `vercel promote <url>` | Merge to main → apply prod workspace |
| **Rollback** | Console release history | `vercel rollback` | ❌ **None. git revert + apply.** |
| Logs | `firebase functions:log` | `vercel logs` | System Log API (90-day retention) |
| CI auth | Service account + WIF | `VERCEL_TOKEN` | ⭐ OAuth service app + private key JWT |
| Audit trail | Cloud Logging | `vercel activity ls` | System Log → SIEM |
| Blast radius | Site down | Site down | 🔴 **Every app, everyone, at once** |

**The column that matters is the last one.** Firebase and Vercel deserve a good process. Okta *requires* one.

## Appendix B — Recommended Repo Layout

```
okta-terraform/
├── README.md
├── RUNBOOK.md                    # this file
├── BREAK-GLASS.md                # 🔴 procedure. Also print it. Physically.
├── versions.tf
├── modules/
│   ├── app-oidc/
│   ├── app-saml/
│   ├── group-with-rule/
│   └── signon-policy/
├── envs/
│   ├── preview/
│   │   ├── main.tf
│   │   ├── backend.tf
│   │   └── terraform.tfvars      # base_url = "oktapreview.com"
│   └── prod/
│       ├── main.tf               # identical module calls
│       ├── backend.tf
│       └── terraform.tfvars      # base_url = "okta.com"
├── scripts/
│   ├── audit-super-admins.sh
│   ├── audit-api-tokens.sh
│   └── check-rate-limits.sh
└── .github/workflows/
    ├── okta-terraform.yml        # plan on PR, gated apply on main
    └── drift-detection.yml       # nightly
```

## Appendix C — Owner Onboarding Checklist

**Do these in order. The first one is not optional.**

```
[ ] 1. BREAK-GLASS ACCOUNT
       - Dedicated Super Admin, non-federated
       - Excluded from all authentication policies and network zones
       - Hardware authenticator + unique password
       - Credentials in a physical safe AND a manager not behind Okta
       - System Log alert on any use
       - ✅ TESTED. Actually log in with it. Today.

[ ] 2. INVENTORY
       ./scripts/audit-super-admins.sh      # >4 is a finding
       ./scripts/audit-api-tokens.sh        # anything unexplained → revoke

[ ] 3. LOGGING
       System Log → SIEM. Native retention is 90 days.

[ ] 4. SERVICE APP
       Replace every CI API token with an OAuth service app + scoped custom role.

[ ] 5. TERRAFORM
       Import groups → apps → policies, in that order.
       Empty plan before proceeding to the next tier.

[ ] 6. PIPELINE
       Plan on PR, gated apply on main, required reviewers.
       Nightly drift detection.

[ ] 7. ALERTS
       New Super Admin • API token created • Policy modified
       • Break-glass login • Impersonation • MFA reset

[ ] 8. CALENDAR
       Quarterly: test break-glass, review Super Admins, rotate keys.
```

---

*The `okta` CLI is deprecated as of July 18, 2025 — verify current tooling at https://github.com/okta/okta-cli-client and https://github.com/okta/okta-powershell-cli. Terraform provider docs: https://registry.terraform.io/providers/okta/okta/latest/docs. Admin role and SKU details change; verify against your Admin Console.*