# 🎯 Plaid Setup - Final Checklist & Code Requirements

## ✅ What's Already Complete

### Dashboard Configuration
- ✅ **Client ID**: `69e397ba200265000d4ebd6c`
- ✅ **NEW Rotated Sandbox Secret**: `43b6c3351411fd15ba720390efd272`
- ✅ **Link Customization**: Personal Financial Management selected
- ✅ **Redirect URI**: `http://localhost:3000/plaid/oauth` configured
- ✅ **Webhook**: Configured (needs ngrok for local testing)
- ✅ **Identity Product**: Enabled in Sandbox
- ✅ **Auth Product**: Enabled
- ✅ **Balance Product**: Enabled

### Code Already Created
- ✅ API Routes: `/api/plaid/link-token`, `/api/plaid/exchange`, `/api/plaid/transactions`, `/api/plaid/webhook`
- ✅ Component: `TransactionReviewTable.tsx` with full review interface
- ✅ Setup Documentation: `PLAID_SETUP.md`, `PLAID_CHECKLIST.md`

---

## 🔴 CRITICAL: What Still Needs to Be Done

### 1. Enable Transactions Product (REQUIRED - 2 minutes)

**Why Critical**: Your app cannot fetch bank transactions without this enabled.

**Steps**:
1. Go to: https://dashboard.plaid.com/team/products
2. Scroll down to find **"Transactions"** card
3. Click **"Enable Sandbox"** button
4. Verify it shows "Enabled" badge

---

### 2. Set Up Ngrok for Webhook Testing (5 minutes)

**Why Critical**: Plaid cannot reach `localhost` for webhooks. You need a public URL.

```bash
# Install ngrok globally
npm install -g ngrok

# Start ngrok tunnel (keep this running in a separate terminal)
ngrok http 3000

# Output will show:
# Forwarding  https://abc123-xyz456.ngrok-free.app -> http://localhost:3000
```

**Copy the HTTPS URL** (e.g., `https://abc123-xyz456.ngrok-free.app`)

---

### 3. Update .env.local (2 minutes)

**Edit your `.env.local` file** and update these values:

```env
# Plaid API Credentials (Sandbox)
PLAID_CLIENT_ID=69e397ba200265000d4ebd6c
PLAID_SECRET=43b6c3351411fd15ba720390efd272
PLAID_ENV=sandbox
PLAID_API_VERSION=2020-09-14

# Plaid Configuration
PLAID_PRODUCTS=auth,transactions,identity,balance,accounts,liabilities
PLAID_COUNTRY_CODES=US
PLAID_REDIRECT_URI=http://localhost:3000/plaid/oauth

# ⚠️ UPDATE THIS with your ngrok URL:
PLAID_WEBHOOK_URL=https://YOUR-NGROK-ID.ngrok-free.app/api/plaid/webhook

# Database
DATABASE_URL=postgresql://user:password@localhost:5432/ledgerlens

# NextAuth
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your-secret-key-change-this
```

**Replace** `YOUR-NGROK-ID.ngrok-free.app` with your actual ngrok URL.

---

### 4. Update Plaid Dashboard Webhook (2 minutes)

1. Go to: https://dashboard.plaid.com/developers/webhooks
2. Click **Edit** on your existing webhook
3. Change endpoint to: `https://YOUR-NGROK-ID.ngrok-free.app/api/plaid/webhook`
4. Click **Save**

---

### 5. Delete Old Exposed Secret (1 minute)

**SECURITY**: The old secret `371375ff2e9868571639ac2e0c95db` was exposed and must be deleted.

1. Go to: https://dashboard.plaid.com/developers/keys
2. Scroll to **"Old"** secret section
3. Click the **trash icon** ❌ to delete it
4. Verify only the NEW secret exists

---

## 📦 Code That Needs to Be Added

### Install Plaid SDK

```bash
pnpm install plaid
```

### Missing: Database Schema

You need a table to store linked bank accounts:

```sql
-- Run this in your PostgreSQL database
CREATE TABLE IF NOT EXISTS plaid_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id UUID NOT NULL,
  item_id VARCHAR UNIQUE NOT NULL,
  access_token TEXT NOT NULL,  -- ENCRYPT THIS!
  institution_id VARCHAR,
  institution_name VARCHAR,
  status VARCHAR DEFAULT 'active',
  error JSONB,
  webhook_cursor VARCHAR,  -- For /transactions/sync
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  FOREIGN KEY (person_id) REFERENCES persons(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS plaid_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id VARCHAR NOT NULL,
  account_id VARCHAR UNIQUE NOT NULL,
  name VARCHAR,
  official_name VARCHAR,
  type VARCHAR,
  subtype VARCHAR,
  mask VARCHAR,
  current_balance DECIMAL,
  available_balance DECIMAL,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  FOREIGN KEY (item_id) REFERENCES plaid_items(item_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS plaid_webhook_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  webhook_type VARCHAR,
  webhook_code VARCHAR,
  item_id VARCHAR,
  payload JSONB,
  processed BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Add indexes
CREATE INDEX idx_plaid_items_person_id ON plaid_items(person_id);
CREATE INDEX idx_plaid_items_item_id ON plaid_items(item_id);
CREATE INDEX idx_plaid_accounts_item_id ON plaid_accounts(item_id);
CREATE INDEX idx_plaid_webhook_logs_item_id ON plaid_webhook_logs(item_id);
```

### Missing: Frontend Plaid Link Component

Create `src/components/PlaidLinkButton.tsx`:

```typescript
'use client';

import { useState, useCallback } from 'react';
import { usePlaidLink } from 'react-plaid-link';
import { Building2, Loader2 } from 'lucide-react';

interface PlaidLinkButtonProps {
  onSuccess?: () => void;
}

export function PlaidLinkButton({ onSuccess }: PlaidLinkButtonProps) {
  const [linkToken, setLinkToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const createLinkToken = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/plaid/link-token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = await response.json();
      setLinkToken(data.link_token);
    } catch (error) {
      console.error('Error creating link token:', error);
      alert('Failed to create link token');
    } finally {
      setLoading(false);
    }
  };

  const onPlaidSuccess = useCallback(async (publicToken: string, metadata: any) => {
    try {
      const response = await fetch('/api/plaid/exchange', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          public_token: publicToken,
          institution_id: metadata.institution.institution_id,
          institution_name: metadata.institution.name,
        }),
      });

      if (response.ok) {
        alert('✅ Bank account connected successfully!');
        onSuccess?.();
      } else {
        alert('❌ Failed to connect bank account');
      }
    } catch (error) {
      console.error('Error exchanging public token:', error);
      alert('❌ Failed to connect bank account');
    }
  }, [onSuccess]);

  const config = {
    token: linkToken,
    onSuccess: onPlaidSuccess,
    onExit: (err: any, metadata: any) => {
      if (err) {
        console.error('Plaid Link error:', err);
      }
    },
  };

  const { open, ready } = usePlaidLink(config);

  return (
    <button
      onClick={linkToken ? open : createLinkToken}
      disabled={loading || (linkToken && !ready)}
      className="flex items-center space-x-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
    >
      {loading ? (
        <>
          <Loader2 className="h-5 w-5 animate-spin" />
          <span>Loading...</span>
        </>
      ) : (
        <>
          <Building2 className="h-5 w-5" />
          <span>Connect Bank Account</span>
        </>
      )}
    </button>
  );
}
```

### Missing: Install React Plaid Link

```bash
pnpm install react-plaid-link
```

### Update Existing API Routes (Add Database Integration)

The API routes exist but need database integration. Here's what to add:

**Update `/api/plaid/exchange/route.ts`** - Add database storage:

```typescript
// Add this after successful token exchange:

// TODO: Save to database
// import { db } from '@/lib/db';
// 
// await db.query(`
//   INSERT INTO plaid_items (person_id, item_id, access_token, institution_id, institution_name, status)
//   VALUES ($1, $2, $3, $4, $5, 'active')
//   ON CONFLICT (item_id) DO UPDATE SET
//     access_token = EXCLUDED.access_token,
//     updated_at = NOW()
//   RETURNING id
// `, [session.user.personId, itemId, accessToken, institution_id, institution_name]);
//
// // Save accounts
// for (const account of accounts) {
//   await db.query(`
//     INSERT INTO plaid_accounts (item_id, account_id, name, official_name, type, subtype, mask)
//     VALUES ($1, $2, $3, $4, $5, $6, $7)
//     ON CONFLICT (account_id) DO UPDATE SET
//       name = EXCLUDED.name,
//       updated_at = NOW()
//   `, [
//     itemId,
//     account.account_id,
//     account.name,
//     account.official_name,
//     account.type,
//     account.subtype,
//     account.mask
//   ]);
// }
```

---

## 🧪 Testing Checklist

### Pre-Flight Check
```bash
# 1. Verify .env.local has all variables
cat .env.local | grep PLAID

# 2. Verify ngrok is running
curl http://localhost:4040/api/tunnels

# 3. Start dev server
pnpm dev
```

### Test Flow

**1. Test Link Token Creation**
```bash
curl -X POST http://localhost:3000/api/plaid/link-token \
  -H "Content-Type: application/json" | jq

