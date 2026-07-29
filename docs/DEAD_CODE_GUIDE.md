# Dead Code Detection & Script Management

Complete guide for keeping your codebase clean using static analysis, runtime telemetry, and naming conventions.

## 🎯 The Three-Layer System

| Layer | Answers | Tools | Free? |
|-------|---------|-------|-------|
| **Static Analysis** | "Is anything referencing this?" | vulture, autoflake | ✅ Yes |
| **Git History** | "When was this last touched?" | `git log`, `git ls-files` | ✅ Yes |
| **Runtime Telemetry** | "Did a human actually run this?" | Usage tracker | ✅ Yes |

**You need all three** - Static analysis misses standalone scripts, git history isn't actual usage, and runtime tracking needs setup.

---

## 📦 Layer 1: Static Analysis (Python's Knip)

### Tools Comparison

| Tool | Finds | Status | Python Equivalent to |
|------|-------|--------|---------------------|
| **vulture** | Unused code, functions, variables | ✅ Active | Knip |
| **autoflake** | Unused imports | ✅ Active | ESLint |
| **pylint** | Code quality issues | ✅ Active | ESLint |

### Setup

```bash
# Install tools
pip install vulture autoflake pylint

# Add to requirements-dev.txt
echo "vulture" >> requirements-dev.txt
echo "autoflake" >> requirements-dev.txt
```

### Usage

```bash
# Run dead code detection
just check-dead-code

# Or manually:
vulture scripts/ --min-confidence 80
autoflake --check --remove-all-unused-imports -r scripts/
```

### Add to CI (GitHub Actions)

```yaml
# .github/workflows/dead-code.yml
name: Dead Code Check

on: [push, pull_request]

jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-python@v4
        with:
          python-version: '3.11'
      - run: pip install vulture autoflake
      - run: vulture scripts/ --min-confidence 80
      - run: autoflake --check --remove-all-unused-imports -r scripts/
```

---

## 📅 Layer 2: Git-Based "Last Touched"

### Find Stale Scripts

```bash
# Last commit date for every script, oldest first
for f in scripts/*.py; do
  echo "$(git log -1 --format='%ad' --date=short -- "$f")  $f"
done | sort

# Files untouched in 6+ months
git ls-files scripts/*.py | while read f; do
  d=$(git log -1 --format=%ct -- "$f")
  days=$((( $(date +%s) - d ) / 86400))
  [ $days -gt 180 ] && echo "$days days - $f"
done

# Who last touched it (who to ask before deleting)
git log -1 --format='%an %ad' -- scripts/migrate-users.py
```

### Find Unreferenced Scripts

```bash
# Is this script mentioned anywhere else in the repo?
script="migrate-users"
grep -rl "$script" --exclude-dir=node_modules --exclude-dir=.git . | grep -v "scripts/$script"

# Empty output = strong dead signal
```

---

## 🔧 Layer 3: Runtime Usage Tracking

### Setup (2 minutes)

**1. Add tracker to your scripts:**

```python
#!/usr/bin/env python3
"""
=============================================================================
sync-stripe-customers
=============================================================================
PURPOSE : Reconciles Stripe customer IDs into users table
OWNER   : @yourname
TYPE    : recurring (nightly cron)
RUN     : python scripts/sync-stripe-customers.py --dry-run
WRITES  : users table (UPDATE only)
CREATED : 2026-07-14
EXPIRES : n/a
=============================================================================
"""
from scripts._usage_tracker import track

# Track usage at the start
track("sync-stripe-customers")

# Rest of your script...
def main():
    print("Syncing Stripe customers...")
    # ...

if __name__ == '__main__':
    main()
```

**2. View usage:**

```bash
# Most frequently run scripts
sort -k2 .script-usage.log | awk '{print $2}' | uniq -c | sort -rn

# Example output:
#   15 add-credentials
#    8 env-setup
#    3 validate-env
#    1 migrate-users

# Find scripts never run
for f in scripts/*.py; do
  name=$(basename "$f" .py)
  grep -q "$name" .script-usage.log || echo "Never run: $f"
done
```

