# 🚀 Plaid Quick Start - 15 Minutes to First Link

## Prerequisites

- ✅ Dashboard configured (Link Customization, redirect URI, webhook)
- ✅ Products enabled (Transactions, Liabilities, Balance)
- ✅ Neon database running

## Step 1: Get Your Secret (2 min)

1. Go to: https://dashboard.plaid.com/developers/keys
2. Find **Sandbox** section
3. Click "Reveal" next to secret
4. Copy the secret (starts with a long random string)

## Step 2: Configure Environment (3 min)

Create `.env.local` in the project root:

```bash
# Plaid Sandbox
PLAID_CLIENT_ID=69e397ba200265000d4ebd6c
PLAID_SECRET=<PASTE_YOUR_SECRET_HERE>
PLAID_ENV=sandbox
PLAID_API_VERSION=2020-09-14
PLAID_PRODUCTS=auth,transactions,identity,balance,liabilities
PLAID_COUNTRY_CODES=US
PLAID_REDIRECT_URI=http://localhost:3000/plaid/oauth
PLAID_WEBHOOK_URL=http://localhost:3000/api/plaid/webhook

# Generate this: openssl rand -base64 32
PLAID_TOKEN_ENCRYPTION_KEY=<RUN_OPENSSL_COMMAND>

# Your existing vars
DATABASE_URL=<your_neon_url>
AUTH_SECRET=<your_auth_secret>
NEXTAUTH_URL=http://localhost:3000
```

Generate encryption key:
```bash
openssl rand -base64 32
# Copy output and paste as PLAID_TOKEN_ENCRYPTION_KEY
```

## Step 3: Verify Products (1 min)

Test that products are actually enabled:

```bash
export PLAID_CLIENT_ID="69e397ba200265000d4ebd6c"
export PLAID_SECRET="<your secret>"

curl -s -X POST https://sandbox.plaid.com/link/token/create \
  -H 'Content-Type: application/json' \
  -d "{
    \"client_id\": \"$PLAID_CLIENT_ID\",
    \"secret\": \"$PLAID_SECRET\",
    \"client_name\": \"LedgerLens\",
    \"user\": {\"client_user_id\": \"test-1\"},
    \"products\": [\"transactions\"],
    \"optional_products\": [\"liabilities\", \"balance\"],
    \"country_codes\": [\"US\"],
    \"language\": \"en\"
  }" | jq
```

**Expected**: `{"link_token": "link-sandbox-...", "expiration": "..."}`

**If Error**:
- `PRODUCTS_NOT_SUPPORTED` → Wait 5 min, products still provisioning
- `INVALID_API_KEYS` → Check secret matches Sandbox (not Production)
- `INVALID_FIELD` → Link Customization not set (should be done ✅)

## Step 4: Start Dev Server (1 min)

```bash
npm run dev
```

Verify both API and frontend start:
- API: `http://localhost:3002`
- Frontend: `http://localhost:3000`

## Step 5: Test Link Flow (5 min)

### Option A: Full Browser Flow

1. Navigate to: `http://localhost:3000/workspace/plaid`
2. Click **"Connect Bank Account"**
3. Select **"First Platypus Bank"** (or any institution)
4. Login with:
   - Username: `user_good`
   - Password: `pass_good`
5. If prompted for MFA code: `1234`
6. Click **"Continue"**
7. Verify accounts appear in the list

### Option B: Bypass Link (Faster for Testing)

Create Item via API without clicking through Link:

```bash
# 1. Create public token
PUBLIC_TOKEN=$(curl -s -X POST https://sandbox.plaid.com/sandbox/public_token/create \
  -H 'Content-Type: application/json' \
  -d "{
    \"client_id\": \"69e397ba200265000d4ebd6c\",
    \"secret\": \"$PLAID_SECRET\",
    \"institution_id\": \"ins_109508\",
    \"initial_products\": [\"transactions\", \"liabilities\"],
    \"options\": {
      \"override_username\": \"user_transactions_dynamic\"
    }
  }" | jq -r '.public_token')

echo "Public token: $PUBLIC_TOKEN"

# 2. Exchange for access token
curl -X POST http://localhost:3000/api/plaid/exchange \
  -H 'Content-Type: application/json' \
  -H 'Cookie: <your session cookie>' \
  -d "{
    \"public_token\": \"$PUBLIC_TOKEN\",
    \"institution_id\": \"ins_109508\",
    \"institution_name\": \"First Platypus Bank\"
  }" | jq
```

