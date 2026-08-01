# 🚀 LedgerLens Setup - Complete Instructions

## ✅ What's Been Created

All the code is ready! Here's what was added:

### Backend (Express API)
- ✅ `server/lib/plaid-client.ts` - Plaid SDK client
- ✅ `server/lib/encryption.ts` - Token encryption/decryption
- ✅ `server/routes/plaid.ts` - All Plaid API endpoints
- ✅ `server/index.ts` - Updated to mount Plaid routes

### Frontend (Next.js)
- ✅ `src/app/api/documents/upload/route.ts` - Document upload endpoint
- ✅ `src/components/PlaidLinkButton.tsx` - Plaid Link integration
- ✅ `src/app/workspace/plaid/page.tsx` - Ready for PlaidLinkButton

### Database
- ✅ `migrations/002_add_plaid_tables.sql` - Database schema

### Dependencies
- ✅ `plaid` - Installed
- ✅ `react-plaid-link` - Installed

---

## 🔧 Step 1: Environment Setup (5 minutes)

### Create `.env.local` file

```bash
cd /Users/jarrel/Documents/Jarrel-knowleedge-HUB/platform/apps/ledgerlens
touch .env.local
```

### Add these variables to `.env.local`:

```bash
# ============================================
# PLAID CONFIGURATION
# ============================================

# IMPORTANT: Rotate your Sandbox secret first!
# Go to: https://dashboard.plaid.com/developers/keys
# Click "Rotate" next to Sandbox secret

PLAID_CLIENT_ID=69e397ba200265000d4ebd6c
PLAID_SECRET=<PASTE_NEW_ROTATED_SECRET_HERE>
PLAID_ENV=sandbox
PLAID_API_VERSION=2020-09-14
PLAID_PRODUCTS=auth,transactions,identity,balance,liabilities
PLAID_COUNTRY_CODES=US
PLAID_REDIRECT_URI=http://localhost:3000/plaid/oauth
PLAID_WEBHOOK_URL=https://YOUR_NGROK_URL.ngrok.io/api/plaid/webhook

# Generate encryption key
PLAID_TOKEN_ENCRYPTION_KEY=<RUN_COMMAND_BELOW>

# ============================================
# EXISTING VARIABLES (keep these)
# ============================================
DATABASE_URL=<your_neon_url>
AUTH_SECRET=<your_secret>
NEXTAUTH_URL=http://localhost:3000
OKTA_CLIENT_ID=<your_okta_id>
OKTA_CLIENT_SECRET=<your_okta_secret>
OKTA_ISSUER=<your_okta_issuer>
```

### Generate encryption key:

```bash
openssl rand -base64 32
```

Copy the output and paste it into `PLAID_TOKEN_ENCRYPTION_KEY`.

---

## 🔐 Step 2: Rotate Plaid Secret (2 minutes)

⚠️ **CRITICAL**: Your current secret is exposed and must be rotated!

1. Go to: https://dashboard.plaid.com/developers/keys
2. Click **"Rotate"** button next to Sandbox secret
3. Copy the **NEW** secret
4. Paste it into `PLAID_SECRET` in `.env.local`

---

## 🌐 Step 3: Setup ngrok for Webhooks (3 minutes)

```bash
# Install ngrok (if not installed)
brew install ngrok/ngrok/ngrok
# or
npm install -g ngrok

# Start tunnel
ngrok http 3000
```

You'll see output like:
```
Forwarding  https://abc123.ngrok.io -> http://localhost:3000
```

**Copy the HTTPS URL** (e.g., `https://abc123.ngrok.io`)

Then update:
1. **In `.env.local`**:
   ```bash
   PLAID_WEBHOOK_URL=https://abc123.ngrok.io/api/plaid/webhook
   ```

2. **In Plaid Dashboard**:
   - Go to: https://dashboard.plaid.com/developers/webhooks
   - Edit your webhook
   - Update endpoint to: `https://abc123.ngrok.io/api/plaid/webhook`
   - Save

---

## 🗄️ Step 4: Run Database Migration (2 minutes)

```bash
# Connect to your Neon database
psql $DATABASE_URL -f migrations/002_add_plaid_tables.sql

# Or via Neon dashboard:
# 1. Go to https://console.neon.tech
# 2. Open SQL Editor
# 3. Copy contents of migrations/002_add_plaid_tables.sql
# 4. Paste and execute
```

Verify tables were created:
```sql
SELECT table_name FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name LIKE 'plaid%';
```

Should show:
- `plaid_items`
- `plaid_accounts`
- `plaid_transactions`
- `plaid_webhook_logs`

---

## 🎯 Step 5: Update Plaid Page (1 minute)

The Plaid page needs to import the PlaidLinkButton component.

Edit: `src/app/workspace/plaid/page.tsx`

Add this import at the top:
```typescript
import { PlaidLinkButton } from '@/components/PlaidLinkButton';
```

Replace the two button elements with:
```tsx
<PlaidLinkButton />
```

---

## 🚀 Step 6: Start the Servers (2 minutes)

### Terminal 1: Start Backend API
```bash
cd /Users/jarrel/Documents/Jarrel-knowleedge-HUB/platform/apps/ledgerlens
npm run dev:api
# or
node server/index.ts
```

Should see:
```
LedgerLens API listening on http://localhost:3002
```

### Terminal 2: Start Next.js Frontend
```bash
cd /Users/jarrel/Documents/Jarrel-knowleedge-HUB/platform/apps/ledgerlens
npm run dev
```

Should see:
```
Ready on http://localhost:3000
```

### Terminal 3: Keep ngrok running
```bash
ngrok http 3000
```

