# 🔐 Plaid Setup Checklist - Complete Configuration

## ⚠️ CRITICAL: Security Issue

**Your Sandbox secret is exposed and must be rotated immediately!**

Exposed secret: `371375ff2e9868571639ac2e0c95db`

---

## 🚨 Priority 1: Rotate Secret (DO THIS NOW)

1. Go to: https://dashboard.plaid.com/developers/keys
2. Click **"Rotate"** button next to Sandbox secret
3. Copy the **NEW** secret (this will be different)
4. Delete all copies of the old secret
5. Add only the NEW secret to `.env.local`

---

## 📋 Complete Setup Checklist

### ✅ Dashboard Configuration (DONE)

- [x] **Link Customization** - Personal Financial Management selected
- [x] **Allowed Redirect URI** - `http://localhost:3000/plaid/oauth` configured
- [x] **Webhook registered** - Wallet transaction event

### ⚠️ Dashboard Configuration (NEEDS UPDATE)

#### 1. Webhook URL - Public HTTPS Required

**Problem**: `http://localhost:3000/api/plaid/webhook` is not reachable by Plaid

**Solution for Local Development**:
```bash
# Install ngrok
npm install -g ngrok

# Start tunnel
ngrok http 3000

# You'll see output like:
# Forwarding: https://abc123.ngrok.io -> http://localhost:3000
```

**Then update**:
1. Copy the ngrok HTTPS URL (e.g., `https://abc123.ngrok.io`)
2. Go to: https://dashboard.plaid.com/developers/webhooks
3. Edit your webhook
4. Update endpoint to: `https://abc123.ngrok.io/api/plaid/webhook`
5. Save

#### 2. Verify Team Products Enabled

Go to: https://dashboard.plaid.com/settings/team/products

Required:
- [ ] **Transactions** - Must be enabled
- [ ] **Liabilities** - Recommended
- [ ] **Identity** - Recommended  
- [ ] **Balance** - Recommended
- [ ] **Auth** - Recommended

---

## 🔧 Environment Variables Setup

### Step 1: Create `.env.local`

```bash
cd /Users/jarrel/Documents/Jarrel-knowleedge-HUB/platform/apps/ledgerlens
touch .env.local
```

### Step 2: Add These Variables

```bash
# ============================================
# PLAID CONFIGURATION (Sandbox)
# ============================================

# Client ID (public - safe to expose)
NEXT_PUBLIC_PLAID_CLIENT_ID=69e397ba200265000d4ebd6c

# Secret (PRIVATE - server-side only) - USE NEW ROTATED SECRET!
PLAID_SECRET=<PASTE_YOUR_NEW_ROTATED_SECRET_HERE>

# Environment
PLAID_ENV=sandbox

# API Version
PLAID_API_VERSION=2020-09-14

# Products to enable
NEXT_PUBLIC_PLAID_PRODUCTS=auth,transactions,identity,balance,liabilities

# Country codes
NEXT_PUBLIC_PLAID_COUNTRY_CODES=US

# Redirect URI (for OAuth banks like Chase)
NEXT_PUBLIC_PLAID_REDIRECT_URI=http://localhost:3000/plaid/oauth

# Webhook URL (use ngrok HTTPS URL for local dev)
PLAID_WEBHOOK_URL=https://<YOUR_NGROK_URL>.ngrok.io/api/plaid/webhook

# ============================================
# TOKEN ENCRYPTION
# ============================================

# Generate with: openssl rand -base64 32
PLAID_TOKEN_ENCRYPTION_KEY=<RUN_OPENSSL_COMMAND_AND_PASTE_HERE>

# ============================================
# EXISTING VARIABLES (keep these)
# ============================================

DATABASE_URL=<your_existing_neon_url>
AUTH_SECRET=<your_existing_auth_secret>
NEXTAUTH_URL=http://localhost:3000
OKTA_CLIENT_ID=<your_okta_client_id>
OKTA_CLIENT_SECRET=<your_okta_client_secret>
OKTA_ISSUER=<your_okta_issuer>
```

