# 🔐 Keypair Rotation Checklist

**Date Started:** August 17, 2026  
**Repository:** osaka-oaks-platform

---

## ✅ Prerequisites (Complete Before History Cleanup)

### 1. Generate New Keypair
- [x] Generated on: August 14, 2026
- [x] Location: `/Users/m1876041/Documents/MYHOME/CODE/platform/apps/veterans/`
- [x] Files created:
  - `private.pem` (1.7K, permissions 600)
  - `public.crt` (1.2K)
- [x] Subject: CN=veterans.osakaoaks.org, O=Osaka Oaks LLC, C=US
- [x] Valid: Aug 14, 2026 → Aug 14, 2027

### 2. Upload Certificate to Login.gov
- [ ] Logged into: https://partners.login.gov/ (Sandbox)
- [ ] Navigated to: VeteranConnect configuration
- [ ] Scrolled to: "Public certificates" section
- [ ] Clicked: "Add Certificate"
- [ ] Pasted certificate (full text with BEGIN/END)
- [ ] Verified new certificate appears in list
- [ ] Certificate shows expiration: 2027-08-14

**Certificate Text:**
```
-----BEGIN CERTIFICATE-----
MIIDbzCCAlegAwIBAgIUVl4KO9KC73X7PCobUwSZU1ZuohowDQYJKoZIhvcNAQEL
BQAwRzEfMB0GA1UEAwwWdmV0ZXJhbnMub3Nha2FvYWtzLm9yZzEXMBUGA1UECgwO
T3Nha2EgT2FrcyBMTEMxCzAJBgNVBAYTAlVTMB4XDTI2MDgxNDIxNTMyNVoXDTI3
MDgxNDIxNTMyNVowRzEfMB0GA1UEAwwWdmV0ZXJhbnMub3Nha2FvYWtzLm9yZzEX
MBUGA1UECgwOT3Nha2EgT2FrcyBMTEMxCzAJBgNVBAYTAlVTMIIBIjANBgkqhkiG
9w0BAQEFAAOCAQ8AMIIBCgKCAQEAu/3UYyiog0ZoQ/gpnQEfRWtPA4Qiy0U/Rgn8
t9TCPwkeRcvZpRULNF0/2CpMKuN2uqJFx53p1aR4xfSDodIyG7bIOLhbfG8S3XYw
ZUQkt35PusBcBElP6Dj0pnk9cXfARrdXvMeLYkRssatDwiYATZRDLzWZ4qSBYShi
hv8Dqai5JxL2G7O7/Ugys1w29GlxT2HcNpYAXvG+Lx6hwYvaM/87aXz1Bz5XmaXV
mrdC78Q1LlZwnJKZ7KLJ7HavRS3rx7O5I7vJEF5sdJQCqEW9GI/Xn4ZJ98QW6PRA
t4kFF+5rVUnICldXqMnzNPDFMjKRRj654weFeKrtGdhxJQ47hwIDAQABo1MwUTAd
BgNVHQ4EFgQUTjFMu4ehSmzunRwjdgQaoJvYSWowHwYDVR0jBBgwFoAUTjFMu4eh
SmzunRwjdgQaoJvYSWowDwYDVR0TAQH/BAUwAwEB/zANBgkqhkiG9w0BAQsFAAOC
AQEAoTFKxjbyTY+tFjRNyIhKXLUKiaM7bNItGRFLd9ckyTeM6F/l48R8ATdsdjz7
ngcGJicaAgc5t9q8IafIID8/dYA0nOFs1/wyMQkoUbr9SuGpl5Gr2NpEs3sN9hSm
lBw1nAKxGbg+VCWl1+WYycc4B5i+PuIAefzl6Lr99YgX9M5FDH9qrCSDs6V01RR1
9aftymw2wP2ToTnv11UQJBqHPnM+R9/qJp9wzG/RlAHeKwBvI5y3KPKoP2Va9ren
PuAl1sjx0bu80UvYYTvzN4iw7whN6xdtDe6ctknuZK/pumOCGEqmwUNuIxPHbm/l
MpJBqyLvtnDeuzjx3J6XO4NaDQ==
-----END CERTIFICATE-----
```

### 3. Upload Certificate to Okta
- [ ] Logged into: https://dev-<your-domain>.okta.com/admin/
- [ ] Navigated to: Applications → VeteransConnect
- [ ] Clicked: "Sign On" tab
- [ ] Scrolled to: "Client Credentials" section
- [ ] Clicked: "Edit" or "Add key"
- [ ] Uploaded: `/Users/m1876041/Documents/MYHOME/CODE/platform/apps/veterans/public.crt`
- [ ] OR pasted certificate text
- [ ] Clicked: "Save"
- [ ] Verified certificate appears in "Public keys"

### 4. Test Authentication
- [ ] Started dev server: `cd platform/apps/veterans && pnpm dev`
- [ ] Opened: http://localhost:3003
- [ ] Clicked: "Sign In"
- [ ] Tested Login.gov authentication:
  - [ ] Redirects to Login.gov
  - [ ] Successfully logs in
  - [ ] Redirects back to app
  - [ ] No certificate errors
- [ ] Tested Okta authentication:
  - [ ] Redirects to Okta
  - [ ] Successfully logs in
  - [ ] Redirects back to app
  - [ ] No certificate errors

---

