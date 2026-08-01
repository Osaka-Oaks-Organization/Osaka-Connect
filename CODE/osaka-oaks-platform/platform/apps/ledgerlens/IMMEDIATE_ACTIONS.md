# 🚨 IMMEDIATE ACTIONS REQUIRED

## Critical Security Issue (Do This NOW)

### ⚠️ Exposed Plaid Credentials

Your Plaid credentials appeared in the documentation you pasted into chat:

```
Client ID: 69e397ba200265000d4ebd6c
Sandbox Secret: 371375ff2e9868571639ac2e0c95db
```

**These are now in a chat transcript and must be rotated immediately.**

### Action: Rotate Sandbox Secret (3 minutes)

1. Go to: https://dashboard.plaid.com/developers/keys
2. Find "Sandbox" section
3. Click **"Rotate"** next to the secret
4. Copy the new secret
5. Update `.env.local`:
   ```bash
   PLAID_SECRET=<paste new secret here>
   ```

**Why this matters**: While Sandbox has low blast radius, exposed credentials are a security vulnerability. Rotate now before building anything.

---

## Required Dashboard Configuration (10 minutes)

### 1. Link Customization (BLOCKING)

**Why**: Your account was created after October 31, 2024. Without this, Link will fail.

**Steps**:
1. Go to: https://dashboard.plaid.com/link/customization
2. Scroll to: **Data Transparency Messaging**
3. Select: **Personal Finance Management**
4. Click **Save**

### 2. Register Webhook URL

**Steps**:
1. Start ngrok: `ngrok http 3000`
2. Copy HTTPS URL (e.g., `https://abc123.ngrok.io`)
3. Go to: https://dashboard.plaid.com/developers/webhooks
4. Click **Add webhook**
5. Enter: `https://abc123.ngrok.io/api/plaid/webhook`
6. Click **Save**

### 3. Enable Required Products (BLOCKS EVERYTHING)

**Direct Link**: https://dashboard.plaid.com/settings/team/products

**Enable These**:
- ✅ **Transactions** (Required)
- ✅ **Liabilities** (Required)  
- ✅ **Balance** (Required)
- 🔵 **Auth** (Optional)

**Verify** (this is the ground truth, not the dashboard UI):
```bash
curl -s -X POST https://sandbox.plaid.com/link/token/create \
  -H 'Content-Type: application/json' \
  -d "{
    \"client_id\": \"69e397ba200265000d4ebd6c\",
    \"secret\": \"YOUR_NEW_SECRET\",
    \"client_name\": \"LedgerLens\",
    \"user\": {\"client_user_id\": \"test\"},
    \"products\": [\"transactions\"],
    \"optional_products\": [\"liabilities\", \"balance\"],
    \"country_codes\": [\"US\"],
    \"language\": \"en\"
  }" | jq
```

✅ **Success**: `{"link_token": "link-sandbox-..."}`  
❌ **Blocked**: `PRODUCTS_NOT_SUPPORTED` (wait 5 min, retry)

### 4. Add Redirect URI (Optional)

**Steps**:
1. Go to: https://dashboard.plaid.com/developers/api
2. Scroll to: **Allowed redirect URIs**
3. Click **Add**
4. Enter: `http://localhost:3000/plaid/oauth`
5. Click **Save**

### 4. Enable Required Products (CRITICAL)

**Steps**:
1. Go to: https://dashboard.plaid.com/settings/team/products
2. Enable (toggle or request):
   - ✅ **Transactions** (Required - feeds ledger)
   - ✅ **Liabilities** (Required - payment due dates)
   - ✅ **Balance** (Required - account balances)
   - 🔵 **Auth** (Optional - if moving money)
   - 🔵 **Investments** (Optional - holdings)

**Verify it worked** (this is the ground truth):
```bash
curl -s -X POST https://sandbox.plaid.com/link/token/create \
  -H 'Content-Type: application/json' \
  -d "{
    \"client_id\": \"69e397ba200265000d4ebd6c\",
    \"secret\": \"YOUR_SECRET\",
    \"client_name\": \"LedgerLens\",
    \"user\": {\"client_user_id\": \"test\"},
    \"products\": [\"transactions\"],
    \"optional_products\": [\"liabilities\", \"balance\"],
    \"country_codes\": [\"US\"],
    \"language\": \"en\"
  }" | jq
```

✅ **Success**: Returns `{"link_token": "link-sandbox-...", ...}`  
❌ **Failed**: `PRODUCTS_NOT_SUPPORTED` = products not enabled yet

---

## Local Environment Setup (5 minutes)

### 1. Generate Encryption Key

```bash
# Generate 32-byte key
openssl rand -base64 32

# Copy output - you'll need it next
```

### 2. Create .env.local

```bash
cat > .env.local << 'EOF'
# Plaid Configuration
PLAID_CLIENT_ID=69e397ba200265000d4ebd6c
PLAID_SECRET=<NEW ROTATED SECRET FROM STEP ABOVE>
PLAID_ENV=sandbox
PLAID_API_VERSION=2020-09-14
PLAID_PRODUCTS=auth,transactions,identity
PLAID_COUNTRY_CODES=US

# URLs (update ngrok URL after starting it)
PLAID_REDIRECT_URI=http://localhost:3000/plaid/oauth
PLAID_WEBHOOK_URL=https://your-ngrok-id.ngrok.io/api/plaid/webhook

# Encryption (PASTE OUTPUT FROM openssl COMMAND)
PLAID_TOKEN_ENCRYPTION_KEY=<PASTE HERE>

# Database
DATABASE_URL=<your neon connection string>

# Auth
AUTH_SECRET=<your auth secret>
NEXTAUTH_URL=http://localhost:3000
EOF
```

