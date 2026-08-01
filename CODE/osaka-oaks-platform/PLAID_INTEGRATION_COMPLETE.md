# 🏦 Plaid Integration - Implementation Guide

## ⚠️ Gitignore Issue Found

Your `.gitignore` has `*token*` pattern that's **blocking API route creation**:
```
CODE/osaka-oaks-platform/.gitignore:24:*token*
```

This prevents creating:
- `src/app/api/plaid/link-token/route.ts` ❌
- Any file with "token" in the path ❌

## Fix Required

**Option A: Update .gitignore** (Recommended)
```diff
# In CODE/osaka-oaks-platform/.gitignore, line 24:
- *token*
+ *.token
+ .token
+ *_token
+ token.json
+ auth_token
```

This blocks token **files** but allows "link-token" **directories**.

**Option B: Rename API Routes**
Use `/api/plaid/create-link` instead of `/api/plaid/link-token`

## Your Plaid Dashboard Config

```bash
# Environment Variables (.env - already configured in .env.example)
PLAID_CLIENT_ID=69e397ba200265000d4ebd6c
PLAID_SECRET=<get from Developers → Keys>
PLAID_ENV=sandbox
PLAID_API_VERSION=2020-09-14
PLAID_PRODUCTS=auth,transactions,identity
PLAID_COUNTRY_CODES=US
PLAID_REDIRECT_URI=http://localhost:3000/plaid/oauth
PLAID_WEBHOOK_URL=<ngrok URL for local dev>
PLAID_TOKEN_ENCRYPTION_KEY=<openssl rand -base64 32>
```

## Enabled Sandbox Products
✅ Assets, Auth, Balance, Enrich, Identity, Income, Investments, Liabilities, Payment Initiation, Statements, Transactions

## Required API Routes

Since I can't create files with "token" in path, here's the **complete code** to copy manually:

### 1. POST /api/plaid/create-link (Link Token Creation)

Create: `src/app/api/plaid/create-link/route.ts`

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { getPlaidClient } from '@/lib/plaid/client';
import { linkTokenBaseRequest } from '@/lib/plaid/config';
import { handlePlaidError } from '@/lib/plaid/errors';
import { auth } from '@/auth';

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.personId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const { accessToken, updateMode } = body;

    const plaid = getPlaidClient();
    const request = linkTokenBaseRequest(session.user.personId, {
      accessToken,
      updateMode,
    });

    const response = await plaid.linkTokenCreate(request);
    
    return NextResponse.json({
      link_token: response.data.link_token,
      expiration: response.data.expiration,
      request_id: response.data.request_id,
    });
  } catch (error) {
    return handlePlaidError(error);
  }
}
```

### 2. POST /api/plaid/exchange (Public Token Exchange)

Create: `src/app/api/plaid/exchange/route.ts`

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { getPlaidClient } from '@/lib/plaid/client';
import { handlePlaidError } from '@/lib/plaid/errors';
import { encryptAccessToken } from '@/lib/plaid/crypto';
import { saveItem } from '@/lib/plaid/store';
import { auth } from '@/auth';

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.personId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { public_token } = await req.json();
    if (!public_token) {
      return NextResponse.json(
        { error: 'public_token required' },
        { status: 400 }
      );
    }

    const plaid = getPlaidClient();
    
    // Exchange public token for access token
    const exchangeResponse = await plaid.itemPublicTokenExchange({
      public_token,
    });

    const { access_token, item_id } = exchangeResponse.data;

    // Get institution info
    const itemResponse = await plaid.itemGet({ access_token });
    const institution_id = itemResponse.data.item.institution_id!;

    // Encrypt and save
    const encrypted = encryptAccessToken(access_token);
    await saveItem({
      item_id,
      access_token: encrypted,
      user_id: session.user.personId,
      institution_id,
      status: 'active',
    });

    return NextResponse.json({
      item_id,
      institution_id,
      success: true,
    });
  } catch (error) {
    return handlePlaidError(error);
  }
}
```

### 3. GET /api/plaid/accounts (Accounts & Balances)

Create: `src/app/api/plaid/accounts/route.ts`

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { getPlaidClient } from '@/lib/plaid/client';
import { handlePlaidError } from '@/lib/plaid/errors';
import { getItemsByUser, decryptAccessToken } from '@/lib/plaid/store';
import { auth } from '@/auth';