### Step 3: Generate Encryption Key

```bash
# Run this command and paste output into PLAID_TOKEN_ENCRYPTION_KEY
openssl rand -base64 32
```

### Step 4: Verify `.gitignore`

```bash
# Check .env.local is ignored
grep "\.env\.local" .gitignore

# If not found, add it
echo ".env.local" >> .gitignore
```

---

## 🏗️ Code to Add to Codebase

### 1. Install Plaid SDK

```bash
npm install plaid
```

### 2. Database Schema

Create migration file: `migrations/add_plaid_tables.sql`

```sql
-- Linked bank accounts
CREATE TABLE IF NOT EXISTS plaid_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id VARCHAR NOT NULL,
  item_id VARCHAR UNIQUE NOT NULL,
  access_token_encrypted TEXT NOT NULL,
  institution_id VARCHAR,
  institution_name VARCHAR,
  accounts JSONB,
  status VARCHAR DEFAULT 'active',
  cursor VARCHAR,
  consent_expiration TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_plaid_items_person_id ON plaid_items(person_id);
CREATE INDEX idx_plaid_items_item_id ON plaid_items(item_id);

-- Individual accounts within an Item
CREATE TABLE IF NOT EXISTS plaid_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plaid_item_id UUID REFERENCES plaid_items(id) ON DELETE CASCADE,
  account_id VARCHAR UNIQUE NOT NULL,
  name VARCHAR,
  official_name VARCHAR,
  type VARCHAR,
  subtype VARCHAR,
  mask VARCHAR,
  current_balance DECIMAL(15,2),
  available_balance DECIMAL(15,2),
  limit_amount DECIMAL(15,2),
  iso_currency_code VARCHAR(3),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_plaid_accounts_plaid_item_id ON plaid_accounts(plaid_item_id);
CREATE INDEX idx_plaid_accounts_account_id ON plaid_accounts(account_id);

-- Transactions
CREATE TABLE IF NOT EXISTS plaid_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plaid_account_id UUID REFERENCES plaid_accounts(id) ON DELETE CASCADE,
  transaction_id VARCHAR UNIQUE NOT NULL,
  amount DECIMAL(15,2) NOT NULL,
  date DATE NOT NULL,
  name VARCHAR,
  merchant_name VARCHAR,
  pending BOOLEAN DEFAULT false,
  category JSONB,
  payment_channel VARCHAR,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_plaid_transactions_account_id ON plaid_transactions(plaid_account_id);
CREATE INDEX idx_plaid_transactions_date ON plaid_transactions(date);

-- Webhook logs
CREATE TABLE IF NOT EXISTS plaid_webhook_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  webhook_type VARCHAR,
  webhook_code VARCHAR,
  item_id VARCHAR,
  payload JSONB,
  processed_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_plaid_webhook_logs_item_id ON plaid_webhook_logs(item_id);
```

### 3. Plaid Client Module

Create: `server/lib/plaid-client.ts`

```typescript
import { Configuration, PlaidApi, PlaidEnvironments } from 'plaid';

const configuration = new Configuration({
  basePath: PlaidEnvironments[process.env.PLAID_ENV || 'sandbox'],
  baseOptions: {
    headers: {
      'PLAID-CLIENT-ID': process.env.PLAID_CLIENT_ID,
      'PLAID-SECRET': process.env.PLAID_SECRET,
      'Plaid-Version': process.env.PLAID_API_VERSION || '2020-09-14',
    },
  },
});

export const plaidClient = new PlaidApi(configuration);
```

### 4. API Endpoints to Create

#### a. `server/routes/plaid.ts`

