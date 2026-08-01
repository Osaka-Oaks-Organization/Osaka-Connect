# 🚀 Plaid Integration - Quick Start Guide

## ✅ Status: Integration Complete

All API routes, client modules, and React components are implemented and ready to use.

## Your Plaid Dashboard Config

```bash
Team: Osaka Oaks
Environment: Sandbox
Client ID: 69e397ba200265000d4ebd6c
API Version: 2020-09-14
```

### Enabled Products
✅ Assets, Auth, Balance, Enrich, Identity, Income, Investments, Liabilities, Payment Initiation, Statements, Transactions

### Test Credentials
- Username: `user_good`
- Password: `pass_good`
- MFA: `user_good` with `mfa_device`

## Step 1: Environment Setup (5 minutes)

### 1.1 Copy .env Template
```bash
cd /Users/jarrel/Documents/Jarrel-knowleedge-HUB/CODE/osaka-oaks-platform/platform/apps/ledgerlens
cp .env.example .env
```

### 1.2 Fill Required Variables

Edit `.env`:

```bash
# From Plaid Dashboard → Developers → Keys
PLAID_CLIENT_ID=69e397ba200265000d4ebd6c
PLAID_SECRET=<paste secret from dashboard>

# Already configured
PLAID_ENV=sandbox
PLAID_API_VERSION=2020-09-14
PLAID_PRODUCTS=auth,transactions,identity
PLAID_COUNTRY_CODES=US

# Generate encryption key
PLAID_TOKEN_ENCRYPTION_KEY=$(openssl rand -base64 32)

# For local development
PLAID_REDIRECT_URI=http://localhost:3000/plaid/oauth
PLAID_WEBHOOK_URL=<ngrok URL from step 2>
```

## Step 2: Webhook Setup (3 minutes)

### 2.1 Start ngrok
```bash
ngrok http 3000
```

Copy the HTTPS URL (e.g., `https://abc123.ngrok.io`)

### 2.2 Update .env
```bash
PLAID_WEBHOOK_URL=https://abc123.ngrok.io/api/plaid/webhook
```

### 2.3 Register in Plaid Dashboard
1. Go to: **Developers → Webhooks**
2. Click **Add webhook**
3. Paste: `https://abc123.ngrok.io/api/plaid/webhook`
4. Save

## Step 3: Dashboard Configuration (2 minutes)

### 3.1 Add Redirect URI
1. Go to: **Developers → API → Allowed redirect URIs**
2. Add: `http://localhost:3000/plaid/oauth`
3. Add: `https://yourdomain.com/plaid/oauth` (for production)
4. Save

## Step 4: Database Migration (1 minute)

```bash
# If not already run
npm run db:generate
npm run db:migrate
```

This creates the `plaid_items` table for storing linked accounts.

## Step 5: Test the Integration (10 minutes)

### 5.1 Start Dev Server
```bash
npm run dev
```

Visit: `http://localhost:3000`

### 5.2 Navigate to Plaid Page
Go to: `http://localhost:3000/workspace/plaid`

### 5.3 Click "Connect Bank Account"
The Plaid Link modal should open.

### 5.4 Select Institution
Choose any bank (e.g., "Chase", "Bank of America")

### 5.5 Login with Test Credentials
- Username: `user_good`
- Password: `pass_good`

### 5.6 Verify Success
You should see:
- ✅ Account linked message
- ✅ Account balances displayed
- ✅ Transactions list (if available)

## API Endpoints Reference

All routes are implemented at `/api/plaid/*`:

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/link-token` | POST | Create Link token for Plaid Link modal |
| `/exchange` | POST | Exchange public_token for access_token |
| `/accounts` | GET | Fetch all linked accounts with balances |
| `/transactions/sync` | POST | Sync transactions for an item |
| `/identity` | GET | Get account holder identity info |
| `/items` | GET | List all linked items for user |
| `/items/:itemId` | DELETE | Remove linked item |
| `/webhook` | POST | Receive Plaid webhooks |

## React Components

### PlaidLinkButton
Location: `src/components/plaid-link-button.tsx`

Usage:
```tsx
import { PlaidLinkButton } from '@/components/plaid-link-button';

<PlaidLinkButton 
  onSuccess={() => {
    console.log('Account linked!');
    // Refresh data
  }}
  onExit={(err) => {
    if (err) console.error('Link error:', err);
  }}
/>
```

### Plaid Workspace Page
Location: `src/app/workspace/plaid/page.tsx`

Full-featured page with:
- Link button
- Account list
- Balance display
- Transaction sync
- Item management

## Testing Different Scenarios

### Test MFA Flow
1. Use institution with MFA
2. Username: `user_good`
3. Device: `mfa_device`

### Test Error State
1. Username: `user_custom`
2. Config JSON to trigger specific errors

### Test OAuth Bank
1. Select institution with OAuth
2. Should redirect to `/plaid/oauth`
3. Re-initialize Link with stored token

## Webhook Testing

### Fire Test Webhook
```bash
curl -X POST https://sandbox.plaid.com/sandbox/item/fire_webhook \
  -H 'Content-Type: application/json' \
  -d '{
    "client_id": "69e397ba200265000d4ebd6c",
    "secret": "YOUR_SECRET",
    "access_token": "access-sandbox-xxx",
    "webhook_code": "SYNC_UPDATES_AVAILABLE"
  }'
