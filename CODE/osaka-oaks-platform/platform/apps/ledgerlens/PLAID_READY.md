# 🏦 Plaid Integration - READY TO TEST

## ✅ What's Already Built (No Action Needed)

### API Routes (8 endpoints)
- ✅ `POST /api/plaid/link-token` - Create Link token
- ✅ `POST /api/plaid/exchange` - Exchange public token
- ✅ `GET /api/plaid/accounts` - Fetch balances
- ✅ `POST /api/plaid/transactions/sync` - Sync transactions
- ✅ `GET /api/plaid/identity` - Get identity
- ✅ `GET /api/plaid/items` - List linked items
- ✅ `DELETE /api/plaid/items/:id` - Remove item
- ✅ `POST /api/plaid/webhook` - Receive webhooks

### Client Libraries
- ✅ `lib/plaid/client.ts` - Initialized Plaid API client
- ✅ `lib/plaid/config.ts` - Environment configuration
- ✅ `lib/plaid/crypto.ts` - Token encryption/decryption
- ✅ `lib/plaid/errors.ts` - Error handling + retry logic
- ✅ `lib/plaid/store.ts` - Database operations
- ✅ `lib/plaid/webhook.ts` - Webhook signature verification

### React Components
- ✅ `components/plaid-link-button.tsx` - Reusable Link button
- ✅ `app/workspace/plaid/page.tsx` - Full Plaid UI page

### Dependencies
- ✅ `plaid@45.0.0` - Official Node.js SDK
- ✅ `react-plaid-link@5.0.0` - React Link component

### Environment Template
- ✅ `.env.example` - All Plaid variables documented

## ⚙️ Configuration Required (5 Minutes)

### 1. Add Plaid Credentials to .env

```bash
# Copy template
cp .env.example .env

# Edit and add these 2 values:
PLAID_CLIENT_ID=69e397ba200265000d4ebd6c
PLAID_SECRET=<get from Developers → Keys in dashboard>
```

### 2. Generate Encryption Key

```bash
# Run this command
openssl rand -base64 32

# Add output to .env:
PLAID_TOKEN_ENCRYPTION_KEY=<paste output here>
```

### 3. Start ngrok for Webhooks

```bash
# In a separate terminal
ngrok http 3000

# Copy the HTTPS URL (e.g., https://abc123.ngrok.io)
# Add to .env:
PLAID_WEBHOOK_URL=https://abc123.ngrok.io/api/plaid/webhook
```

### 4. Configure Plaid Dashboard

**Go to**: https://dashboard.plaid.com

#### Add Redirect URI
1. Navigate: **Developers → API → Allowed redirect URIs**
2. Click **Add**
3. Enter: `http://localhost:3000/plaid/oauth`
4. Click **Save**

#### Register Webhook
1. Navigate: **Developers → Webhooks**
2. Click **Add webhook**
3. Enter: `https://abc123.ngrok.io/api/plaid/webhook`
4. Click **Save**

### 5. Run Database Migration (If Not Done)

```bash
npm run db:migrate
```

This creates the `plaid_items` table.

## 🧪 Test It (2 Minutes)

### Start Dev Server
```bash
npm run dev
```

### Open Plaid Page
Visit: http://localhost:3000/workspace/plaid

### Click "Connect Bank Account"
Plaid Link modal opens

### Login with Test Credentials
- Institution: Pick any (e.g., "Chase")
- Username: `user_good`
- Password: `pass_good`

### Verify Success
You should see:
- ✅ "Account linked successfully"
- ✅ Account balances displayed
- ✅ List of linked accounts

## 📊 What Happens Behind the Scenes

```
User clicks "Connect Bank Account"
  ↓
Frontend calls POST /api/plaid/link-token
  ↓
Link token created with your client ID
  ↓
Plaid Link modal opens with institutions
  ↓
User selects bank and logs in (sandbox)
  ↓
Plaid returns public_token to frontend
  ↓
Frontend calls POST /api/plaid/exchange
  ↓
Backend exchanges for permanent access_token
  ↓
Access token encrypted and saved to database
  ↓
Backend calls GET /api/plaid/accounts
  ↓
Account balances fetched and displayed
  ↓
✅ Done! Bank connected.
```

## 🔄 Transaction Sync Flow

Once an account is linked:

```
User clicks "Sync Transactions"
  ↓
Frontend calls POST /api/plaid/transactions/sync
  ↓
Backend decrypts access_token from database
  ↓
Calls Plaid /transactions/sync API
  ↓
Returns added, modified, removed transactions
  ↓
Frontend maps to ledger format:
  - label: merchant name
  - amount: transaction amount
  - flow: income/expense
  - tags: ['plaid', category]
  ↓
Calls addLine() to import into ledger
  ↓
✅ Transactions appear in /workspace
```