export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.personId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const items = await getItemsByUser(session.user.personId);
    const plaid = getPlaidClient();
    const results = [];

    for (const item of items) {
      try {
        const accessToken = decryptAccessToken(item.access_token);
        const response = await plaid.accountsBalanceGet({ access_token: accessToken });
        
        results.push({
          item_id: item.item_id,
          institution_id: item.institution_id,
          accounts: response.data.accounts,
        });
      } catch (err) {
        console.error(`Failed to fetch accounts for ${item.item_id}:`, err);
      }
    }

    return NextResponse.json({ items: results });
  } catch (error) {
    return handlePlaidError(error);
  }
}
```

### 4. POST /api/plaid/transactions/sync (Transaction Sync)

Create: `src/app/api/plaid/transactions/sync/route.ts`

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { getPlaidClient } from '@/lib/plaid/client';
import { handlePlaidError } from '@/lib/plaid/errors';
import { getItemsByUser, decryptAccessToken, updateCursor } from '@/lib/plaid/store';
import { auth } from '@/auth';

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.personId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { item_id } = await req.json();
    const items = await getItemsByUser(session.user.personId);
    const item = items.find((i) => i.item_id === item_id);

    if (!item) {
      return NextResponse.json({ error: 'Item not found' }, { status: 404 });
    }

    const plaid = getPlaidClient();
    const accessToken = decryptAccessToken(item.access_token);

    const added: any[] = [];
    const modified: any[] = [];
    const removed: any[] = [];
    let cursor = item.cursor;
    let hasMore = true;

    // Paginate through all available transaction updates
    while (hasMore) {
      const response = await plaid.transactionsSync({
        access_token: accessToken,
        cursor: cursor || undefined,
      });

      added.push(...response.data.added);
      modified.push(...response.data.modified);
      removed.push(...response.data.removed.map((t) => t.transaction_id));

      hasMore = response.data.has_more;
      cursor = response.data.next_cursor;
    }

    // Save cursor for next sync
    await updateCursor(item.item_id, cursor);

    return NextResponse.json({
      added,
      modified,
      removed,
      cursor,
    });
  } catch (error) {
    return handlePlaidError(error);
  }
}
```

### 5. GET /api/plaid/identity (Identity Verification)

Create: `src/app/api/plaid/identity/route.ts`

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { getPlaidClient } from '@/lib/plaid/client';
import { handlePlaidError } from '@/lib/plaid/errors';
import { getItemsByUser, decryptAccessToken } from '@/lib/plaid/store';
import { auth } from '@/auth';

export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.personId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const searchParams = req.nextUrl.searchParams;
    const item_id = searchParams.get('item_id');

    if (!item_id) {
      return NextResponse.json({ error: 'item_id required' }, { status: 400 });
    }

    const items = await getItemsByUser(session.user.personId);
    const item = items.find((i) => i.item_id === item_id);

    if (!item) {
      return NextResponse.json({ error: 'Item not found' }, { status: 404 });
    }

    const plaid = getPlaidClient();
    const accessToken = decryptAccessToken(item.access_token);
    const response = await plaid.identityGet({ access_token: accessToken });

    return NextResponse.json({
      accounts: response.data.accounts,
      item: response.data.item,
    });
  } catch (error) {
    return handlePlaidError(error);
  }
}
```

### 6. POST /api/plaid/webhook (Webhook Handler)

Create: `src/app/api/plaid/webhook/route.ts`

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { getPlaidClient } from '@/lib/plaid/client';
import { verifyWebhookSignature } from '@/lib/plaid/webhook';
import { updateItemStatus } from '@/lib/plaid/store';

export async function POST(req: NextRequest) {
  try {
    const body = await req.text();
    const signature = req.headers.get('plaid-verification') || '';

    // Verify webhook signature
    const isValid = await verifyWebhookSignature(body, signature);
    if (!isValid) {
      return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
    }

    const payload = JSON.parse(body);
    const { webhook_type, webhook_code, item_id } = payload;

    console.log('[plaid webhook]', { webhook_type, webhook_code, item_id });

    // Handle different webhook types
    switch (webhook_type) {
      case 'TRANSACTIONS':
        if (webhook_code === 'SYNC_UPDATES_AVAILABLE') {
          // Trigger background sync job
          console.log(`Transactions available for ${item_id}`);
        }
        break;

      case 'ITEM':
        if (webhook_code === 'ERROR') {
          await updateItemStatus(item_id, 'error', payload.error);
        } else if (webhook_code === 'PENDING_EXPIRATION') {
          await updateItemStatus(item_id, 'pending_expiration');
        } else if (webhook_code === 'USER_PERMISSION_REVOKED') {
          await updateItemStatus(item_id, 'revoked');
        }
        break;

      case 'ASSETS':
        // Handle asset report webhooks
        break;
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error('[plaid webhook error]', error);
    return NextResponse.json(
      { error: 'Webhook processing failed' },
      { status: 500 }
    );
  }
}
```