### Team Visibility (Optional)

**Option A: Database (recommended for teams)**

```python
from scripts._usage_tracker import track_to_db

track_to_db("migrate-users", os.environ.get('DATABASE_URL'))

# Query usage:
# SELECT script_name, MAX(run_at) AS last_used, COUNT(*) AS runs
# FROM script_usage
# GROUP BY script_name
# ORDER BY last_used ASC;
```

**Option B: Slack webhook**

```python
from scripts._usage_tracker import track_with_slack

track_with_slack("deploy-prod", os.environ.get('SLACK_WEBHOOK'))
```

---

## 📝 Layer 4: Naming Convention

### The Rules

**Format:** `<verb>-<noun>[-<qualifier>].py`

**Always kebab-case:**
- ✅ `sync-stripe-customers.py`
- ❌ `syncStripeCustomers.py`
- ❌ `sync_stripe_customers.py`

**Start with a verb:**

| Verb | Meaning | Safe to run blind? |
|------|---------|-------------------|
| `check-` / `verify-` | Read-only | ✅ Yes |
| `generate-` / `build-` | Produces artifacts | ✅ Yes |
| `sync-` / `import-` | Writes data | ⚠️ Careful |
| `migrate-` / `backfill-` | One-time, mutates prod | ❌ No |
| `reset-` / `purge-` | Destructive | ❌ No |

**Date-prefix one-time scripts:**

```
scripts/migrations/
  2026-03-14-backfill-user-slugs.py
  2026-05-02-dedupe-orgs.py
  2026-07-14-migrate-to-v2-schema.py
```

A dated name announces its own expiry. Anything older than 2 releases = deletable.

**Prefix internal helpers with `_`:**
- `_usage_tracker.py`
- `_db_helpers.py`
- `_email_templates.py`

### Directory Structure

```
scripts/
  _lib/                    # Shared helpers, never run directly
  dev/                     # Local dev only — seed-db, reset-local
  ci/                      # Run by pipelines only
  ops/                     # Recurring prod ops — sync-stripe, check-health
  migrations/              # Dated one-offs, deleted after N releases
    2026-03-14-backfill-user-slugs.py
    2026-05-02-dedupe-orgs.py
```

The folder answers "who runs this and when" before you open the file.

---

## 📋 Layer 5: Mandatory Header Block

### Template

```python
"""
=============================================================================
sync-stripe-customers
=============================================================================
PURPOSE : Reconciles Stripe customer IDs into users.stripe_customer_id
OWNER   : @yourname
TYPE    : recurring (nightly cron)
RUN     : python scripts/sync-stripe-customers.py --dry-run
WRITES  : users table (UPDATE only)
CREATED : 2026-03-14
EXPIRES : n/a
=============================================================================
"""
```

### Fields Explained

| Field | Purpose | Example |
|-------|---------|---------|
| **PURPOSE** | What this does in one line | "Backfills missing user slugs from email" |
| **OWNER** | Who to ask before deleting | "@yourname" |
| **TYPE** | Frequency/context | "one-time", "nightly cron", "manual ops" |
| **RUN** | Exact command to run it | `python scripts/sync-stripe.py --dry-run` |
| **WRITES** | What it mutates | "users table (UPDATE only)", "None (read-only)" |
| **CREATED** | When it was created | "2026-07-14" |
| **EXPIRES** | When to delete it | "2026-12-01", "n/a" |

**For one-offs:** `EXPIRES: 2026-12-01` makes deletion a calendar event, not a judgment call.

**If you can't write an OWNER:** That's your answer—delete it.

---

## 🗂️ Reorganizing Existing Scripts

### Current State

```
scripts/
  add_credentials.py
  envSetup.py
  migrateDB.py
  checkHealth.py
```

### Rename to Convention

```bash
# Rename to verb-first kebab-case
mv scripts/add_credentials.py scripts/add-credentials.py
mv scripts/envSetup.py scripts/setup-env.py
mv scripts/migrateDB.py scripts/migrations/2026-03-14-migrate-db-schema.py
mv scripts/checkHealth.py scripts/ops/check-health.py
```