## 📝 Integration Points

### Add to Dashboard
In `src/app/dashboard/page.tsx`:

```tsx
import { PlaidLinkButton } from '@/components/plaid-link-button';

<PlaidLinkButton onSuccess={() => refetchData()} />
```

### Auto-Import Transactions
In `src/app/workspace/plaid/page.tsx` (already implemented):

```typescript
const syncTransactions = async (itemId: string) => {
  const { added } = await fetch('/api/plaid/transactions/sync', {
    method: 'POST',
    body: JSON.stringify({ item_id: itemId }),
  }).then(r => r.json());

  // Import to ledger
  for (const txn of added) {
    addLine({
      label: txn.merchant_name || txn.name,
      amount: Math.abs(txn.amount),
      flow: txn.amount > 0 ? 'expense' : 'income',
      date: txn.date,
      tags: ['plaid', 'imported', txn.category?.[0]],
    });
  }
};
```

### Link Credit Cards to Debt Store
```typescript
// Get all accounts
const { items } = await fetch('/api/plaid/accounts').then(r => r.json());

// Find credit cards
const creditCards = items.flatMap(item => 
  item.accounts.filter(acc => acc.type === 'credit')
);

// Add to debt store
for (const card of creditCards) {
  upsertDebt({
    name: card.name,
    balance: card.balances.current,
    // Get APR from /liabilities endpoint if needed
  });
}
```

## 🐛 Debugging

### Check Dashboard Logs
**Developers → Logs** shows real-time API calls:
- Request body
- Response body
- Error codes
- Timestamps

### Common Issues & Fixes

| Issue | Cause | Fix |
|-------|-------|-----|
| "Invalid credentials" | Wrong secret | Double-check `PLAID_SECRET` |
| "Redirect URI mismatch" | Not registered | Add to dashboard |
| "Webhook failed" | ngrok not running | Restart ngrok |
| "Item not found" | Not in database | Check migrations ran |
| "Unauthorized" | No session | Verify user logged in |

### Console Logging
All API routes log errors:
```typescript
console.error('[plaid link-token]', err);
```

Watch terminal for errors during testing.

## 🚀 Production Deployment

Before going live:

1. **Request Production Access**
   - Dashboard → Get production access
   - Wait for approval (1-2 business days)

2. **Update Environment**
   ```bash
   PLAID_ENV=production
   PLAID_SECRET=<production secret>
   ```

3. **Register Production URLs**
   - Webhook: `https://yourdomain.com/api/plaid/webhook`
   - Redirect: `https://yourdomain.com/plaid/oauth`

4. **Security Checklist**
   - [ ] Rotate encryption key
   - [ ] Enable HTTPS only
   - [ ] Add rate limiting
   - [ ] Monitor webhook failures
   - [ ] Implement consent flow
   - [ ] Add user notification for re-auth

## 📚 Documentation

- **Quick Start**: `PLAID_QUICKSTART.md` (detailed steps)
- **API Reference**: `PLAID_INTEGRATION_COMPLETE.md` (all routes)
- **Plaid Docs**: https://plaid.com/docs/

## 🎯 Success Metrics

You'll know it's working when:

1. ✅ Link button opens Plaid modal
2. ✅ Test login succeeds
3. ✅ Account appears in list
4. ✅ Balances display correctly
5. ✅ Transactions sync without errors
6. ✅ Webhooks arrive (check terminal)
7. ✅ Imported transactions appear in ledger

## 🔐 Security Notes

- ✅ Access tokens encrypted at rest
- ✅ Never sent to frontend
- ✅ User-scoped queries
- ✅ Webhook signature verification
- ✅ Error handling prevents leaks

## ⏱️ Time Estimate

- Configuration: **5 minutes**
- First test link: **2 minutes**
- Verify transactions: **3 minutes**
- **Total: 10 minutes to working integration**

---

## Next Steps

```bash
# 1. Add credentials
nano .env  # Add PLAID_SECRET

# 2. Generate key
echo "PLAID_TOKEN_ENCRYPTION_KEY=$(openssl rand -base64 32)" >> .env

# 3. Start ngrok
ngrok http 3000  # Keep running

# 4. Configure dashboard
# - Add redirect URI
# - Register webhook

# 5. Test
npm run dev
open http://localhost:3000/workspace/plaid
```

**Ready to link your first account!** 🎉
