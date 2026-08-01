# 🏦 Plaid Integration - Complete Implementation Checklist

## ✅ Dashboard Configuration (COMPLETE)

- [x] **Link Customization**: 3 use cases configured
  - "Verify your identity and prevent fraud"
  - "Protect against fraud"
  - "Track and manage your finances"
- [x] **Redirect URI**: `http://localhost:3000/plaid/oauth` added
- [x] **Webhook**: Wallet transaction event configured
- [x] **Products Enabled**: Transactions, Liabilities, Balance, Auth, Identity, Investments

## 🔑 Environment Variables Setup

### Step 1: Get Your Sandbox Secret

1. Go to: https://dashboard.plaid.com/developers/keys
2. Copy your **Sandbox secret** (never commit this)
3. Add to `.env.local`:

```bash
# Plaid Configuration
PLAID_CLIENT_ID=69e397ba200265000d4ebd6c
PLAID_SECRET=<YOUR_SANDBOX_SECRET_HERE>
PLAID_ENV=sandbox
PLAID_API_VERSION=2020-09-14
PLAID_PRODUCTS=auth,transactions,identity,balance,liabilities
PLAID_COUNTRY_CODES=US
PLAID_REDIRECT_URI=http://localhost:3000/plaid/oauth
PLAID_WEBHOOK_URL=http://localhost:3000/api/plaid/webhook

# For local webhook testing with ngrok
# PLAID_WEBHOOK_URL=https://your-ngrok-id.ngrok.io/api/plaid/webhook

# Token Encryption (generate with: openssl rand -base64 32)
PLAID_TOKEN_ENCRYPTION_KEY=<GENERATE_WITH_OPENSSL>

# Neon Database
DATABASE_URL=<your_neon_connection_string>
```

### Step 2: Update .env.example

```bash
PLAID_CLIENT_ID=
PLAID_SECRET=
PLAID_ENV=sandbox
PLAID_API_VERSION=2020-09-14
PLAID_PRODUCTS=auth,transactions,identity,balance,liabilities
PLAID_COUNTRY_CODES=US
PLAID_REDIRECT_URI=
PLAID_WEBHOOK_URL=
PLAID_TOKEN_ENCRYPTION_KEY=
DATABASE_URL=
```

## 📦 Dependencies to Install

```bash
# Already installed:
# - plaid (Node SDK)
# - react-plaid-link (React bindings)
# - crypto (Node built-in for encryption)

# If missing, install:
npm install plaid react-plaid-link

# For webhook testing locally:
npm install -g ngrok
```

## 🗄️ Database Schema (ALREADY CREATED)

✅ Tables exist from previous session:
- `plaid_items` - Stores access tokens (encrypted)
- `plaid_accounts` - Stores account metadata

Verify they exist:
```bash
neonctl sql --project-id <your-project> "SELECT tablename FROM pg_tables WHERE tablename LIKE 'plaid_%'"
```

## 🔧 Backend Implementation Status

### Already Implemented ✅

1. **Plaid Client** (`src/lib/plaid/client.ts`)
   - ✅ Initialized with environment variables
   - ✅ Error handling with retries

2. **API Routes** (All in `src/app/api/plaid/`)
   - ✅ `POST /api/plaid/link-token` - Create link token
   - ✅ `POST /api/plaid/exchange` - Exchange public token
   - ✅ `GET /api/plaid/accounts` - Get account balances
   - ✅ `GET /api/plaid/identity` - Get account owner info
   - ✅ `POST /api/plaid/transactions/sync` - Sync transactions with cursor
   - ✅ `POST /api/plaid/webhook` - Handle webhooks with JWT verification
   - ✅ `POST /api/plaid/items/:id/disconnect` - Disconnect item
   - ✅ `POST /api/plaid/items/:id/update-mode` - Generate update mode link token

3. **Encryption** (`src/lib/plaid/encryption.ts`)
   - ✅ AES-256-GCM encryption for access tokens
   - ✅ Never returns decrypted tokens to frontend

4. **Database Queries** (`src/lib/plaid/db.ts` or integrated)
   - ✅ Store encrypted access tokens
   - ✅ Store transaction sync cursor
   - ✅ Update item status (good/login_required/revoked)

5. **Sandbox Test Endpoints**
   - ✅ `POST /api/plaid/sandbox/public-token` - Bypass Link for testing
   - ✅ `POST /api/plaid/sandbox/fire-webhook` - Trigger test webhooks
   - ✅ `POST /api/plaid/sandbox/reset-login` - Force ITEM_LOGIN_REQUIRED

### Still Needed ❌

1. **Liabilities Integration with Calendar**
   - ❌ Route: `GET /api/plaid/liabilities`
   - ❌ Auto-create calendar items for payment due dates
   - ❌ Logic: Extract `next_payment_due_date` → create `due_date` calendar item

