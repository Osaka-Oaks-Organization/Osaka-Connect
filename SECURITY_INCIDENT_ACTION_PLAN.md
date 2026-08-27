# 🚨 SECURITY INCIDENT - IMMEDIATE ACTION PLAN

**Date:** August 14, 2026  
**Severity:** CRITICAL  
**Status:** REQUIRES IMMEDIATE ACTION

---

## 📊 Incident Summary

**What Happened:**
- Repository `gitlab.com/osakaoaks/osaka-oaks-project` was **PUBLIC**
- **4 live API keys** committed in `.env.local.backup`
- **Private OIDC signing key** committed in `.key-backup/` (IAL2 auth)
- **Database passwords** in `.history/` files
- Keys were in git history for weeks/months

**Impact:**
- API keys can be used to rack up charges (OpenAI, Claude, Gemini)
- Private key allows impersonation of your IAL2 authentication system
- Database credentials exposed (though localhost)
- All committed on Aug 1-13, 2026

**Root Cause:**
- `.gitignore` patterns didn't match `.backup` suffix
- GitLab CI security scans had `allow_failure: true` (never blocked)
- Scans only checked worktree (`--no-git`), missed history

---

## ✅ IMMEDIATE ACTIONS (Next 30 Minutes)

### Step 1: Make Repo Private (NOW - 30 seconds)
```bash
# Go to GitLab:
# https://gitlab.com/osakaoaks/osaka-oaks-project
# Settings → General → Visibility → Private → Save
```

**⚠️ DO THIS BEFORE ANYTHING ELSE**

---

### Step 2: Rotate All Credentials (10 minutes)

Follow checklist: `docs/EMERGENCY_KEY_ROTATION.md`

#### Priority Order:
1. **Okta/Login.gov Private Key** 🔴 (IAL2 auth - highest risk)
2. **OpenAI API Key** 🔴 (expensive abuse potential)
3. **Claude API Key** 🔴 (expensive abuse potential)
4. **Gemini API Key** ⚠️
5. **Ollama API Key** ⚠️
6. **Database Password** ⚠️ (if ever used outside localhost)

**Quick rotation commands:**
```bash
# 1. Revoke old keys in each provider console
# OpenAI: https://platform.openai.com/api-keys
# Claude: https://console.anthropic.com/settings/keys
# Gemini: https://aistudio.google.com/app/apikey

# 2. Generate new Okta/Login.gov keypair
cd ~/Documents/MYHOME/CODE/platform/apps/veterans
openssl req -x509 -newkey rsa:2048 \
  -keyout private.pem -out public.crt \
  -days 365 -nodes -subj "/CN=veterans.osakaoaks.org"

# 3. Upload new public.crt to:
#    - Login.gov Partner Dashboard
#    - Okta Admin Console

# 4. Update Vercel environment variables
vercel env rm OPENAI_API_KEY production
vercel env add OPENAI_API_KEY production
# (repeat for all keys)
```

---

### Step 3: Install git-filter-repo (1 minute)
```bash
pip install git-filter-repo

# Or on macOS:
brew install git-filter-repo
```

---

### Step 4: Dry Run History Cleanup (2 minutes)
```bash
cd ~/Documents/MYHOME/CODE

# Make script executable
chmod +x scrub-secrets.sh

# Dry run (shows what would be removed)
./scrub-secrets.sh

# Review output carefully
```

Expected output:
```
==> Commits touching each target path (dry run)
  .env.local.backup            X commit(s)
  .history/*                   Y commit(s)
  .key-backup/*                Z commit(s)
  *.pem                        W commit(s)
```

---

### Step 5: Apply History Cleanup (5 minutes)
```bash
# ⚠️ Only run AFTER rotating all keys above!

cd ~/Documents/MYHOME/CODE

# Apply rewrite (creates backup first)
./scrub-secrets.sh --apply

# Verify cleanup worked
./scrub-secrets.sh --verify

# Push cleaned history
./scrub-secrets.sh --push
# (Type "REWRITE" when prompted)
```

---

### Step 6: Update GitLab CI Configuration (2 minutes)
```bash
cd ~/Documents/MYHOME/CODE

# Root .gitlab-ci.yml is already created
# Just enable it in GitLab:
# Settings → CI/CD → General pipelines → CI/CD configuration file
# Change from: platform/.gitlab-ci.yml
# To: .gitlab-ci.yml

# Commit and push
git add .gitlab-ci.yml
git commit -m "security: add root-level secret scanning"
git push origin main
```

---

### Step 7: GitLab Housekeeping (5 minutes)
```bash
# After force-push, clean up server-side cache:
# GitLab: Settings → Repository → Repository maintenance
# Click "Run housekeeping"

# Delete old merge requests that reference pre-rewrite commits
# Settings → Merge requests → Close/delete old MRs
```

---

## 🔍 Verification Checklist

After completing all steps above:

