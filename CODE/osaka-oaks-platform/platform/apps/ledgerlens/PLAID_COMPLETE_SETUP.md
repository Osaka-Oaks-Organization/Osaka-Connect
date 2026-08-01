# 🏦 Plaid Integration - Complete Setup Checklist

## ⚠️ Critical: Security Exposure in Chat Transcript

**Your Plaid credentials appeared in the docs you pasted:**
- Client ID: `69e397ba200265000d4ebd6c`
- Sandbox Secret: `371375ff2e9868571639ac2e0c95db` (visible in curl examples)

**Action Required IMMEDIATELY:**
1. Go to: https://dashboard.plaid.com/developers/keys
2. Click "Rotate" next to Sandbox secret
3. Copy the new secret
4. Update `.env` with new value

Low blast radius (Sandbox only), but rotate it now while it costs nothing.

## 📋 Pre-Flight Checklist

### Dashboard Configuration (15 minutes)

#### ✅ Step 1: Link Customization (REQUIRED)
**Why**: Accounts created after October 31, 2024 **must** set this or Link fails.

1. Go to: **Dashboard → Link → Customization → Data Transparency Messaging**
2. Select use case: **Personal Finance Management**
3. Save

Without this, you'll get a cryptic error about "use case not configured."

#### ✅ Step 2: Rotate Exposed Credentials
1. Go to: **Developers → Keys**
2. Click **Rotate** next to Sandbox secret
3. Copy new secret → `.env`

#### ✅ Step 3: Register Webhook URL
1. Go to: **Developers → Webhooks**
2. Click **Add webhook**
3. Enter: `https://your-ngrok-url.ngrok.io/api/plaid/webhook` (local dev)
4. Or: `https://ledgerlens.osakaoaks.org/api/plaid/webhook` (prod)
5. Save

**For local development:**
```bash
# Terminal 1
ngrok http 3000

# Copy HTTPS URL (e.g., https://abc123.ngrok.io)
# Paste into webhook registration
```

#### ✅ Step 4: Add Redirect URI
1. Go to: **Developers → API → Allowed redirect URIs**
2. Click **Add**
3. Enter: `http://localhost:3000/plaid/oauth`
4. Enter: `https://ledgerlens.osakaoaks.org/plaid/oauth`
5. Save

**Note**: Only needed if you hit OAuth institutions. Not required for initial testing.

#### ✅ Step 5: Enable Required Products (CRITICAL - BLOCKS EVERYTHING)

**Direct Link**: https://dashboard.plaid.com/settings/team/products

Enable these products for LedgerLens:

| Product | Priority | Why LedgerLens Needs It |
|---------|----------|-------------------------|
| **Transactions** | 🔴 Required | Feeds Amount aggregator, imports bank transactions to ledger |
| **Liabilities** | 🔴 Required | `next_payment_due_date` + `minimum_payment_amount` → calendar due dates |
| **Balance** | 🔴 Required | Real-time account balances for ledger display |
| **Auth** | 🟡 Optional | Account/routing numbers (only if you'll move money) |
| **Investments** | 🟡 Optional | Holdings on dashboard (included in Trial bundle) |

**What You'll See in Dashboard**:

1. **Toggle that just flips on** → ✅ Done! Sandbox access is immediate.
2. **"Request access" button or form** → Fill it out:
   - Use case: "Personal financial management / budgeting"
   - Sandbox access usually activates immediately
   - Production approval sits pending (6-24 hours)
3. **Greyed out with plan note** → ❌ Your team is scoped to Account Verification/Signal/Payments bundle. Contact Plaid support to add PFM products (not self-service).

**⚠️ CRITICAL: Dashboard UI Lies - Verify with Curl**

The dashboard sometimes shows products as "enabled" before they're actually provisioned. **This curl is the ground truth**:

```bash
# Set your credentials (use rotated secret)
export PLAID_CLIENT_ID="69e397ba200265000d4ebd6c"
export PLAID_SECRET="<your NEW rotated sandbox secret>"

# Test if products are actually enabled
curl -s -X POST https://sandbox.plaid.com/link/token/create \
  -H 'Content-Type: application/json' \
  -d "{
    \"client_id\": \"$PLAID_CLIENT_ID\",
    \"secret\": \"$PLAID_SECRET\",
    \"client_name\": \"LedgerLens\",
    \"user\": {\"client_user_id\": \"smoke-test-1\"},
    \"products\": [\"transactions\"],
    \"optional_products\": [\"liabilities\", \"balance\"],
    \"country_codes\": [\"US\"],
    \"language\": \"en\"
  }" | jq
```

**Response Meanings**:

| Response | Status | Action |
|----------|--------|--------|
| `{"link_token": "link-sandbox-xxx", "expiration": "..."}` | ✅ **SUCCESS** | Products are live! Proceed to testing. |
| `{"error_code": "PRODUCTS_NOT_SUPPORTED", ...}` | ❌ **BLOCKED** | Product not enabled. Go back to products page, wait 5 min, retry. |
| `{"error_code": "INVALID_API_KEYS", ...}` | ❌ **AUTH FAIL** | Wrong secret, or using Production secret against sandbox.plaid.com |
| `{"error_code": "INVALID_PRODUCT", ...}` | ❌ **TYPO** | Product name typo in curl command |

**If You Get `PRODUCTS_NOT_SUPPORTED`**:
1. Double-check dashboard shows products toggled ON
2. Wait 5 minutes (provisioning delay)
3. Re-run curl
4. Still failing after 15 minutes? File support ticket with request_id from error response

**Success Checkpoint**: Once you get a `link_token` back, you're clear to proceed. Everything else will work.

#### ✅ Step 6: Register Webhook (After Product Verification)

## 🔐 Environment Setup (5 minutes)

### Generate Required Secrets

```bash
# 1. Generate encryption key (32 bytes base64)
openssl rand -base64 32
# Copy output

# 2. Create .env.local (never commit)
cat > .env.local << 'EOF'
# Plaid Sandbox Configuration
PLAID_CLIENT_ID=69e397ba200265000d4ebd6c
PLAID_SECRET=<NEW ROTATED SECRET FROM DASHBOARD>
PLAID_ENV=sandbox
PLAID_API_VERSION=2020-09-14

# Products (comma-separated)
PLAID_PRODUCTS=auth,transactions,identity
PLAID_COUNTRY_CODES=US

# OAuth redirect (for OAuth banks like Chase)
PLAID_REDIRECT_URI=http://localhost:3000/plaid/oauth

# Webhook URL (ngrok tunnel for local dev)
PLAID_WEBHOOK_URL=https://your-ngrok-id.ngrok.io/api/plaid/webhook

# Encryption key for access_tokens (CRITICAL - back this up)
PLAID_TOKEN_ENCRYPTION_KEY=<PASTE OUTPUT FROM openssl COMMAND>

# Neon Database
DATABASE_URL=<your neon connection string>

# Auth
AUTH_SECRET=<your auth secret>
NEXTAUTH_URL=http://localhost:3000
EOF
```

### Vercel Environment Variables

```bash
# For each environment (production, preview, development)
for env in production preview development; do
  vercel env add PLAID_CLIENT_ID $env
  vercel env add PLAID_SECRET $env  # DIFFERENT per environment!
  vercel env add PLAID_ENV $env
  vercel env add PLAID_TOKEN_ENCRYPTION_KEY $env
  vercel env add PLAID_WEBHOOK_URL $env
  vercel env add PLAID_REDIRECT_URI $env
done
```

**Critical**: `PLAID_SECRET` is **different** for Sandbox vs Production. Swapping `PLAID_ENV` without swapping `PLAID_SECRET` = `INVALID_API_KEYS`.

## 🗄️ Database Setup (2 minutes)

### Check if Migration Already Ran

```bash
neonctl sql --project-id <your-project> "SELECT tablename FROM pg_tables WHERE tablename LIKE 'plaid_%'"
```

If you see `plaid_items` and `plaid_account`, skip to testing.

### Run Migration (If Needed)

```bash
# Option 1: Using existing script
node scripts/create-plaid-schema.js

# Option 2: Direct SQL
neonctl sql --project-id <your-project> --file - << 'EOF'
CREATE TABLE IF NOT EXISTS plaid_item (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id UUID NOT NULL,
  item_id TEXT NOT NULL UNIQUE,
  access_token_enc TEXT NOT NULL,
  institution_id TEXT,
  institution_name TEXT,
  environment TEXT NOT NULL CHECK (environment IN ('sandbox', 'production')),
  transactions_cursor TEXT,
  status TEXT NOT NULL DEFAULT 'good' CHECK (status IN ('good', 'login_required', 'revoked')),
  last_synced_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS plaid_account (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plaid_item_id UUID NOT NULL REFERENCES plaid_item(id) ON DELETE CASCADE,
  account_id TEXT NOT NULL UNIQUE,
  name TEXT,
  official_name TEXT,
  mask TEXT,
  type TEXT,
  subtype TEXT,
  UNIQUE (plaid_item_id, account_id)
);

CREATE INDEX IF NOT EXISTS plaid_item_person_idx ON plaid_item (person_id, environment);
CREATE INDEX IF NOT EXISTS plaid_account_item_idx ON plaid_account (plaid_item_id);
EOF
```

## 🧪 Testing Sequence

### Phase 1: API Smoke Test (No UI)

```bash
# 1. Start dev server
npm run dev

# 2. Create link token
curl -X POST http://localhost:3000/api/plaid/link-token \
  -H 'Cookie: <your session cookie>' \
  -H 'Content-Type: application/json'

# Expected: {"link_token": "link-sandbox-..."}
```

If this fails:
- Check `PLAID_CLIENT_ID` and `PLAID_SECRET` are set
- Verify Link Customization is configured
- Check logs for error details

### Phase 2: Programmatic Item Creation (Bypass Link)

```bash
# Create a test Item without opening Link UI
curl -X POST https://sandbox.plaid.com/sandbox/public_token/create \
  -H 'Content-Type: application/json' \
  -d '{
    "client_id": "69e397ba200265000d4ebd6c",
    "secret": "<YOUR NEW ROTATED SECRET>",
    "institution_id": "ins_109508",
    "initial_products": ["transactions", "liabilities"],
    "options": {
      "override_username": "user_transactions_dynamic"
    }
  }' | jq -r '.public_token'

# Copy the public_token output, then:
curl -X POST http://localhost:3000/api/plaid/exchange \
  -H 'Cookie: <your session cookie>' \
  -H 'Content-Type: application/json' \
  -d '{
    "public_token": "<PASTE TOKEN HERE>",
    "institution_id": "ins_109508",
    "institution_name": "First Platypus Bank"
  }'

# Expected: {"item_id": "...", "accounts": 2}
```

### Phase 3: Verify Persistence

```bash
# Check database
neonctl sql --project-id <your-project> \
  "SELECT item_id, institution_name, environment, 
          left(access_token_enc, 20) || '...' AS token_preview,
          status
   FROM plaid_item"

# Should show 1 row with encrypted token
```

### Phase 4: Decrypt and Call Plaid

```bash
# Test accounts endpoint
curl http://localhost:3000/api/plaid/accounts \
  -H 'Cookie: <your session cookie>'

# Expected: List of accounts with balances
```

If this succeeds, **encryption/decryption is working**. That's the gate before touching Production.

### Phase 5: Full Link Flow (Browser)

1. Navigate to: `http://localhost:3000/workspace/plaid`
2. Click **"Connect Bank Account"**
3. Select institution: **"First Platypus Bank"** (or any)
4. Login: `user_good` / `pass_good`
5. MFA code (if prompted): `1234`
6. Verify success message + account list appears

## 🔄 Test Sandbox Webhooks

```bash
# Fire a test webhook
curl -X POST https://sandbox.plaid.com/sandbox/item/fire_webhook \
  -H 'Content-Type: application/json' \
  -d '{
    "client_id": "69e397ba200265000d4ebd6c",
    "secret": "<YOUR SECRET>",
    "access_token": "<access token from DB>",
    "webhook_code": "SYNC_UPDATES_AVAILABLE"
  }'

# Check your server logs for:
# [plaid webhook] { webhook_type: 'TRANSACTIONS', webhook_code: 'SYNC_UPDATES_AVAILABLE', item_id: '...' }
```

## 🎯 Advanced Testing Scenarios

### Test ITEM_LOGIN_REQUIRED Flow

```bash
# Force an Item into error state
curl -X POST https://sandbox.plaid.com/sandbox/item/reset_login \
  -H 'Content-Type: application/json' \
  -d '{
    "client_id": "69e397ba200265000d4ebd6c",
    "secret": "<YOUR SECRET>",
    "access_token": "<access token from DB>"
  }'

# Verify status changed to 'login_required'
neonctl sql --project-id <your-project> \
  "SELECT item_id, status FROM plaid_item"

# Now test update mode in UI
# Should prompt user to re-authenticate
```

### Test Rich Transaction Data

```bash
# Create Item with realistic transactions
curl -X POST https://sandbox.plaid.com/sandbox/public_token/create \
  -H 'Content-Type: application/json' \
  -d '{
    "client_id": "69e397ba200265000d4ebd6c",
    "secret": "<YOUR SECRET>",
    "institution_id": "ins_109508",
    "initial_products": ["transactions"],
    "options": {
      "override_username": "user_transactions_dynamic"
    }
  }' | jq -r '.public_token'

# Exchange and sync transactions
# This user has 90 days of realistic transaction history
```

### Test Custom Sandbox Users

Download persona configs from: https://github.com/plaid/sandbox-custom-users

```bash
# Example: Load credit card user with liabilities
cat credit_card_custom_user.json | jq -c > /tmp/custom_user.json

curl -X POST https://sandbox.plaid.com/sandbox/public_token/create \
  -H 'Content-Type: application/json' \
  -d "{
    \"client_id\": \"69e397ba200265000d4ebd6c\",
    \"secret\": \"<YOUR SECRET>\",
    \"institution_id\": \"ins_109508\",
    \"initial_products\": [\"liabilities\", \"transactions\"],
    \"options\": {
      \"override_username\": \"user_custom\",
      \"override_password\": $(cat /tmp/custom_user.json)
    }
  }" | jq
```

## 🚀 Moving to Production

### Trial Plan (Free, 10 Items)

**Eligibility**: Osaka Oaks team created after April 15, 2026 ✅

1. Check if available: https://dashboard.plaid.com/trial-plan
   - If it loads a form → You're eligible
   - If it bounces → You're on Limited Production instead

2. **Critical Rule**: `/item/remove` does **NOT** free up slots. All Production Items count permanently against your 10-Item cap.

3. **Before creating Production Items:**
   - ✅ Sandbox encryption/decryption tested end-to-end
   - ✅ Server restart + decrypt + API call succeeds
   - ✅ Webhook handler verified
   - ✅ Database backups configured

4. **Apply for Trial Plan:**
   - Dashboard → "Test with Real Data" or Trial Plan link
   - Select use case: Personal Finance Management
   - Wait 6-24 hours for OAuth institution access

5. **Production Cutover:**
   ```bash
   # Update environment
   PLAID_ENV=production
   PLAID_SECRET=<production secret from dashboard>
   PLAID_WEBHOOK_URL=https://ledgerlens.osakaoaks.org/api/plaid/webhook
   PLAID_REDIRECT_URI=https://ledgerlens.osakaoaks.org/plaid/oauth
   
   # CRITICAL: Same encryption key or you lose access to all Items
   PLAID_TOKEN_ENCRYPTION_KEY=<SAME AS SANDBOX>
   ```

6. **Link ONE Real Account:**
   - Test with your personal bank first
   - Verify transactions sync correctly
   - Check liabilities appear if applicable
   - **That's 1 of 10 slots used permanently**

### Production Checklist

- [ ] Rotate `PLAID_TOKEN_ENCRYPTION_KEY` for production (but back it up!)
- [ ] Register production webhook URL in dashboard
- [ ] Add production redirect URI in dashboard
- [ ] Test with ONE account before launching to users
- [ ] Monitor Dashboard → Activity for Item count
- [ ] Set up alerts when approaching 10-Item limit
- [ ] Document procedure for requesting full Production access

## 🔗 Integration Points

### Transactions → Ledger

```typescript
// After syncing transactions
const { added, modified, removed } = await fetch('/api/plaid/transactions/sync', {
  method: 'POST',
  body: JSON.stringify({ item_id }),
}).then(r => r.json());

// Import to ledger
for (const txn of added) {
  addLine({
    label: txn.merchant_name || txn.name,
    amount: Math.abs(txn.amount),
    flow: txn.amount > 0 ? 'expense' : 'income',
    date: txn.date,
    tags: ['plaid', 'imported', txn.category?.[0] || 'uncategorized'],
    sourceId: `plaid:${txn.transaction_id}`,
  });
}
```

### Liabilities → Calendar

```typescript
// Sync credit card due dates to calendar
const { data } = await plaid.liabilitiesGet({ access_token });

for (const card of data.liabilities.credit || []) {
  await createCalendarItem({
    type: 'due_date',
    title: `${card.account_name} payment`,
    dueAt: card.next_payment_due_date,
    amountCents: card.minimum_payment_amount * 100,
    direction: 'debt',
    source: 'plaid_liability',
    sourceId: card.account_id,
    recurrenceRule: 'FREQ=MONTHLY', // if recurring
  });
}
```

## 📊 Monitoring & Debugging

### Dashboard Logs
**Developers → Logs** shows every API call:
- Request/response bodies
- Error codes
- Request IDs
- Timestamps

Paste `request_id` from any API response to see full details.

### Common Errors

| Error | Cause | Fix |
|-------|-------|-----|
| `INVALID_API_KEYS` | Wrong secret for environment | Check `PLAID_SECRET` matches `PLAID_ENV` |
| `INVALID_FIELD` (use_case) | Link Customization not set | Dashboard → Link → Customization |
| `ITEM_LOGIN_REQUIRED` | User changed password | Generate update-mode link token |
| `PRODUCT_NOT_READY` | Institution still processing | Retry with exponential backoff |
| `RATE_LIMIT_EXCEEDED` | Too many requests | Implement 429 retry logic |

### Test Credentials Reference

| Username | Password | Behavior |
|----------|----------|----------|
| `user_good` | `pass_good` | Happy path, 2FA code: 1234 |
| `user_transactions_dynamic` | (any) | 90 days realistic transactions |
| `user_good` | `mfa_device` | Multi-factor auth flow |
| `user_good` | `error_ITEM_LOGIN_REQUIRED` | Forces error state |

## 📚 Resources

- **Quickstart Code**: https://github.com/plaid/quickstart
- **Custom Sandbox Users**: https://github.com/plaid/sandbox-custom-users
- **API Reference**: https://plaid.com/docs/api/
- **Error Codes**: https://plaid.com/docs/errors/
- **Webhook Events**: https://plaid.com/docs/api/webhooks/
- **Dashboard**: https://dashboard.plaid.com

## ✅ Success Criteria

You're ready for production when:

1. ✅ Sandbox link token creates successfully
2. ✅ Link flow completes without errors
3. ✅ Item persists with encrypted token
4. ✅ Server restart + decrypt + API call succeeds
5. ✅ Accounts fetch shows correct balances
6. ✅ Transactions sync returns data
7. ✅ Webhooks arrive and log correctly
8. ✅ ITEM_LOGIN_REQUIRED flow tested
9. ✅ Liabilities endpoint returns due dates
10. ✅ All automated tests pass

---

**Next Action**: Rotate Sandbox secret, then run Phase 1 smoke test.