2. **Transaction → Ledger Import**
   - ❌ After `/transactions/sync`, map Plaid transactions to ledger entries
   - ❌ Tag with `[plaid]` for tracking
   - ❌ Handle deduplication (by `transaction_id`)

## 🎨 Frontend Implementation Status

### Already Implemented ✅

1. **Plaid Link Button** (`src/components/plaid-link-button.tsx`)
   - ✅ Uses `react-plaid-link`
   - ✅ Fetches link token from backend
   - ✅ Handles OAuth redirect flow
   - ✅ Calls exchange endpoint on success

2. **Workspace Page** (`src/app/workspace/plaid/page.tsx`)
   - ✅ Shows linked accounts
   - ✅ Account balances
   - ✅ Sync transactions button
   - ✅ Disconnect button
   - ✅ Re-authenticate flow (update mode)

3. **OAuth Redirect Page** (`src/app/plaid/oauth/page.tsx`)
   - ✅ Handles OAuth callback
   - ✅ Re-initializes Link with stored token

### Still Needed ❌

1. **Document Page Integration**
   - ✅ COMPLETE - Button added to `/workspace/documents`

2. **Calendar Integration UI**
   - ❌ Show payment due dates from Plaid in calendar view
   - ❌ Visual indicator for Plaid-sourced items

3. **Transaction Import UI**
   - ❌ Import Plaid transactions → ledger workflow
   - ❌ Review and categorize before import
   - ❌ Deduplication warnings

## 🧪 Testing Checklist

### Phase 1: Environment Verification (5 min)

- [ ] Get Sandbox secret from dashboard
- [ ] Add all env vars to `.env.local`
- [ ] Generate encryption key: `openssl rand -base64 32`
- [ ] Verify products enabled with curl:
  ```bash
  curl -s -X POST https://sandbox.plaid.com/link/token/create \
    -H 'Content-Type: application/json' \
    -d "{
      \"client_id\": \"69e397ba200265000d4ebd6c\",
      \"secret\": \"YOUR_SECRET\",
      \"client_name\": \"LedgerLens\",
      \"user\": {\"client_user_id\": \"test-1\"},
      \"products\": [\"transactions\"],
      \"optional_products\": [\"liabilities\", \"balance\"],
      \"country_codes\": [\"US\"],
      \"language\": \"en\"
    }" | jq
  ```
  Expected: `{"link_token": "link-sandbox-...", ...}`

### Phase 2: API Smoke Test (10 min)

- [ ] Start dev server: `npm run dev`
- [ ] Test link token creation:
  ```bash
  curl -X POST http://localhost:3000/api/plaid/link-token \
    -H 'Cookie: <session>' \
    -H 'Content-Type: application/json'
  ```
- [ ] Verify returns `{"link_token": "..."}`

### Phase 3: Bypass Link Test (10 min)

- [ ] Create test Item programmatically:
  ```bash
  curl -X POST https://sandbox.plaid.com/sandbox/public_token/create \
    -H 'Content-Type: application/json' \
    -d '{
      "client_id": "69e397ba200265000d4ebd6c",
      "secret": "YOUR_SECRET",
      "institution_id": "ins_109508",
      "initial_products": ["transactions", "liabilities"],
      "options": {
        "override_username": "user_transactions_dynamic"
      }
    }' | jq -r '.public_token'
  ```
- [ ] Exchange public token:
  ```bash
  curl -X POST http://localhost:3000/api/plaid/exchange \
    -H 'Cookie: <session>' \
    -H 'Content-Type: application/json' \
    -d '{"public_token": "PUBLIC_TOKEN_HERE", "institution_id": "ins_109508"}'
  ```
- [ ] Verify database shows encrypted token:
  ```bash
  neonctl sql --project-id <your-project> \
    "SELECT item_id, left(access_token_enc, 20) || '...' AS token FROM plaid_items"
  ```

### Phase 4: Full Link Flow (15 min)

- [ ] Navigate to: `http://localhost:3000/workspace/plaid`
- [ ] Click "Connect Bank Account"
- [ ] Select "First Platypus Bank" (or any)
- [ ] Login: `user_good` / `pass_good`
- [ ] MFA (if prompted): `1234`
- [ ] Verify accounts appear in UI
- [ ] Click "Sync Transactions"
- [ ] Verify transactions load

### Phase 5: Webhook Test (10 min)

- [ ] Start ngrok: `ngrok http 3000`
- [ ] Copy ngrok URL
- [ ] Update webhook in dashboard: `https://abc123.ngrok.io/api/plaid/webhook`
- [ ] Fire test webhook:
  ```bash
  curl -X POST https://sandbox.plaid.com/sandbox/item/fire_webhook \
    -H 'Content-Type: application/json' \
    -d '{
      "client_id": "69e397ba200265000d4ebd6c",
      "secret": "YOUR_SECRET",
      "access_token": "ACCESS_TOKEN_FROM_DB",
      "webhook_code": "SYNC_UPDATES_AVAILABLE"
    }'
  ```