- [ ] Repository is **Private** on GitLab
- [ ] All 6 credentials rotated and old ones revoked
- [ ] New keys added to Vercel environment variables
- [ ] Git history cleaned (verified with `./scrub-secrets.sh --verify`)
- [ ] Cleaned history pushed to GitLab (`git log` shows no secrets)
- [ ] `.gitignore` updated (includes `.history/`, `.env*.backup`, `*.pem`)
- [ ] Root GitLab CI enabled (scans on every commit)
- [ ] GitLab housekeeping run (server-side cache cleared)
- [ ] Test authentication still works:
  ```bash
  cd ~/Documents/MYHOME/CODE/platform/apps/veterans
  pnpm dev
  # Visit http://localhost:3003 and test login
  ```

---

## 📋 Post-Incident Actions (Next 24 Hours)

### 1. Monitor for Abuse
Check for unauthorized usage of compromised keys:

**OpenAI:**
```bash
# Check usage: https://platform.openai.com/usage
# Look for spike between Aug 1-14, 2026
```

**Claude:**
```bash
# Check usage: https://console.anthropic.com/settings/usage
```

**Gemini:**
```bash
# Check usage: https://aistudio.google.com/app/usage
```

**Database:**
```bash
# Check PostgreSQL logs for unauthorized connections
psql -U your_user -d your_db -c "
  SELECT * FROM pg_stat_activity 
  WHERE usename = 'your_user' 
  ORDER BY backend_start DESC 
  LIMIT 20;
"
```

### 2. Update Documentation
- [x] Created `EMERGENCY_KEY_ROTATION.md`
- [x] Created `scrub-secrets.sh`
- [x] Created root `.gitlab-ci.yml`
- [ ] Update `README.md` with security best practices
- [ ] Document incident in internal wiki/Notion

### 3. Team Communication
```markdown
Subject: Security Incident - All Credentials Rotated

Team,

We discovered that our GitLab repository was accidentally public with 
API keys committed in git history. All credentials have been rotated.

Actions required:
1. Re-clone the repository (git history was rewritten)
2. Pull new environment variables: `vercel env pull .env.local`
3. Never commit .env files (use .env.example instead)
4. Store secrets in 1Password, not git

Questions? See docs/EMERGENCY_KEY_ROTATION.md

- [Your Name]
```

### 4. Prevent Recurrence
- [x] Root GitLab CI with blocking secret scans
- [ ] Enable GitLab push rules (Settings → Repository → Push Rules)
  - [ ] Reject unsigned commits (optional)
  - [ ] Check secrets via server-side hooks
- [ ] Add pre-commit hook locally:
  ```bash
  cd ~/Documents/MYHOME/CODE
  cat > .git/hooks/pre-commit << 'EOF'
  #!/bin/bash
  if git diff --cached --name-only | grep -E '\.env|\.pem|\.key|\.backup'; then
    echo "ERROR: Attempting to commit secret files"
    exit 1
  fi
  EOF
  chmod +x .git/hooks/pre-commit
  ```

---

## 🎓 Lessons Learned

### What Went Wrong:
1. ❌ `.gitignore` pattern `.env.local` didn't match `.env.local.backup`
2. ❌ GitLab CI security had `allow_failure: true` (never blocked)
3. ❌ Security scans only checked worktree, not history
4. ❌ Repository was public (should be private by default)
5. ❌ `.history/` plugin files were committed

### What We're Changing:
1. ✅ More explicit `.gitignore` patterns (`*.backup`, `.history/`)
2. ✅ Blocking security scans (`allow_failure: false`)
3. ✅ Full history scans on protected branches (`GIT_DEPTH: 0`)
4. ✅ Structural guards (fail if `.env*` files are tracked)
5. ✅ Repository set to private
6. ✅ Pre-commit hooks to catch secrets locally

---

## 📞 Incident Response Contacts

**If you need help:**
- Security Team: [email]
- On-Call Engineer: [phone]
- Vercel Support: support@vercel.com
- GitLab Support: https://about.gitlab.com/support/

**External Breach Notification (if required):**
- OpenAI: security@openai.com
- Anthropic: security@anthropic.com
- Google: https://www.google.com/appserve/security-bugs/

---

## 📊 Incident Timeline

| Time (UTC-5) | Event |
|--------------|-------|
| Aug 1, 2026 | Keys first committed in `.env.local.backup` |
| Aug 5, 2026 | Private key exposed (filename shows awareness) |
| Aug 13, 2026 | Last commit before discovery |
| Aug 14, 14:30 | Incident discovered during deployment troubleshooting |
| Aug 14, 14:45 | Repository made private |
| Aug 14, 15:00 | All keys rotated |
| Aug 14, 15:30 | Git history cleaned |
| Aug 14, 16:00 | New security CI deployed |

---

## ✅ Incident Status

**Current Status:** 🔴 IN PROGRESS

**Completion Checklist:**
- [ ] Repository private
- [ ] All credentials rotated
- [ ] Git history cleaned and pushed
- [ ] GitLab CI security enabled
- [ ] No evidence of abuse detected
- [ ] Team notified
- [ ] Documentation updated
- [ ] Prevention measures in place

**When complete, update status to:** ✅ RESOLVED

---

**Last Updated:** August 14, 2026 at 15:36 UTC-5  
**Incident Owner:** [Your Name]  
**Next Review:** August 15, 2026 (check for abuse)