```

### Check Webhook Logs
Watch terminal for:
```
[plaid webhook] { webhook_type: 'TRANSACTIONS', webhook_code: 'SYNC_UPDATES_AVAILABLE', item_id: 'xxx' }
```

## Debugging

### Check Plaid Dashboard Logs
**Developers → Logs** shows every API call in real-time.

Look for:
- Request/response bodies
- Error codes
- Timestamps

### Common Issues

#### 1. "Invalid credentials"
- Double-check `PLAID_SECRET` is correct
- Verify `PLAID_CLIENT_ID` matches dashboard

#### 2. "Redirect URI mismatch"
- Add exact URI to dashboard
- Check for trailing slashes
- Verify http vs https

#### 3. "Webhook signature invalid"
- Ensure webhook URL is accessible
- Check ngrok is running
- Verify signature verification logic

#### 4. "Item not found"
- Ensure database migration ran
- Check `plaid_items` table exists
- Verify user is authenticated

## Integration with LedgerLens

### Import Transactions
After syncing, transactions are available at `/api/plaid/transactions/sync`.

To add to ledger:
```typescript
const { added } = await fetch('/api/plaid/transactions/sync', {
  method: 'POST',
  body: JSON.stringify({ item_id }),
}).then(r => r.json());

// Convert to ledger format
for (const txn of added) {
  addLine({
    label: txn.merchant_name || txn.name,
    amount: txn.amount,
    flow: txn.amount > 0 ? 'expense' : 'income',
    date: txn.date,
    tags: ['plaid', 'auto-import', txn.category?.[0]],
    sourceId: `plaid:${txn.transaction_id}`,
  });
}
```

### Link Credit Cards to Debt
```typescript
const { items } = await fetch('/api/plaid/accounts').then(r => r.json());

for (const item of items) {
  for (const account of item.accounts) {
    if (account.type === 'credit') {
      upsertDebt({
        name: account.name,
        balance: account.balances.current,
        // APR from liabilities endpoint if available
      });
    }
  }
}
```

## Production Checklist

Before deploying to production:

- [ ] Request production access in Plaid dashboard
- [ ] Update `PLAID_ENV=production`
- [ ] Use production secrets (not sandbox)
- [ ] Register production webhook URL
- [ ] Add production redirect URI
- [ ] Rotate `PLAID_TOKEN_ENCRYPTION_KEY`
- [ ] Enable SSL/TLS for all endpoints
- [ ] Set up monitoring for webhook failures
- [ ] Implement retry logic for failed syncs
- [ ] Add user consent flow per regulation

## Sandbox Personas

Quick test with realistic data:

1. Go to: **Developers → Sandbox** in dashboard
2. Click **"Launch Link"** on any persona:
   - Dynamic transactions
   - Bank Income
   - Earned wage access
   - Joint account
   - Credit profiles (poor/good/excellent)

This skips manual institution selection.

## Support Resources

- **Dashboard Logs**: Real-time API call inspection
- **Error Reference**: https://plaid.com/docs/errors/
- **API Docs**: https://plaid.com/docs/api/
- **Sandbox Guide**: https://plaid.com/docs/sandbox/

## File Locations

```
src/
├── lib/plaid/
│   ├── client.ts          # Singleton Plaid API client
│   ├── config.ts          # Environment config helpers
│   ├── crypto.ts          # Access token encryption
│   ├── errors.ts          # Error handling + retry logic
│   ├── session.ts         # User session helpers
│   ├── store.ts           # Database operations
│   └── webhook.ts         # Webhook verification
├── app/api/plaid/
│   ├── link-token/        # Create Link tokens
│   ├── exchange/          # Exchange public tokens
│   ├── accounts/          # Fetch account balances
│   ├── transactions/      # Sync transactions
│   ├── identity/          # Get identity data
│   ├── items/             # Manage linked items
│   └── webhook/           # Receive webhooks
├── app/workspace/plaid/   # Full Plaid UI page
└── components/
    └── plaid-link-button.tsx  # Reusable Link button
```

## Next Steps

1. **Fill `.env`** with your Plaid credentials
2. **Start ngrok** and register webhook
3. **Run dev server** and test linking
4. **Integrate** transaction sync into ledger
5. **Deploy** to staging for team testing

---

**Status**: ✅ **Ready to Test**
**Time to First Link**: ~5 minutes
**Documentation**: Complete
**Support**: Plaid dashboard logs