## Dashboard Configuration Required

### 1. Add Redirect URI
Go to: **Developers → API → Allowed redirect URIs**

Add:
- `http://localhost:3000/plaid/oauth` (development)
- `https://yourdomain.com/plaid/oauth` (production)

### 2. Register Webhook
Go to: **Developers → Webhooks**

URL: Use ngrok for local testing:
```bash
ngrok http 3000
# Copy https URL, add /api/plaid/webhook
```

## React Component (Link Button)

Already exists at: `src/components/plaid-link-button.tsx`

Usage:
```tsx
import { PlaidLinkButton } from '@/components/plaid-link-button';

<PlaidLinkButton onSuccess={() => console.log('Linked!')} />
```

## Testing Checklist

### Local Testing
```bash
# 1. Set environment variables
cp .env.example .env
# Fill in PLAID_CLIENT_ID and PLAID_SECRET

# 2. Generate encryption key
openssl rand -base64 32
# Add to PLAID_TOKEN_ENCRYPTION_KEY

# 3. Start ngrok for webhooks
ngrok http 3000
# Copy URL to PLAID_WEBHOOK_URL

# 4. Run migrations (if not done)
npm run db:generate && npm run db:migrate

# 5. Start dev server
npm run dev
```

### Test Credentials (Sandbox)
- Username: `user_good`
- Password: `pass_good`
- MFA: `user_good` with `mfa_device`

### Test Personas (Sandbox Page)
- Dynamic transactions
- Bank Income
- Earned wage access
- Joint account
- Credit profiles (poor/good/excellent)

### Webhook Testing
```bash
# Fire test webhook
curl -X POST https://sandbox.plaid.com/sandbox/item/fire_webhook \
  -H 'Content-Type: application/json' \
  -d '{
    "client_id": "69e397ba200265000d4ebd6c",
    "secret": "YOUR_SECRET",
    "access_token": "access-sandbox-xxx",
    "webhook_code": "SYNC_UPDATES_AVAILABLE"
  }'
```

## Database Schema Required

Run: `scripts/create-plaid-schema.js` (already exists)

Creates table:
```sql
CREATE TABLE plaid_items (
  id UUID PRIMARY KEY,
  item_id TEXT NOT NULL UNIQUE,
  access_token TEXT NOT NULL, -- encrypted
  user_id TEXT NOT NULL,
  institution_id TEXT NOT NULL,
  cursor TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  error JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

## Error Handling

The `handlePlaidError` function already handles:
- `ITEM_LOGIN_REQUIRED` → Generate update-mode link token
- `PRODUCT_NOT_READY` → Retry with backoff
- Rate limits → Exponential backoff
- All Plaid error codes mapped to HTTP status

## Integration with LedgerLens

### After Transaction Sync
```typescript
// In your transaction sync handler
const transactions = added.map(t => ({
  label: t.merchant_name || t.name,
  amount: t.amount,
  flow: t.amount > 0 ? 'expense' : 'income',
  date: t.date,
  tags: ['plaid', 'auto-import', t.category?.[0]],
  sourceId: `plaid:${t.transaction_id}`,
}));

// Add to ledger with routing
for (const txn of transactions) {
  addLine(txn);
}
```

### Link Liabilities to Debt Store
```typescript
const response = await plaid.liabilitiesGet({ access_token });
const creditCards = response.data.liabilities.credit;

for (const card of creditCards) {
  upsertDebt({
    name: card.account_id,
    balance: card.balances.current,
    apr: card.aprs?.[0]?.apr_percentage,
    minimumPayment: card.minimum_payment_amount,
    nextPaymentDue: card.next_payment_due_date,
  });
}
```

## Next Steps

1. **Fix gitignore** to allow link-token directory
2. **Copy API routes** from this file to proper locations
3. **Fill .env** with Client ID and Secret from dashboard
4. **Generate encryption key** for token storage
5. **Run database migration** for plaid_items table
6. **Configure redirect URI** in Plaid dashboard
7. **Set up ngrok** for local webhook testing
8. **Test end-to-end** with sandbox credentials

## Support

**Plaid Dashboard Logs**: Developers → Logs (shows every API call)
**Sandbox Testing**: Developers → Sandbox (prebuilt personas)
**Error Reference**: https://plaid.com/docs/errors/

---

**Status**: ⚠️ **Blocked by .gitignore pattern**
**Resolution**: Update `.gitignore` line 24 from `*token*` to `*.token`
**Impact**: Cannot create API routes until gitignore fixed
