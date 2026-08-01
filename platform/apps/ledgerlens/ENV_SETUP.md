# 🔐 Environment Variables Setup

## ⚠️ CRITICAL: Your Plaid Secret

**Sandbox Secret**: `371375ff2e9868571639ac2e0c95db`  
**Client ID**: `69e397ba200265000d4ebd6c`

---

## 📝 Step 1: Create `.env.local`

Create a file named `.env.local` in the project root:

```bash
# Navigate to project root
cd /Users/jarrel/Documents/Jarrel-knowleedge-HUB/platform/apps/ledgerlens

# Create .env.local
touch .env.local
```

## 📋 Step 2: Add These Variables

Copy and paste this into `.env.local`:

```bash
# ============================================
# PLAID CONFIGURATION (Sandbox)
# ============================================

# Client ID (safe to expose on frontend)
NEXT_PUBLIC_PLAID_CLIENT_ID=69e397ba200265000d4ebd6c

# Secret (NEVER expose to frontend - server-side only)
PLAID_SECRET=371375ff2e9868571639ac2e0c95db

# Environment
PLAID_ENV=sandbox

# API Version
PLAID_API_VERSION=2020-09-14

# Products to enable
NEXT_PUBLIC_PLAID_PRODUCTS=auth,transactions,identity,balance,liabilities

# Country codes
NEXT_PUBLIC_PLAID_COUNTRY_CODES=US

# OAuth redirect (for banks like Chase)
NEXT_PUBLIC_PLAID_REDIRECT_URI=http://localhost:3000/plaid/oauth

# Webhook URL (use ngrok for local development)
PLAID_WEBHOOK_URL=http://localhost:3000/api/plaid/webhook

# ============================================
# TOKEN ENCRYPTION
# ============================================

# Generate with: openssl rand -base64 32
PLAID_TOKEN_ENCRYPTION_KEY=<RUN_OPENSSL_COMMAND_AND_PASTE_HERE>

# ============================================
# DATABASE (Your existing Neon URL)
# ============================================

DATABASE_URL=<your_existing_neon_connection_string>

# ============================================
# AUTHENTICATION (Your existing Okta config)
# ============================================

AUTH_SECRET=<your_existing_auth_secret>
NEXTAUTH_URL=http://localhost:3000

# Okta credentials
OKTA_CLIENT_ID=<your_okta_client_id>
OKTA_CLIENT_SECRET=<your_okta_client_secret>
OKTA_ISSUER=<your_okta_issuer>
```

## 🔑 Step 3: Generate Encryption Key

Run this command and paste the output into `PLAID_TOKEN_ENCRYPTION_KEY`:

```bash
openssl rand -base64 32
```

Example output: `X9Kp2Lm4Nq6Rs8Tu0Vw1Xy3Za5Bc7De9Fg1Hi3Jk5Mn7=`

## ✅ Step 4: Verify `.gitignore`

Make sure `.env.local` is in `.gitignore` (it should already be there):

```bash
# Check if it's already ignored
grep "\.env\.local" .gitignore

# If not found, add it:
echo ".env.local" >> .gitignore
```

## 🚀 Step 5: Test Configuration

```bash
# Start dev server
npm run dev

# Test Plaid endpoints
curl http://localhost:3000/api/plaid/link-token
# Should return a link_token (or require auth)
```

---

## 📊 Variable Reference

| Variable | Prefix | Purpose | Exposed to Frontend? |
|----------|--------|---------|---------------------|
| `NEXT_PUBLIC_PLAID_CLIENT_ID` | ✅ Public | Client identifier | ✅ Yes (safe) |
| `PLAID_SECRET` | ❌ Private | API authentication | ❌ **NO** (dangerous) |
| `PLAID_ENV` | ❌ Private | sandbox/production | ❌ No |
| `PLAID_TOKEN_ENCRYPTION_KEY` | ❌ Private | Encrypt access tokens | ❌ **NO** (critical) |
| `DATABASE_URL` | ❌ Private | Database connection | ❌ **NO** (critical) |

---

## ⚠️ Security Rules

### ✅ DO:
- Keep `PLAID_SECRET` server-side only
- Use `NEXT_PUBLIC_` prefix for client-safe values
- Add `.env.local` to `.gitignore`
- Rotate secrets if exposed
- Back up `PLAID_TOKEN_ENCRYPTION_KEY` (losing it = losing all Items)

### ❌ DON'T:
- Commit `.env.local` to git
- Expose `PLAID_SECRET` to frontend
- Hardcode secrets in code
- Share secrets in chat/docs
- Use same secrets across environments

---

## 🔄 Production Setup (Later)

When deploying to Vercel:

```bash
# Add production secrets (one-time)
vercel env add PLAID_SECRET production
vercel env add PLAID_TOKEN_ENCRYPTION_KEY production
vercel env add DATABASE_URL production

# Update environment
vercel env add PLAID_ENV production
# Value: production (after Plaid approval)

# Update webhook URL
vercel env add PLAID_WEBHOOK_URL production
# Value: https://your-domain.com/api/plaid/webhook

# Update redirect URI
vercel env add NEXT_PUBLIC_PLAID_REDIRECT_URI production
# Value: https://your-domain.com/plaid/oauth
```

---

## 🧪 Testing with Sandbox

**Default Credentials:**
- Username: `user_good`
- Password: `pass_good`
- MFA Code: `1234`

**Test Institutions:**
- First Platypus Bank (`ins_109508`)
- Tartan Bank (`ins_109511`)
- Royal Bank of Plaid (`ins_109512`)

**Custom Sandbox Users:**
See: https://github.com/plaid/sandbox-custom-users

---

## 🆘 Troubleshooting

### Error: `INVALID_API_KEYS`
- Check `PLAID_SECRET` matches your Sandbox secret
- Verify `PLAID_ENV=sandbox` (not production)

### Error: `PRODUCTS_NOT_SUPPORTED`
- Products not enabled in dashboard yet
- Wait 5 minutes after enabling
- Run verification curl from `PLAID_COMPLETE_SETUP.md`

### Webhook not received
- Use ngrok: `ngrok http 3000`
- Update `PLAID_WEBHOOK_URL` to ngrok HTTPS URL
- Register in dashboard: Developers → Webhooks

### Encryption error after restart
- Check `PLAID_TOKEN_ENCRYPTION_KEY` is set
- Must be same key that encrypted the tokens
- Back up this key - losing it = losing all linked Items

---

## 📚 Related Documentation

- **Complete Setup**: `PLAID_COMPLETE_SETUP.md`
- **Quick Start**: `PLAID_QUICK_START.md`
- **Implementation**: `PLAID_IMPLEMENTATION_CHECKLIST.md`
- **Deployment**: `DEPLOYMENT_CHECKLIST.md`

---

## ✅ Checklist

- [ ] Created `.env.local` file
- [ ] Added all Plaid variables
- [ ] Generated encryption key with openssl
- [ ] Added existing DATABASE_URL
- [ ] Added existing Okta credentials
- [ ] Verified `.env.local` in `.gitignore`
- [ ] Started dev server: `npm run dev`
- [ ] Tested: `curl http://localhost:3000/api/plaid/link-token`
- [ ] Ready to test Link flow!

---

**Your Secret** (save this securely):
```
PLAID_SECRET=371375ff2e9868571639ac2e0c95db
```

**Never commit this!** It's already in this markdown file which should NOT be committed with the secret. Consider deleting the secret from this file after you've added it to `.env.local`.

---

**Status**: 🔐 Secret documented  
**Next Step**: Create `.env.local` with these values  
**Time**: 2 minutes