## 🗑️ Git History Cleanup (Run After All Above Complete)

### Prerequisites Check
Before running cleanup, verify ALL items above are checked ✅

**⚠️ WARNING:** This rewrites git history. All team members will need to re-clone.

### Step 1: Verify Tools
```bash
# Check git-filter-repo is installed
which git-filter-repo
# Should output: /opt/homebrew/bin/git-filter-repo (or similar)
```

### Step 2: Create Backup Branch
```bash
cd ~/Documents/MYHOME/CODE

# Create backup (just in case)
git branch backup-before-cleanup-$(date +%Y%m%d)

# Verify current status
git status
```

### Step 3: Run Cleanup Script
```bash
cd ~/Documents/MYHOME/CODE

# Make executable if not already
chmod +x remove-private-key.sh

# Run the script
./remove-private-key.sh
```

**Script will:**
1. Check for git-filter-repo
2. Show files to be removed
3. Ask for confirmation
4. Remove `.key-backup/` from ALL history
5. Show next steps

### Step 4: Verify Cleanup Worked
```bash
# Check that .key-backup/ is gone from history
git log --all --full-history -- .key-backup/
# Should return NOTHING

# Check recent commits still exist
git log --oneline | head -10
```

### Step 5: Force Push (Irreversible!)
```bash
cd ~/Documents/MYHOME/CODE

# Re-add origin (script removes it)
git remote add origin git@gitlab.com:osaka-oaks-team/osaka-oaks-platform.git

# OR update if exists
git remote set-url origin git@gitlab.com:osaka-oaks-team/osaka-oaks-platform.git

# Force push ALL branches
git push origin --force --all

# Force push ALL tags
git push origin --force --tags
```

### Step 6: Notify Team
Send this message to your team:

```
Subject: [URGENT] Git History Rewritten - Re-clone Required

Team,

I've cleaned up committed private keys from our git history. This required 
rewriting history, so everyone needs to re-clone the repository.

Actions required:
1. Save any uncommitted work
2. Delete your local clone
3. Re-clone from GitLab:
   git clone git@gitlab.com:osaka-oaks-team/osaka-oaks-platform.git
4. Re-run: pnpm install

Background: A private key was accidentally committed in .key-backup/. The key 
has been rotated and uploaded to Login.gov and Okta. This cleanup removes it 
from git history.

Questions? Check: /docs/EMERGENCY_KEY_ROTATION.md
```

### Step 7: Cleanup Local Backup
```bash
# After confirming everything works
git branch -D backup-before-cleanup-$(date +%Y%m%d)
```

---

## 📋 Post-Rotation Tasks

### Optional: Remove Old Certificates
After confirming new certificates work for 1-2 weeks:

**Login.gov:**
- [ ] Go to VeteranConnect configuration
- [ ] Click "Remove" on old certificates (keep only the new one)

**Okta:**
- [ ] Go to VeteransConnect → Sign On → Client Credentials
- [ ] Remove old public keys (keep only the new one)

### Update Documentation
- [ ] Update `README.md` with new certificate expiration date
- [ ] Update runbooks if they reference certificate locations
- [ ] Add note to team wiki about rotation

---

## 🐛 Troubleshooting

### "Invalid client" error after uploading certificate
**Cause:** Certificate not uploaded correctly or wrong format

**Fix:**
- Verify you copied the ENTIRE certificate (including BEGIN/END lines)
- Check for extra spaces or line breaks
- Try uploading the file directly instead of pasting text

### "Certificate expired" error
**Cause:** Old certificate still being used

**Fix:**
- Verify new `private.pem` is in the correct location
- Check app is reading from the right path
- Restart the app server

### Authentication works locally but not on Vercel
**Cause:** Old certificate still deployed on Vercel

**Fix:**
- Upload new `private.pem` to Vercel:
  ```bash
  # Store as base64 in environment variable
  cat private.pem | base64 | pbcopy
  
  # Add to Vercel:
  # Settings → Environment Variables
  # PRIVATE_KEY_BASE64 = <paste>
  ```
- Redeploy: `vercel --prod`

### git-filter-repo not found
**Fix:**
```bash
brew install git-filter-repo
```

### Force push rejected
**Cause:** Protected branches

**Fix:**
- Temporarily disable branch protection in GitLab
- Settings → Repository → Protected branches
- Unprotect `main` branch
- Force push
- Re-enable protection

---

## ✅ Completion Checklist

**Day 1 (Certificate Upload):**
- [ ] New keypair generated
- [ ] Certificate uploaded to Login.gov
- [ ] Certificate uploaded to Okta
- [ ] Authentication tested and working

**Day 2 (Git Cleanup - After Confirming Auth Works):**
- [ ] Team notified about upcoming history rewrite
- [ ] Backup branch created
- [ ] Cleanup script run
- [ ] History verified clean
- [ ] Force pushed to GitLab
- [ ] Team notified to re-clone

**Week 2 (Cleanup):**
- [ ] Old certificates removed from Login.gov
- [ ] Old certificates removed from Okta
- [ ] Backup branches deleted
- [ ] Documentation updated

---

**Status:** 🟡 IN PROGRESS  
**Next Step:** Upload certificate to Login.gov and Okta  
**Blocked By:** Certificate upload and testing

**Last Updated:** August 17, 2026 at 13:37 UTC-5