```typescript
import { Router } from 'express';
import { plaidClient } from '../lib/plaid-client';
import { db } from '../db';
import crypto from 'crypto';

const router = Router();

// Helper: Encrypt access token
function encryptToken(token: string): string {
  const key = process.env.PLAID_TOKEN_ENCRYPTION_KEY!;
  const cipher = crypto.createCipher('aes-256-cbc', key);
  let encrypted = cipher.update(token, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  return encrypted;
}

// Helper: Decrypt access token
function decryptToken(encrypted: string): string {
  const key = process.env.PLAID_TOKEN_ENCRYPTION_KEY!;
  const decipher = crypto.createDecipher('aes-256-cbc', key);
  let decrypted = decipher.update(encrypted, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
}

// POST /api/plaid/link-token
router.post('/link-token', async (req, res) => {
  try {
    const userId = req.headers['x-user-id'] as string;
    
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const request = {
      user: {
        client_user_id: userId,
      },
      client_name: 'LedgerLens',
      products: (process.env.PLAID_PRODUCTS || 'auth,transactions').split(','),
      country_codes: (process.env.PLAID_COUNTRY_CODES || 'US').split(','),
      language: 'en',
      webhook: process.env.PLAID_WEBHOOK_URL,
      redirect_uri: process.env.PLAID_REDIRECT_URI,
    };

    const response = await plaidClient.linkTokenCreate(request);
    res.json({ link_token: response.data.link_token });
  } catch (error) {
    console.error('Link token creation error:', error);
    res.status(500).json({ error: 'Failed to create link token' });
  }
});

// POST /api/plaid/exchange
router.post('/exchange', async (req, res) => {
  try {
    const { public_token } = req.body;
    const userId = req.headers['x-user-id'] as string;

    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    // Exchange public token for access token
    const response = await plaidClient.itemPublicTokenExchange({
      public_token,
    });

    const { access_token, item_id } = response.data;

    // Get institution info
    const itemResponse = await plaidClient.itemGet({ access_token });
    const institution_id = itemResponse.data.item.institution_id;

    // Get accounts
    const accountsResponse = await plaidClient.accountsGet({ access_token });

    // Encrypt and store
    const encryptedToken = encryptToken(access_token);

    await db.query(`
      INSERT INTO plaid_items (person_id, item_id, access_token_encrypted, institution_id, accounts)
      VALUES ($1, $2, $3, $4, $5)
      ON CONFLICT (item_id) DO UPDATE SET
        access_token_encrypted = EXCLUDED.access_token_encrypted,
        accounts = EXCLUDED.accounts,
        updated_at = NOW()
    `, [userId, item_id, encryptedToken, institution_id, JSON.stringify(accountsResponse.data.accounts)]);

    res.json({ success: true, item_id });
  } catch (error) {
    console.error('Token exchange error:', error);
    res.status(500).json({ error: 'Failed to exchange token' });
  }
});

// GET /api/plaid/accounts
router.get('/accounts', async (req, res) => {
  try {
    const userId = req.headers['x-user-id'] as string;

    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const result = await db.query(`
      SELECT item_id, institution_id, accounts, status
      FROM plaid_items
      WHERE person_id = $1 AND status = 'active'
    `, [userId]);

    res.json({ items: result.rows });
  } catch (error) {
    console.error('Accounts fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch accounts' });
  }
});

// POST /api/plaid/webhook
router.post('/webhook', async (req, res) => {
  try {
    const { webhook_type, webhook_code, item_id } = req.body;

    // Log webhook
    await db.query(`
      INSERT INTO plaid_webhook_logs (webhook_type, webhook_code, item_id, payload)
      VALUES ($1, $2, $3, $4)
    `, [webhook_type, webhook_code, item_id, JSON.stringify(req.body)]);

    // Handle different webhook types
    if (webhook_type === 'TRANSACTIONS') {
      if (webhook_code === 'SYNC_UPDATES_AVAILABLE') {
        // Trigger transaction sync
        console.log('Transaction sync needed for item:', item_id);
      }
    } else if (webhook_type === 'ITEM') {
      if (webhook_code === 'ERROR' || webhook_code === 'PENDING_EXPIRATION') {
        // Mark item for re-auth
        await db.query(`
          UPDATE plaid_items SET status = 'needs_reauth' WHERE item_id = $1
        `, [item_id]);
      }
    }

    res.json({ received: true });
  } catch (error) {
    console.error('Webhook processing error:', error);
    res.status(500).json({ error: 'Webhook processing failed' });
  }
});

export default router;
```

