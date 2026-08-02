# Plaid Integration Setup Guide

## Step 1: Create .env.local File

In your terminal, run this command from the `ledgerlens` directory:

```bash
cat > .env.local << 'EOF'
# Plaid API Credentials (Sandbox)
PLAID_CLIENT_ID=69e397ba200265000d4ebd6c
PLAID_SECRET=43b6c3351411fd15ba720390efd272
PLAID_ENV=sandbox
PLAID_API_VERSION=2020-09-14

# Plaid Configuration
PLAID_PRODUCTS=auth,transactions,identity,balance,accounts
PLAID_COUNTRY_CODES=US
PLAID_REDIRECT_URI=http://localhost:3000/plaid/oauth
PLAID_WEBHOOK_URL=http://localhost:3000/api/plaid/webhook

# Database
DATABASE_URL=postgresql://user:password@localhost:5432/ledgerlens

# NextAuth
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your-secret-key-change-this-in-production
EOF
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

### Link Customization
- ✅ Use case: **Personal Financial Management**
- ✅ Company name: Your company name
- ✅ Logo: Optional

### Allowed Redirect URIs
- ✅ `http://localhost:3000/plaid/oauth`
- ✅ Add production URL later: `https://yourdomain.com/plaid/oauth`

### Allowed Webhook URIs
- ✅ `https://abc123.ngrok-free.app/api/plaid/webhook` (dev)
- ✅ Add production URL later: `https://yourdomain.com/api/plaid/webhook`

### Products
- ✅ Enable **Transactions** (required)
- ✅ Enable **Auth** (account/routing numbers)
- ✅ Enable **Identity** (account holder info)
- ✅ Enable **Balance** (real-time balances)
- ✅ Enable **Accounts** (account metadata)

## Step 6: Install Dependencies

```bash
pnpm install plaid
```

## Step 7: Test the Integration

```bash
# Start dev server
pnpm dev

# Visit http://localhost:3000/workspace/documents
# Click "Connect Bank Account"
```

### Plaid Sandbox Test Credentials

| Bank | Username | Password | Result |
|------|----------|----------|--------|
| First Platypus Bank | `user_good` | `pass_good` | ✅ Success |
| First Platypus Bank | `user_bad` | `pass_good` | ❌ Invalid credentials |
| Tartan Bank | `user_good` | `pass_good` | ✅ Success with transactions |

## Step 8: Testing the Flow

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
