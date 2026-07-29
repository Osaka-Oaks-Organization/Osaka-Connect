# 🌐 Okta Domain Configuration Guide

Complete guide to understanding Okta's native and custom domains for Osaka Oaks LLC.

---

## 📋 Domain Overview

Your Okta organization uses **two different domains** for different purposes:

| Domain Type | Domain | Purpose |
|------------|--------|---------|
| **Native Org Domain** | `integrator-6797994.okta.com` | CLI, API, OAuth configuration |
| **Custom Sign-In Domain** | `login.osakaoaks.org` | User-facing login pages |
| **Email Domain** | `osakaoaks.org` | Email communications |

---

## 🔑 Native Okta Domain

### Domain
```
integrator-6797994.okta.com
```

### What It's For
- **Okta CLI** configuration (`okta login`)
- **API calls** and integrations
- **OAuth/OIDC issuer** URL
- **Backend integrations** (NextAuth, etc.)
- **Developer tools** and SDKs

### How to Find It
1. Check Admin Console URL: `https://integrator-6797994-admin.okta.com/admin`
2. Remove `-admin` from the domain: `integrator-6797994.okta.com`
3. Or check: `~/.okta/okta.yaml` after CLI login

### Usage Examples
```bash
# Okta CLI login
okta login
# Org URL: integrator-6797994.okta.com

# Environment variables
OKTA_ORG_URL=https://integrator-6797994.okta.com
OKTA_ISSUER=https://integrator-6797994.okta.com/oauth2/default

# API calls
curl https://integrator-6797994.okta.com/api/v1/users
```

---

## 🎨 Custom Sign-In Domain

### Domain
```
login.osakaoaks.org
```

### Status
✅ **Active** (Okta-managed)
- Certificate valid through: **October 8, 2026**
- Configured in: Admin Console → Customizations → Brands → Domains

### What It's For
- **User-facing login pages** - what users see in their browser
- **Branded experience** - custom URL instead of `*.okta.com`
- **Email links** - password reset, account activation
- **Professional appearance** - matches your company domain

### What It's NOT For
- ❌ Okta CLI configuration
- ❌ API endpoint calls
- ❌ OAuth issuer URL
- ❌ Backend integrations

### How Users Experience It
When users log into LedgerLens:
1. They click "Sign in with Okta"
2. Browser redirects to: `https://login.osakaoaks.org`
3. They see Osaka Oaks branding
4. They enter credentials
5. Redirect back to app after authentication

**This is working correctly!** The custom domain is active and serving users.

---

## 📧 Email Domain

### Domain
```
osakaoaks.org
```

### Configuration
- **Sending address:** `admin@osakaoaks.org`
- **Provider:** Okta email service
- **Usage:** System emails (password reset, notifications, etc.)

---

## 🚨 Common Confusion

### Why Two Domains?

**Native Domain (`integrator-6797994.okta.com`):**
- Required by Okta's architecture
- Unchangeable (assigned by Okta)
- Used for API operations
- Pattern: `<org-id>.okta.com`

**Custom Domain (`login.osakaoaks.org`):**
- Optional branding feature
- You configure this yourself
- Users see this (better UX)
- Only for hosted sign-in pages

### CLI Warning Explained

When you enter `login.osakaoaks.org` in the CLI:

```
Okta Org URL [login.osakaoaks.org]: login.osakaoaks.org
The domain you entered appears to be for a custom domain
```

**This is NOT an error!** The CLI is telling you:
- "I see you entered a custom domain"
- "But I need the native `*.okta.com` domain for API calls"
- "Please enter the native domain instead"

**Your custom domain is valid and working** - just not for CLI use.

---

## ✅ When to Use Which Domain

### Use Native Domain (`integrator-6797994.okta.com`)

**CLI Commands:**
```bash
okta login
okta apps create
okta users list
```

**Environment Variables:**
```bash
OKTA_ORG_URL=https://integrator-6797994.okta.com
OKTA_ISSUER=https://integrator-6797994.okta.com/oauth2/default
```

**API Calls:**
```javascript
const oktaClient = new OktaClient({
  orgUrl: 'https://integrator-6797994.okta.com'
});
```

**NextAuth Configuration:**
```typescript
OktaProvider({
  issuer: 'https://integrator-6797994.okta.com/oauth2/default'
})
```

### Use Custom Domain (`login.osakaoaks.org`)

**Documentation:**
- Telling users where to log in
- User guides and help docs
- Email communications

**Branding:**
- Marketing materials
- User instructions
- Help desk references

**User Experience:**
- What users see in browser
- Login page URL
- Password reset links

### Don't Use Custom Domain

**Never for:**
- Okta CLI (`okta login`)
- API integrations
- OAuth issuer configuration
- Environment variables
- Developer tools

---