---

## 🧪 Step 7: Test Everything (5 minutes)

### Test 1: Document Upload
1. Visit: http://localhost:3000/workspace/documents
2. Click "Upload Documents"
3. Select a PDF or image file
4. Should see upload success

### Test 2: Plaid Link
1. Visit: http://localhost:3000/workspace/plaid
2. Click "Connect Bank Account"
3. Link should open in modal
4. Select any institution
5. Login with:
   - Username: `user_good`
   - Password: `pass_good`
   - MFA (if prompted): `1234`
6. Should see success message
7. Page should reload showing connected account

### Test 3: Database Verification
```sql
-- Check item was created
SELECT * FROM plaid_items;

-- Should see 1 row with:
-- - person_id (your user ID)
-- - item_id (from Plaid)
-- - access_token_encrypted (long encrypted string)
-- - institution_name
-- - status = 'active'
```

### Test 4: Webhook
```bash
# Send test webhook
curl -X POST http://localhost:3000/api/plaid/webhook \
  -H "Content-Type: application/json" \
  -d '{
    "webhook_type": "TRANSACTIONS",
    "webhook_code": "SYNC_UPDATES_AVAILABLE",
    "item_id": "test_123"
  }'

# Check it was logged
psql $DATABASE_URL -c "SELECT * FROM plaid_webhook_logs ORDER BY processed_at DESC LIMIT 1;"
```

---

## 📋 Troubleshooting

### Error: "PLAID_SECRET is not set"
**Solution**: 
1. Verify `.env.local` exists in project root
2. Verify no extra spaces in `PLAID_SECRET=...`
3. Restart dev server

### Error: "Upload failed"
**Solution**:
1. Check `uploads/` directory has write permissions
2. Verify session is active (user signed in)
3. Check browser console for errors

### Error: "Webhook delivery failed"
**Solution**:
1. Verify ngrok is running
2. Copy the HTTPS URL (not HTTP)
3. Update webhook in Plaid Dashboard
4. Update `PLAID_WEBHOOK_URL` in `.env.local`
5. Restart server

### Link button shows "Loading..." forever
**Solution**:
1. Check browser console for errors
2. Verify `/api/plaid/link-token` endpoint is reachable
3. Check network tab for 401/500 errors
4. Verify products are enabled in Plaid Dashboard

### Error: "INVALID_API_KEYS"
**Solution**: You're using the old exposed secret
1. Go to Plaid Dashboard → Developers → Keys
2. Click "Rotate" next to Sandbox secret
3. Update `PLAID_SECRET` with NEW value
4. Restart server

---

## ✅ Success Checklist

- [ ] `.env.local` created with all variables
- [ ] Plaid secret rotated (new one in .env.local)
- [ ] Encryption key generated and added
- [ ] ngrok running with HTTPS URL
- [ ] Webhook URL updated in Plaid Dashboard
- [ ] Webhook URL updated in `.env.local`
- [ ] Database migration executed
- [ ] All 4 Plaid tables exist
- [ ] Backend server running on :3002
- [ ] Frontend server running on :3000
- [ ] PlaidLinkButton imported in plaid page
- [ ] Can upload documents
- [ ] Can connect bank account with Link
- [ ] Item appears in `plaid_items` table
- [ ] Access token is encrypted
- [ ] Webhook endpoint receives test requests

---

## 🎯 Next Steps After Testing

### 1. Build Transaction Sync
```typescript
// Add to server/routes/plaid.ts
router.post('/sync-transactions/:itemId', async (req, res) => {
  // Use /transactions/sync endpoint
  // Store cursor for pagination
  // Save transactions to plaid_transactions table
});
```

### 2. Display Connected Accounts
Update `src/app/workspace/plaid/page.tsx` to:
- Fetch linked accounts: `GET /api/plaid/accounts`
- Show account list with balances
- Add "Remove" button for each account

### 3. Add Liabilities Integration
- Call `/liabilities/get` endpoint
- Map due dates to calendar
- Set up payment reminders

### 4. Production Prep
- Apply for Production access in Plaid Dashboard
- Switch `PLAID_ENV=production`
- Update webhook to production domain
- Use production secret
- Test with real bank account

---

## 📊 What Each File Does

| File | Purpose |
|------|---------|
| `server/lib/plaid-client.ts` | Initializes Plaid SDK |
| `server/lib/encryption.ts` | Encrypts/decrypts access tokens |
| `server/routes/plaid.ts` | All Plaid API endpoints |
| `src/components/PlaidLinkButton.tsx` | Link UI integration |
| `src/app/api/documents/upload/route.ts` | Handles file uploads |
| `migrations/002_add_plaid_tables.sql` | Database schema |

---

## 🔗 Useful Links

- **Plaid Dashboard**: https://dashboard.plaid.com
- **Plaid API Logs**: https://dashboard.plaid.com/developers/logs
- **Plaid Docs**: https://plaid.com/docs/
- **Sandbox Test Credentials**: https://plaid.com/docs/sandbox/test-credentials/
- **Webhook Guide**: https://plaid.com/docs/api/webhooks/

---

## ⏱️ Total Setup Time

- Step 1 (Environment): 5 min
- Step 2 (Rotate secret): 2 min
- Step 3 (ngrok): 3 min
- Step 4 (Database): 2 min
- Step 5 (Update page): 1 min
- Step 6 (Start servers): 2 min
- Step 7 (Testing): 5 min

**Total: ~20 minutes** ⚡

---

**Status**: 🎯 Ready to setup  
**Created**: August 1, 2026  
**Last Updated**: August 1, 2026