# Expected: {"link_token":"link-sandbox-...","expiration":"..."}
```

**2. Open Browser**
- Visit: `http://localhost:3000/workspace/documents`
- Click "Connect Bank Account" button
- Plaid Link should open

**3. Login to Sandbox Bank**
- Select **"First Platypus Bank"**
- Username: `user_good`
- Password: `pass_good`
- If prompted for 2FA: `1234`
- Select all accounts
- Click "Continue"

**4. Verify Success**
- Success message should appear
- Check dev server logs for:
  ```
  ✅ Connected 3 accounts from First Platypus Bank
  ✅ Fetched XX transactions
  ```

**5. Test Webhook**
```bash
# Trigger a test webhook manually
curl -X POST https://YOUR-NGROK-URL.ngrok-free.app/api/plaid/webhook \
  -H "Content-Type: application/json" \
  -d '{
    "webhook_type":"ITEM",
    "webhook_code":"WEBHOOK_UPDATE_ACKNOWLEDGED",
    "item_id":"test"
  }'

# Expected: {"received":true}
```

**6. Test Transactions Fetch**
```bash
# Once you have an access_token from the exchange step:
curl -X GET "http://localhost:3000/api/plaid/transactions?access_token=YOUR_ACCESS_TOKEN" | jq
```

---

## 🚨 Troubleshooting

### Error: "Invalid client_id or secret"
✅ Verify `.env.local` has correct credentials  
✅ Restart dev server: `pkill -f "next dev" && pnpm dev`  
✅ Delete old secret from Plaid Dashboard  

### Error: "Product not enabled"
✅ Go to https://dashboard.plaid.com/team/products  
✅ Enable **Transactions** (required)  
✅ Enable **Identity** (required)  
✅ Wait 30 seconds and try again  

### Error: "Webhook URL unreachable"
✅ Verify ngrok is running: `curl http://localhost:4040/api/tunnels`  
✅ Update `.env.local` with ngrok URL  
✅ Update Plaid Dashboard webhook with ngrok URL  
✅ Restart dev server  

### Error: "Link token creation failed"
✅ Check API logs in Dashboard: https://dashboard.plaid.com/developers/logs  
✅ Verify all required products are enabled  
✅ Check `.env.local` has all required variables  

---

## ✅ Final Checklist

**Dashboard Configuration**
- [ ] Transactions product enabled in Sandbox
- [ ] Identity product enabled ✅
- [ ] Auth product enabled ✅
- [ ] Redirect URI configured: `http://localhost:3000/plaid/oauth` ✅
- [ ] Webhook configured with ngrok URL
- [ ] Old exposed secret deleted
- [ ] Link Customization set ✅

**Environment Setup**
- [ ] `.env.local` created with all variables
- [ ] `PLAID_SECRET` set to NEW rotated secret
- [ ] `PLAID_WEBHOOK_URL` updated with ngrok URL
- [ ] `.env.local` added to `.gitignore`
- [ ] ngrok running in separate terminal

**Code Setup**
- [ ] Plaid SDK installed: `pnpm install plaid`
- [ ] React Plaid Link installed: `pnpm install react-plaid-link`
- [ ] Database schema created (SQL above)
- [ ] `PlaidLinkButton.tsx` component created
- [ ] API routes have database integration (TODO comments added)

**Testing**
- [ ] Dev server running: `pnpm dev`
- [ ] Link token creation tested
- [ ] Plaid Link opens in browser
- [ ] Can login with `user_good` / `pass_good`
- [ ] Success message appears after linking
- [ ] Transactions sync successfully
- [ ] Webhook test returns `{"received":true}`

---

## 🎯 Priority Order

1. **[2 min]** Enable Transactions product in Dashboard
2. **[5 min]** Set up ngrok and update webhook URL
3. **[2 min]** Update `.env.local` with ngrok URL
4. **[1 min]** Delete old exposed secret
5. **[5 min]** Install dependencies (`plaid`, `react-plaid-link`)
6. **[10 min]** Create database schema
7. **[5 min]** Create `PlaidLinkButton.tsx` component
8. **[10 min]** Test the complete flow

**Total Time: ~40 minutes to complete setup**

---

## 📞 Support

- **Plaid Dashboard**: https://dashboard.plaid.com
- **API Logs**: https://dashboard.plaid.com/developers/logs
- **Plaid Docs**: https://plaid.com/docs/
- **Status Page**: https://status.plaid.com/

---

You're 90% done! Just enable Transactions, set up ngrok, and test! 🚀