#### b. Mount routes in `server/index.ts`

```typescript
import plaidRoutes from './routes/plaid';

app.use('/api/plaid', plaidRoutes);
```

### 5. Frontend Integration

#### a. Install React Plaid Link

```bash
npm install react-plaid-link
```

#### b. Create Plaid Link Button Component

Create: `src/components/PlaidLinkButton.tsx`

```typescript
'use client';

import { useCallback, useState, useEffect } from 'react';
import { usePlaidLink } from 'react-plaid-link';
import { useSession } from 'next-auth/react';

export function PlaidLinkButton() {
  const { data: session } = useSession();
  const [linkToken, setLinkToken] = useState<string | null>(null);

  useEffect(() => {
    if (!session?.user?.personId) return;

    // Fetch link token
    fetch('/api/plaid/link-token', {
      method: 'POST',
      headers: {
        'x-user-id': session.user.personId,
      },
    })
      .then((res) => res.json())
      .then((data) => setLinkToken(data.link_token))
      .catch(console.error);
  }, [session]);

  const onSuccess = useCallback(
    async (public_token: string) => {
      // Exchange public token
      await fetch('/api/plaid/exchange', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': session?.user?.personId || '',
        },
        body: JSON.stringify({ public_token }),
      });

      alert('Bank account linked successfully!');
    },
    [session]
  );

  const config = {
    token: linkToken,
    onSuccess,
  };

  const { open, ready } = usePlaidLink(config);

  if (!linkToken) {
    return (
      <button disabled className="px-4 py-2 bg-gray-300 rounded-lg cursor-not-allowed">
        Loading...
      </button>
    );
  }

  return (
    <button
      onClick={() => open()}
      disabled={!ready}
      className="px-6 py-3 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors shadow-sm disabled:bg-gray-300 disabled:cursor-not-allowed"
    >
      Connect Bank Account
    </button>
  );
}
```

#### c. Update Plaid Page

Update: `src/app/workspace/plaid/page.tsx`

```typescript
'use client';

import { useSession } from 'next-auth/react';
import { PlaidLinkButton } from '@/components/PlaidLinkButton';

export default function PlaidPage() {
  const { data: session, status } = useSession({
    required: true,
    onUnauthenticated() {
      window.location.href = '/api/auth/signin?callbackUrl=/workspace/plaid';
    },
  });

  if (status === 'loading') {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-gray-600">Loading...</div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Bank Accounts</h1>
          <p className="text-sm text-gray-600 mt-1">
            Connect and manage your financial accounts
          </p>
        </div>

        <PlaidLinkButton />
      </div>

      <div className="bg-white rounded-lg border-2 border-dashed border-gray-300 p-12 text-center">
        <div className="text-6xl mb-4">🏦</div>
        <h3 className="text-lg font-semibold text-gray-900 mb-2">
          No accounts connected
        </h3>
        <p className="text-sm text-gray-600 mb-6 max-w-md mx-auto">
          Connect your bank accounts to automatically import transactions, track
          balances, and manage payment due dates.
        </p>
        <PlaidLinkButton />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6">
        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <div className="text-3xl mb-2">🔄</div>
          <h3 className="text-sm font-semibold text-gray-900 mb-1">
            Auto-Sync Transactions
          </h3>
          <p className="text-xs text-gray-600">
            Automatically import new transactions from your connected accounts.
          </p>
        </div>

        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <div className="text-3xl mb-2">📅</div>
          <h3 className="text-sm font-semibold text-gray-900 mb-1">
            Payment Reminders
          </h3>
          <p className="text-xs text-gray-600">
            Get notified about upcoming credit card and loan payments.
          </p>
        </div>

        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <div className="text-3xl mb-2">💰</div>
          <h3 className="text-sm font-semibold text-gray-900 mb-1">
            Real-Time Balances
          </h3>
          <p className="text-xs text-gray-600">
            View current balances across all your accounts in one place.
          </p>
        </div>
      </div>
    </div>
  );
}
```