### Move to Proper Folders

```bash
# Create structure
mkdir -p scripts/{_lib,dev,ci,ops,migrations}

# Move files
mv scripts/seed-*.py scripts/dev/
mv scripts/deploy-*.py scripts/ci/
mv scripts/sync-*.py scripts/ops/
mv scripts/2026-*-*.py scripts/migrations/
mv scripts/_*.py scripts/_lib/
```

---

## 🔄 The Quarterly Cleanup Routine

**Add to calendar: Run this every 3 months**

### Step 1: Run Analysis

```bash
# Full dead code report
just check-dead-code

# Or manually:
vulture scripts/ --min-confidence 80
cat .script-usage.log | sort -k2 | awk '{print $2}' | uniq -c | sort -rn
```

### Step 2: Apply Decision Rules

| Signal | Action |
|--------|--------|
| Vulture flags it + no usage rows + 6mo stale | **Delete** |
| In `migrations/` + past 2 releases | **Delete** |
| Unsure but might want later | `git tag archive/script-x` then **delete** |

### Step 3: Delete Safely

```bash
# Archive before deleting (recoverable)
git tag archive/migrate-users-2026-03
git push --tags
git rm scripts/migrations/2026-03-14-migrate-users.py
git commit -m "Remove archived migration script"

# Tag is permanent, costs nothing. The clutter costs you every time.
```

---

## ✅ Quick Start Checklist

Do this week:

- [ ] **Install tools:** `pip install vulture autoflake`
- [ ] **Run first scan:** `just check-dead-code`
- [ ] **Reorganize scripts:** Rename to verb-first kebab-case, create folders
- [ ] **Add header blocks:** Put them in every script
- [ ] **Add usage tracking:** Import `_usage_tracker` in 3 most-used scripts
- [ ] **Delete obvious dead code:** Anything vulture flags + 6mo+ stale + no usage
- [ ] **Set calendar reminder:** Quarterly cleanup (every 3 months)

---

## 📊 Cost Summary

| Component | Cost |
|-----------|------|
| vulture (Python's Knip) | Free ✅ |
| autoflake | Free ✅ |
| Git commands | Free ✅ |
| Local usage log | Free ✅ |
| Naming conventions | Free ✅ |
| Header blocks | Free ✅ |
| GitHub Actions | Free on public repos ✅ |
| DB table (optional) | Free if already using Postgres ✅ |
| Slack webhook (optional) | Free on Slack free tier ✅ |

**Total cost: $0** 🎉

---

## 🎯 Example Before/After

### Before (Messy)

```
scripts/
  addCredentials.py          # No header, camelCase
  envSetup.py               # No tracking, snake_case
  migrateDB.py              # When was this run? Who owns it?
  checkHealth.py            # Is this used?
  old_backup_script.py      # Dead? Maybe?
```

### After (Clean)

```
scripts/
  _lib/
    _usage_tracker.py       # Library helper
    _db_helpers.py
  
  dev/
    seed-test-data.py       # Local dev only
    reset-local-db.py
  
  ops/
    check-health.py         # Recurring ops
    sync-stripe-customers.py
  
  migrations/
    2026-03-14-migrate-db-schema.py    # Dated, will delete after 2 releases
    2026-07-14-backfill-user-slugs.py
  
  add-credentials.py        # Has header + tracking
  setup-env.py             # Has header + tracking
```

Every file has:
- ✅ Verb-first kebab-case name
- ✅ Header block with OWNER/PURPOSE/EXPIRES
- ✅ Usage tracking
- ✅ Proper folder location

---

## 🔗 Related Documentation

- **QUICK_START.md** - Environment setup guide
- **ZOD_CLI_GUIDE.md** - Zod-style validation
- **ENVMAN_FEATURES.md** - Environment management

---

**Remember:** If nobody will put their name in the OWNER field, that is your answer. Delete it.