## Step 6: Verify Success (2 min)

### Check Database

```bash
# View items
neonctl sql --project-id <your-project> \
  "SELECT item_id, institution_name, status, 
          left(access_token_enc, 20) || '...' as token_preview 
   FROM plaid_items"

# Should show 1 row with encrypted token
```

### Test API Endpoints

```bash
# Get accounts
curl http://localhost:3000/api/plaid/accounts \
  -H 'Cookie: <session>'

# Sync transactions
curl -X POST http://localhost:3000/api/plaid/transactions/sync \
  -H 'Cookie: <session>' \
  -H 'Content-Type: application/json' \
  -d '{"item_id": "ITEM_ID_FROM_DB"}' | jq
```

### Check Dashboard Logs

1. Go to: https://dashboard.plaid.com/developers/logs
2. Verify you see:
   - `POST /link/token/create` ✅
   - `POST /item/public_token/exchange` ✅
   - `POST /accounts/get` or `/accounts/balance/get` ✅

## Step 7: Test Webhook (1 min - Optional)

Start ngrok in another terminal:

```bash
ngrok http 3000

# Copy the HTTPS URL (e.g., https://abc123.ngrok.io)
```

Update webhook in dashboard:
1. Go to: https://dashboard.plaid.com/developers/webhooks
2. Edit your webhook
3. Change URL to: `https://abc123.ngrok.io/api/plaid/webhook`
4. Save

Fire test webhook:

```bash
curl -X POST https://sandbox.plaid.com/sandbox/item/fire_webhook \
  -H 'Content-Type: application/json' \
  -d "{
    \"client_id\": \"69e397ba200265000d4ebd6c\",
    \"secret\": \"$PLAID_SECRET\",
    \"access_token\": \"<access_token_from_db>\",
    \"webhook_code\": \"SYNC_UPDATES_AVAILABLE\"
  }"
```

Check your server logs - you should see:
```
[plaid webhook] { webhook_type: 'TRANSACTIONS', webhook_code: 'SYNC_UPDATES_AVAILABLE', item_id: '...' }
```

## 🎉 Success!

You now have:
- ✅ Plaid configured in Sandbox
- ✅ Link flow working
- ✅ Access tokens encrypted in database
- ✅ Accounts and transactions fetching
- ✅ Webhook handler receiving events

## 🔄 Next Steps

1. **Test Error Handling**
   ```bash
   # Force ITEM_LOGIN_REQUIRED
   curl -X POST https://sandbox.plaid.com/sandbox/item/reset_login \
     -H 'Content-Type: application/json' \
     -d "{
       \"client_id\": \"69e397ba200265000d4ebd6c\",
       \"secret\": \"$PLAID_SECRET\",
       \"access_token\": \"<access_token>\"
     }"
   
   # Then test re-authentication flow in UI
   ```

2. **Import Transactions to Ledger**
   - Navigate to `/workspace/plaid`
   - Click "Sync Transactions"
   - Build UI to import → ledger with `[plaid]` tags

3. **Calendar Integration**
   - Fetch liabilities with due dates
   - Auto-create calendar items for payments

4. **Production Prep**
   - Request Production access via dashboard
   - Test with ONE real account (Trial: 10 Items max)
   - Monitor for 48 hours

## ⚠️ Troubleshooting

| Issue | Fix |
|-------|-----|
| Link doesn't open | Check browser console for errors, verify link_token is valid |
| "Invalid credentials" in Sandbox | Use `user_good` / `pass_good` exactly |
| Webhook not received | Verify ngrok is running, URL is HTTPS, and registered in dashboard |
| Decrypt error after restart | Check `PLAID_TOKEN_ENCRYPTION_KEY` is set and same as when tokens were encrypted |
| Transaction sync fails | Verify cursor is stored/updated in DB, check logs for error_code |

## 📚 Reference

- **Full Setup**: See `PLAID_IMPLEMENTATION_CHECKLIST.md`
- **Complete Guide**: See `PLAID_COMPLETE_SETUP.md`
- **Dashboard**: https://dashboard.plaid.com
- **Logs**: https://dashboard.plaid.com/developers/logs
- **Docs**: https://plaid.com/docs/

---

**Time to First Link**: ~15 minutes
**Time to Production**: 1-2 weeks (after approval)