## 🔧 Configuration Locations

### Where to Find Native Domain

**1. Admin Console URL**
```
https://integrator-6797994-admin.okta.com/admin
                    ↓
Remove "-admin": integrator-6797994.okta.com
```

**2. CLI Config File**
```bash
cat ~/.okta/okta.yaml
# url: https://integrator-6797994.okta.com
```

**3. Admin Console Settings**
```
Settings → Account → Org ID: integrator-6797994
Therefore: integrator-6797994.okta.com
```

### Where to Find Custom Domain

**Admin Console:**
```
Customizations → Brands → Domains → Custom URL domain
Shows: login.osakaoaks.org
Status: Active
Certificate: Valid through October 8, 2026
```

---

## 📝 Complete Setup Example

### 1. CLI Login (Native Domain)
```bash
okta login

# Prompt: Okta Org URL
# Enter: integrator-6797994.okta.com ✅
# NOT: login.osakaoaks.org ❌
```

### 2. Create Application
```bash
okta apps create \
  --app-name "LedgerLens" \
  --redirect-uri "http://localhost:3001/api/auth/callback/okta"

# Uses native domain for API call
# Output includes: integrator-6797994.okta.com
```

### 3. Configure .env.local
```bash
# Use native domain in config
OKTA_ORG_URL=https://integrator-6797994.okta.com
OKTA_ISSUER=https://integrator-6797994.okta.com/oauth2/default
```

### 4. User Login Experience
```
User clicks "Sign in with Okta"
  ↓
Browser redirects to: https://login.osakaoaks.org
  ↓
User sees Osaka Oaks branding ✅
  ↓
After login, back to app
```

**Both domains working together!**

---

## 🎯 Quick Reference

### Your Domains At a Glance

```
CLI/API Domain:   integrator-6797994.okta.com
User Login URL:   login.osakaoaks.org
Admin Console:    integrator-6797994-admin.okta.com/admin
Email From:       admin@osakaoaks.org
Certificate:      Valid through Oct 8, 2026
```

### Command Quick Check

```bash
# ✅ CORRECT
okta login
Org URL: integrator-6797994.okta.com

# ❌ INCORRECT
okta login
Org URL: login.osakaoaks.org  # Won't work for CLI
```

### Environment Variables

```bash
# ✅ CORRECT - Use native domain
OKTA_ORG_URL=https://integrator-6797994.okta.com
OKTA_ISSUER=https://integrator-6797994.okta.com/oauth2/default

# ❌ INCORRECT - Don't use custom domain
OKTA_ORG_URL=https://login.osakaoaks.org
OKTA_ISSUER=https://login.osakaoaks.org/oauth2/default
```

---

## 🔍 Verification Commands

### Check CLI Configuration
```bash
# View current org
okta org get
# Should show: url: https://integrator-6797994.okta.com

# View saved config
cat ~/.okta/okta.yaml
# Should show native domain
```

### Test API Access
```bash
# List apps (uses native domain)
okta apps list

# Should work with integrator-6797994.okta.com
# Would fail with login.osakaoaks.org
```

### Check Custom Domain Status
```bash
# Open admin console
open https://integrator-6797994-admin.okta.com/admin

# Navigate to:
# Customizations → Brands → Domains
# Should show: login.osakaoaks.org (Active)
```

---

## 📚 Additional Resources

### Okta Documentation
- Custom Domains: https://developer.okta.com/docs/guides/custom-url-domain/
- Org URLs: https://developer.okta.com/docs/guides/find-your-domain/

### Your Setup Files
- `OSAKA_OAKS_OKTA_SETUP.md` - Complete setup guide
- `OKTA_CLI_FIX.md` - CLI corrections
- `OKTA_CLI_SETUP.md` - CLI installation and usage
- `setup-okta.sh` - Automated setup script

---

## ✅ Key Takeaways

1. **Two domains, two purposes:**
   - Native (`integrator-6797994.okta.com`) → CLI/API
   - Custom (`login.osakaoaks.org`) → User branding

2. **Custom domain is real and active:**
   - Not a typo or mistake
   - Working correctly for user logins
   - Just not for CLI/API use

3. **Always use native domain for:**
   - `okta login`
   - Environment variables
   - API integrations
   - OAuth configuration

4. **Custom domain certificate expires:**
   - October 8, 2026
   - Set reminder to renew

5. **Both domains work together:**
   - Backend uses native domain
   - Frontend shows custom domain
   - Users see professional branding
   - Developers use consistent API

---

## 🎉 You're All Set!

Your domain configuration is correct and optimal:
- ✅ Native domain for CLI/API
- ✅ Custom domain for user experience
- ✅ Both serving their intended purposes
- ✅ Professional branded login

**Need help?** Reference this guide anytime you're unsure which domain to use!