---

## 🧪 Testing Checklist

### Step 1: Environment Check

```bash
# Verify all required env vars are set
node -e "
const required = [
  'PLAID_CLIENT_ID',
  'PLAID_SECRET',
  'PLAID_ENV',
  'PLAID_WEBHOOK_URL',
  'PLAID_TOKEN_ENCRYPTION_KEY'
];
const missing = required.filter(k => !process.env[k]);
if (missing.length) {
  console.error('❌ Missing:', missing.join(', '));
  process.exit(1);
} else {
  console.log('✅ All required env vars set');
}
"
```

### Step 2: Start Server

```bash
npm run dev
```

### Step 3: Test Link Flow

1. Visit: http://localhost:3000/workspace/plaid
2. Click "Connect Bank Account"
3. Link should open
4. Select any institution
5. Login with:
   - Username: `user_good`
   - Password: `pass_good`
   - MFA (if prompted): `1234`
6. Should see success message

### Step 4: Verify Database

```sql
-- Check item was created
SELECT * FROM plaid_items;

-- Should see 1 row with encrypted access_token
```

### Step 5: Test Webhook

```bash
# In separate terminal
curl -X POST http://localhost:3000/api/plaid/webhook \
  -H "Content-Type: application/json" \
  -d '{
    "webhook_type": "TRANSACTIONS",
    "webhook_code": "SYNC_UPDATES_AVAILABLE",
    "item_id": "test_item_123"
  }'

# Check logs table
SELECT * FROM plaid_webhook_logs;
```

---

## 🔍 Troubleshooting

### Error: "PLAID_SECRET is not set"

**Solution**: 
1. Verify `.env.local` exists
2. Verify `PLAID_SECRET=...` line exists (no spaces)
3. Restart dev server: `npm run dev`

### Error: "Webhook delivery failed"

**Solution**:
1. Verify ngrok is running: `ngrok http 3000`
2. Copy HTTPS URL from ngrok
3. Update webhook in Plaid Dashboard
4. Update `PLAID_WEBHOOK_URL` in `.env.local`
5. Restart server

### Error: "INVALID_API_KEYS"

**Solution**: You're using the old exposed secret
1. Rotate secret in Dashboard
2. Update `PLAID_SECRET` in `.env.local` with NEW secret
3. Restart server

### Link doesn't open

**Solution**:
1. Check browser console for errors
2. Verify `link_token` is being fetched
3. Check network tab for `/api/plaid/link-token` call
4. Verify products are enabled in Dashboard

---

## 📊 Success Criteria

- [ ] Secret rotated and new one in `.env.local`
- [ ] Ngrok running and webhook URL updated
- [ ] Team products enabled in Dashboard
- [ ] Link opens successfully
- [ ] Can login with `user_good / pass_good`
- [ ] Item appears in `plaid_items` table
- [ ] Access token is encrypted
- [ ] Webhook endpoint receives test webhook
- [ ] No console errors

---

## 🚀 Next Steps After Setup

1. **Build Transaction Sync**
   - Call `/transactions/sync` endpoint
   - Store cursor in database
   - Handle pagination

2. **Build Liability Integration**
   - Call `/liabilities/get` endpoint
   - Map to calendar due dates
   - Set up reminders

3. **Build Update Mode Flow**
   - Handle `ITEM_LOGIN_REQUIRED` error
   - Generate update mode link token
   - Re-open Link for user

4. **Production Prep**
   - Apply for Production access
   - Switch `PLAID_ENV=production`
   - Update webhook to production domain
   - Use production secret

---

**Created**: August 1, 2026  
**Status**: ⏳ Awaiting secret rotation & ngrok setup  
**Time to complete**: ~15 minutes