### 3. Run Database Migration (If Not Done)

```bash
# Check if tables exist
neonctl sql --project-id <your-project> "\dt plaid_%"

# If empty, run migration
node scripts/create-plaid-schema.js

# Or use Drizzle
npm run db:migrate
```

---

## Testing Sequence (10 minutes)

### Phase 1: API Smoke Test

```bash
# Start dev server
npm run dev

# In another terminal, test link token creation
curl -X POST http://localhost:3000/api/plaid/link-token \
  -H 'Content-Type: application/json' \
  -H 'Cookie: <get from browser devtools>'

# Expected: {"link_token": "link-sandbox-..."}
```

**If this fails:**
- Check Link Customization is set
- Verify Plaid secret was rotated and added to `.env.local`
- Check logs for error details

### Phase 2: Bypass Link (Create Test Item)

```bash
# Create Item without UI
curl -X POST https://sandbox.plaid.com/sandbox/public_token/create \
  -H 'Content-Type: application/json' \
  -d '{
    "client_id": "69e397ba200265000d4ebd6c",
    "secret": "<YOUR NEW SECRET>",
    "institution_id": "ins_109508",
    "initial_products": ["transactions"],
    "options": {
      "override_username": "user_transactions_dynamic"
    }
  }' | jq -r '.public_token'

# Copy public_token, then exchange it
curl -X POST http://localhost:3000/api/plaid/exchange \
  -H 'Content-Type: application/json' \
  -H 'Cookie: <your session cookie>' \
  -d '{
    "public_token": "<PASTE TOKEN>",
    "institution_id": "ins_109508",
    "institution_name": "First Platypus Bank"
  }'

# Expected: {"item_id": "...", "accounts": 2}
```

### Phase 3: Verify Encryption

```bash
# Check database
neonctl sql --project-id <your-project> \
  "SELECT item_id, left(access_token_enc, 20) || '...' AS token 
   FROM plaid_item"

# Should show encrypted token

# Test decryption by fetching accounts
curl http://localhost:3000/api/plaid/accounts \
  -H 'Cookie: <your session cookie>'

# Should return account list with balances
```

**If decryption succeeds, you're ready for UI testing.**

### Phase 4: Full Link Flow

1. Navigate to: http://localhost:3000/workspace/plaid
2. Click **"Connect Bank Account"**
3. Select: **"First Platypus Bank"**
4. Login: `user_good` / `pass_good`
5. MFA (if prompted): `1234`
6. Verify account appears in list

---

## License Verification (PDF Parser)

### Check for AGPL Contamination

```bash
cd pdf-parser

# Install dependencies
pip install -r requirements.txt pip-licenses

# Check all licenses
pip-licenses --format=markdown

# Look for copyleft (should be EMPTY)
pip-licenses --format=markdown | grep -Ei 'GPL|AGPL|SSPL|BUSL'
```

**Empty output = you're clean.**

### Docker Build Test

```bash
# Build enforces license check
docker build -t ledgerlens-pdf-test .

# If it builds, no AGPL detected
# If it fails, a copyleft license was found
```

---

## Before Moving to Production

### Checklist

- [ ] **Sandbox secret rotated** (exposed in chat)
- [ ] **Link Customization set** (required for Oct 31+ accounts)
- [ ] **Webhook registered** in dashboard
- [ ] **Redirect URI added** (if using OAuth banks)
- [ ] **Encryption works** (server restart + decrypt succeeds)
- [ ] **Database backups** configured
- [ ] **License audit** passes (no AGPL in PDF stack)
- [ ] **One test account** linked successfully in Sandbox
- [ ] **Webhook handler** tested with `/sandbox/item/fire_webhook`
- [ ] **ITEM_LOGIN_REQUIRED** flow tested

### Trial Plan Notes

**Remember**: You get **10 free Production Items**. BUT:
- Calling `/item/remove` does **NOT** free up slots
- Lost access tokens = permanently burned slots
- Test everything in Sandbox first
- Link only ONE real account initially

---

## Priority Order

### Right Now (Security)
1. ✅ Rotate Plaid Sandbox secret
2. ✅ Update `.env.local` with new secret
3. ✅ Commit nothing with real secrets

### Today (Configuration)
1. ✅ Set Link Customization (blocks Link)
2. ✅ Generate encryption key
3. ✅ Configure webhook + redirect URI
4. ✅ Run database migration
5. ✅ Test API smoke test (link token creation)

### This Week (Integration)
1. ✅ Bypass Link and create test Item
2. ✅ Verify encryption/decryption
3. ✅ Test full Link flow in browser
4. ✅ Sync transactions to ledger
5. ✅ Link liabilities to calendar

### Before Production
1. ✅ All Sandbox tests pass
2. ✅ Webhook handler verified
3. ✅ Error handling tested
4. ✅ License audit complete
5. ✅ Apply for Trial plan
6. ✅ Link ONE real account

---

## Documentation Reference

- **Complete Setup**: `PLAID_COMPLETE_SETUP.md`
- **Quick Start**: `PLAID_QUICKSTART.md`
- **Ready Checklist**: `PLAID_READY.md`
- **License Audit**: `pdf-parser/LICENSE_AUDIT.md`

---

## Need Help?

**Dashboard Logs**: https://dashboard.plaid.com/developers/logs (shows every API call)

**Common Issues**:
- "use case not configured" → Set Link Customization
- "INVALID_API_KEYS" → Wrong secret for environment
- "Webhook not delivered" → Check ngrok is running
- "Decryption failed" → Verify `PLAID_TOKEN_ENCRYPTION_KEY` is set

**Plaid Support**: https://dashboard.plaid.com/support

---

**Next Action**: Rotate Sandbox secret → Set Link Customization → Test API
