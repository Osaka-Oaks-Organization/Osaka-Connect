# Plaid Integration Setup Guide - Complete Checklist

## ✅ Pre-Flight Checklist

Before starting, ensure you have:
- [ ] Plaid Dashboard account (https://dashboard.plaid.com)
- [ ] New rotated secret: `43b6c3351411fd15ba720390efd272`
- [ ] Client ID: `69e397ba200265000d4ebd6c`
- [ ] Terminal access to your project directory

---

## 🚀 Step 1: Create .env.local File

**Run this command** from the `ledgerlens` directory:

```bash
cat > .env.local << 'EOF'
# Plaid API Credentials (Sandbox)
PLAID_CLIENT_ID=69e397ba200265000d4ebd6c
PLAID_SECRET=43b6c3351411fd15ba720390efd272
PLAID_ENV=sandbox
PLAID_API_VERSION=2020-09-14

# Plaid Configuration
PLAID_PRODUCTS=auth,transactions,identity,balance,accounts,liabilities
PLAID_COUNTRY_CODES=US
PLAID_REDIRECT_URI=http://localhost:3000/plaid/oauth
PLAID_WEBHOOK_URL=http://localhost:3000/api/plaid/webhook

# Database (update with your actual PostgreSQL credentials)
DATABASE_URL=postgresql://user:password@localhost:5432/ledgerlens

# NextAuth
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=$(openssl rand -base64 32)
EOF

echo "✅ .env.local created!"
```

**Verify it was created:**
```bash
cat .env.local
```

## Step 2: Verify .gitignore Protection

✅ `.env.local` is already in `.gitignore` - your secrets are safe!

## Step 3: Delete Old Secret from Plaid Dashboard

1. Go to https://dashboard.plaid.com
2. Navigate to **Team Settings → Keys**
3. Scroll to the "Old" secret field
4. Click the **trash icon** ❌ to delete the old secret
5. Keep only the NEW secret: `43b6c3351411fd15ba720390efd272`

## Step 4: Set Up Ngrok (for webhook testing)

```bash
# Install ngrok globally
npm install -g ngrok

# Start ngrok tunnel
ngrok http 3000

# Example output:
# Forwarding  https://abc123.ngrok-free.app -> http://localhost:3000
```

Copy the HTTPS URL (e.g., `https://abc123.ngrok-free.app`) and update:

1. **Update .env.local**:
   ```bash
   PLAID_WEBHOOK_URL=https://abc123.ngrok-free.app/api/plaid/webhook
   ```

2. **Update Plaid Dashboard**:
   - Go to **Developers → Webhooks**
   - Edit webhook endpoint to: `https://abc123.ngrok-free.app/api/plaid/webhook`

## Step 5: Verify Plaid Dashboard Settings

### ✅ Link Customization (Developers → Link)
Go to **Developers → Link** in Plaid Dashboard:

- ✅ **Use case**: Personal Financial Management (already selected)
- ✅ **Company name**: LedgerLens (or your company name)
- ✅ **Logo**: Optional (upload if desired)
- ✅ **Colors**: Optional (customize if desired)

### ✅ Allowed Redirect URIs (Developers → API)
Go to **Developers → API** in Plaid Dashboard:

**Sandbox/Development URIs:**
- ✅ `http://localhost:3000/plaid/oauth`
- ✅ `http://127.0.0.1:3000/plaid/oauth`

**Production URIs (add later):**
- ⏰ `https://yourdomain.com/plaid/oauth`

**To add a redirect URI:**
1. Go to **Developers → API**
2. Scroll to "Allowed redirect URIs"
3. Click "+ Add redirect URI"
4. Enter: `http://localhost:3000/plaid/oauth`
5. Click "Save Changes"

### ✅ Allowed Webhook URIs (Developers → Webhooks)
Go to **Developers → Webhooks** in Plaid Dashboard:

**Development webhook (ngrok):**
- ✅ `https://abc123-xyz456.ngrok-free.app/api/plaid/webhook` ← **Update with YOUR ngrok URL**

**Production webhook (add later):**
- ⏰ `https://yourdomain.com/api/plaid/webhook`

**To update webhook:**
1. Go to **Developers → Webhooks**
2. Click **Edit** on existing webhook (or **Add webhook**)
3. Enter your ngrok URL: `https://YOUR-NGROK-URL.ngrok-free.app/api/plaid/webhook`
4. Click "Save"

### ✅ Products Enabled (Team Settings → Products)
**Verify these are checked:**
- ✅ **Auth** - Account/routing numbers
- ✅ **Transactions** - Bank transactions ⚠️ **CRITICAL**
- ✅ **Identity** - Account holder info ⚠️ **REQUIRED**
- ✅ **Balance** - Real-time balances
- ✅ **Accounts** - Account metadata
- 🔶 **Liabilities** - Optional (credit cards, loans)
- 🔶 **Investments** - Optional (brokerage accounts)

---

## 📦 Step 6: Install Dependencies

```bash
# Install Plaid SDK
pnpm install plaid

# Or if using npm:
npm install plaid

# Or if using yarn:
yarn add plaid
```

**Verify installation:**
```bash
pnpm list plaid
# Should show: plaid@X.X.X
```

---

## 🧪 Step 7: Test the Integration

### Start Dev Server:

```bash
# Terminal 1: Start ngrok (leave this running)
ngrok http 3000

# Terminal 2: Start dev server
pnpm dev

# Visit http://localhost:3000
```

**Verify server is running:**
```bash
# In Terminal 3, test API endpoints:
curl http://localhost:3000/api/plaid/link-token -X POST \
  -H "Content-Type: application/json" \
  -d '{}' | jq

# Expected: {"link_token":"link-sandbox-xxx","expiration":"..."}
```

### 🎯 Plaid Sandbox Test Credentials

Use these credentials in Plaid Link to test different scenarios:

| Bank | Username | Password | Accounts | Transactions | Result |
|------|----------|----------|----------|--------------|--------|
| **First Platypus Bank** | `user_good` | `pass_good` | 3 accounts | ✅ Yes | ✅ Full success |
| First Platypus Bank | `user_bad` | `pass_good` | - | - | ❌ Invalid credentials error |
| **Tartan Bank** | `user_good` | `pass_good` | 2 accounts | ✅ Yes (100+) | ✅ Success with rich data |
| Tartan Bank | `user_custom` | `pass_good` | Custom | ✅ Yes | ✅ Custom scenarios |
| **Chase** | `user_good` | `pass_good` | 3 accounts | ✅ Yes | ✅ Branded bank test |

**Recommended test flow:**
1. **First test**: Use `user_good` / `pass_good` with **First Platypus Bank**
2. **Second test**: Use `user_good` / `pass_good` with **Tartan Bank** (more transactions)
3. **Error test**: Use `user_bad` / `pass_good` to test error handling

---

## 🔄 Step 8: Complete Testing Flow

1. **Connect Account**: 
   - Click "Connect Bank Account"
   - Select "First Platypus Bank"
   - Login: `user_good` / `pass_good`
   - Select checking account
   - Click "Continue"

2. **Sync Transactions**:
   - API automatically fetches last 30 days of transactions
   - Transactions are parsed and linked to your account

3. **Review & Edit**:
   - All transactions appear in review table
   - You can edit dates, merchants, amounts, locations
   - Add notes or categories
   - Link to specific accounts

4. **Confirm Import**:
   - Click "Confirm & Import X Transactions"
   - Data saves to database with document linkage

## Step 9: Production Deployment

When deploying to production:

1. **Generate Production Secret**:
   - Go to Plaid Dashboard → **Team Settings → Keys**
   - Switch to **Production** environment
   - Generate new Production secret
   - Save it securely

2. **Update Production Environment Variables**:
   ```bash
   PLAID_CLIENT_ID=your-production-client-id
   PLAID_SECRET=your-production-secret
   PLAID_ENV=production  # Changed from sandbox
   PLAID_WEBHOOK_URL=https://yourdomain.com/api/plaid/webhook
   PLAID_REDIRECT_URI=https://yourdomain.com/plaid/oauth
   ```

3. **Complete Plaid Application Review**:
   - Plaid requires manual approval for Production access
   - Fill out company details, use case, compliance info
   - Approval takes 1-3 business days

## Security Best Practices

✅ **Never commit .env.local** - Already in .gitignore  
✅ **Rotate secrets regularly** - Every 90 days  
✅ **Use different secrets per environment** - Sandbox vs Production  
✅ **Store production secrets in secure vault** - AWS Secrets Manager, 1Password, etc.  
✅ **Enable webhook signature verification** - Prevent spoofing  
✅ **Use HTTPS only in production** - Required by Plaid  

## Troubleshooting

### Error: "Invalid client_id or secret"
- ✅ Check `.env.local` has correct credentials
- ✅ Delete old secret from Plaid Dashboard
- ✅ Restart dev server after changing .env.local

### Error: "Webhook URL unreachable"
- ✅ Verify ngrok is running: `ngrok http 3000`
- ✅ Update PLAID_WEBHOOK_URL with ngrok HTTPS URL
- ✅ Update Plaid Dashboard webhook endpoint

### Error: "Product not enabled"
- ✅ Go to Plaid Dashboard → **Team Settings → Products**
- ✅ Enable required products: Transactions, Auth, Identity

### Transactions not syncing
- ✅ Check webhook logs: `/api/plaid/webhook`
- ✅ Verify access token is valid
- ✅ Check Plaid API logs in Dashboard

## API Endpoints Created

- `POST /api/plaid/link-token` - Generate Link token for Plaid Link flow
- `POST /api/plaid/exchange` - Exchange public token for access token
- `POST /api/plaid/webhook` - Handle Plaid webhooks (transactions updates)
- `GET /api/plaid/accounts` - Fetch linked accounts
- `GET /api/plaid/transactions` - Fetch transactions for review
- `POST /api/plaid/sync` - Manually trigger transaction sync

## Support

- 📚 Plaid Docs: https://plaid.com/docs/
- 🔧 Plaid Dashboard: https://dashboard.plaid.com
- 💬 Plaid Support: https://dashboard.plaid.com/support/new

---

You're all set! 🚀