- [ ] Check server logs for webhook receipt
- [ ] Verify webhook logged in dashboard: **Developers → Logs**

### Phase 6: Error Handling (10 min)

- [ ] Force login required:
  ```bash
  curl -X POST https://sandbox.plaid.com/sandbox/item/reset_login \
    -H 'Content-Type: application/json' \
    -d '{
      "client_id": "69e397ba200265000d4ebd6c",
      "secret": "YOUR_SECRET",
      "access_token": "ACCESS_TOKEN_FROM_DB"
    }'
  ```
- [ ] Verify item status changed to `login_required` in DB
- [ ] Click "Re-authenticate" in UI
- [ ] Verify update mode Link opens
- [ ] Complete re-auth flow
- [ ] Verify status returns to `good`

### Phase 7: Integration Tests (Optional)

- [ ] Liabilities → Calendar: Fetch liabilities, verify due dates in calendar
- [ ] Transactions → Ledger: Import transactions, verify in ledger with `[plaid]` tag
- [ ] Custom Sandbox Users: Load persona from GitHub repo

## 🚀 Feature Implementation Roadmap

### Week 1: Core Testing (Current)
- [x] Dashboard configuration
- [ ] Environment setup
- [ ] API smoke tests
- [ ] Full Link flow verification
- [ ] Webhook testing

### Week 2: Liabilities Integration
- [ ] Create `GET /api/plaid/liabilities` endpoint
- [ ] Map liabilities → calendar items
- [ ] Auto-create payment due dates
- [ ] Show in calendar UI with Plaid badge

### Week 3: Transaction Import
- [ ] Build transaction → ledger mapper
- [ ] Add import review UI
- [ ] Handle deduplication
- [ ] Tag with `[plaid]`
- [ ] Show import history

### Week 4: Production Prep
- [ ] Request Production access
- [ ] Test with ONE real account (Trial plan: 10 Items max)
- [ ] Monitor for 48 hours
- [ ] Add error alerting
- [ ] Document runbook for ITEM_LOGIN_REQUIRED

## 📊 Monitoring Dashboard

### Plaid Dashboard
- **Logs**: https://dashboard.plaid.com/developers/logs
- **Webhooks**: https://dashboard.plaid.com/developers/webhooks
- **Items**: Track via API (no dashboard UI)
- **API Usage**: Dashboard → Usage

### Your App Monitoring
- Database query: `SELECT status, COUNT(*) FROM plaid_items GROUP BY status`
- Webhook logs: `SELECT COUNT(*) FROM webhook_logs WHERE processed_at > NOW() - INTERVAL '24 hours'`
- Failed syncs: Items with `last_synced_at > 24 hours ago AND status = 'good'`

## 🆘 Common Issues & Solutions

| Issue | Cause | Fix |
|-------|-------|-----|
| `PRODUCTS_NOT_SUPPORTED` | Products not enabled | Wait 5 min, check dashboard products page |
| `INVALID_API_KEYS` | Wrong secret or env mismatch | Verify `PLAID_SECRET` matches `PLAID_ENV` |
| `INVALID_FIELD` (use_case) | Link Customization not set | Already done ✅ |
| `ITEM_LOGIN_REQUIRED` | User changed password | Generate update mode link token |
| Webhook not received | URL unreachable | Use ngrok for local, verify HTTPS in prod |
| Decrypt fails after restart | Wrong encryption key | Back up `PLAID_TOKEN_ENCRYPTION_KEY` |

## 📚 Resources

- **Plaid Quickstart**: https://github.com/plaid/quickstart
- **Custom Sandbox Users**: https://github.com/plaid/sandbox-custom-users
- **API Docs**: https://plaid.com/docs/api/
- **Error Codes**: https://plaid.com/docs/errors/
- **Dashboard Logs**: https://dashboard.plaid.com/developers/logs

## ✅ Success Criteria

You're ready for production when:
1. ✅ All Phase 1-6 tests pass
2. ✅ Webhook handler verified
3. ✅ Encryption/decryption works after server restart
4. ✅ ITEM_LOGIN_REQUIRED flow tested
5. ✅ Transaction sync works with cursor
6. ✅ Liabilities create calendar items
7. ✅ ONE real account tested in Trial plan
8. ✅ Monitoring dashboard shows healthy Items

---

**Current Status**: Dashboard configured ✅ | Backend code exists ✅ | Testing phase 🔄
**Next Step**: Add Sandbox secret to `.env.local` → Run Phase 1 tests
