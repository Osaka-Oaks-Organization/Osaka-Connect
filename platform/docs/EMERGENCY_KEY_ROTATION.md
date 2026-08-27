# 🚨 EMERGENCY KEY ROTATION CHECKLIST

**Status:** CRITICAL - All keys below are exposed in public git history

**Date:** August 14, 2026

---

## 📋 Keys to Rotate (DO NOW)

### 1. OpenAI API Key
- [ ] Go to: https://platform.openai.com/api-keys
- [ ] Find key starting with `sk-proj-...` (164 chars)
- [ ] Click "Revoke" or "Delete"
- [ ] Create new key
- [ ] Update in: Vercel Environment Variables (Production + Preview)
- [ ] Update in: Local `.env.local` (DO NOT commit)

### 2. Claude API Key (Anthropic)
- [ ] Go to: https://console.anthropic.com/settings/keys
- [ ] Find key starting with `sk-ant-...` (164 chars)
- [ ] Click "Delete"
- [ ] Create new key
- [ ] Update in: Vercel Environment Variables
- [ ] Update in: Local `.env.local`

### 3. Gemini API Key (Google)
- [ ] Go to: https://aistudio.google.com/app/apikey
- [ ] Find key (53 chars, starts with `AIza...`)
- [ ] Click "Delete"
- [ ] Create new key
- [ ] Update in: Vercel Environment Variables
- [ ] Update in: Local `.env.local`

### 4. Ollama API Key
- [ ] Revoke current key (57 chars, hex)
- [ ] Generate new key
- [ ] Update in: Vercel Environment Variables
- [ ] Update in: Local `.env.local`

### 5. Okta/Login.gov Private Key 🔴 CRITICAL
**File:** `.key-backup/private.pem.exposed-20260805164831`

This is your OIDC signing key for IAL2 authentication!

- [ ] Generate new keypair:
  ```bash
  cd ~/Documents/MYHOME/CODE/platform/apps/veterans
  openssl req -x509 -newkey rsa:2048 -keyout private.pem -out public.crt -days 365 -nodes
  ```
- [ ] Upload new `public.crt` to:
  - [ ] Login.gov Partner Dashboard
  - [ ] Okta Admin Console (Applications → [Your App] → Client Credentials)
- [ ] Update `private.pem` location (store in 1Password, NOT in git)
- [ ] Test authentication still works

### 6. Database Password
**File:** `.history/.env_*.local` (12 files)

- [ ] Change PostgreSQL password:
  ```sql
  ALTER USER your_user WITH PASSWORD 'new_secure_password';
  ```
- [ ] Update `DATABASE_URL` in:
  - [ ] Vercel Environment Variables
  - [ ] Local `.env.local`
  - [ ] Prisma migrations if hardcoded anywhere

---

## ✅ Verification

After rotating all keys:

```bash
# Test each service
curl https://api.openai.com/v1/models \
  -H "Authorization: Bearer $NEW_OPENAI_KEY"

curl https://api.anthropic.com/v1/messages \
  -H "x-api-key: $NEW_CLAUDE_KEY"

# Test veterans app auth still works
cd ~/Documents/MYHOME/CODE/platform/apps/veterans
pnpm dev
# Open http://localhost:3003 and test login
```

---

## 🔐 New Key Storage (Going Forward)

**NEVER commit these files:**
- `.env.local`
- `.env.*.local`
- `*.backup`
- `.history/`
- `.key-backup/`
- `*.pem` (except `public.crt`)
- `*.key`

**Where to store:**
1. **Local development:** `.env.local` (gitignored)
2. **Production:** Vercel Environment Variables
3. **Backup:** 1Password vault (you already use this)

---

## 📚 Related Docs

- **Git History Cleanup:** Run `scrub-secrets.sh` after rotation
- **Security Incident Response:** `SECURITY_INCIDENT_RESPONSE.md`
- **GitLab CI Security:** New `.gitlab-ci.yml` at repo root

---

**Last Updated:** August 14, 2026  
**Status:** IN PROGRESS - Keys not yet rotated  
**Next:** Run rotation checklist above
