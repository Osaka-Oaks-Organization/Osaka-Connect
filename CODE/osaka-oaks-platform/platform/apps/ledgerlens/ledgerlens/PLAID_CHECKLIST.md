# ✅ Plaid Setup Checklist - Quick Reference

Copy this checklist and check off each item as you complete it.

---

## 📋 Pre-Setup

```
[ ] Plaid Dashboard account created (https://dashboard.plaid.com)
[ ] Client ID obtained: 69e397ba200265000d4ebd6c
[ ] New secret obtained: 43b6c3351411fd15ba720390efd272
[ ] Terminal ready in project directory
```

---

## 🔐 Step 1: Credentials Setup

```
[ ] .env.local file created
[ ] PLAID_CLIENT_ID set correctly
[ ] PLAID_SECRET set to new rotated secret
[ ] PLAID_ENV set to "sandbox"
[ ] Verified .env.local contents with: cat .env.local
[ ] Old secret deleted from Plaid Dashboard
```

---

## 📦 Step 2: Enable Products in Plaid Dashboard

Go to **Team Settings → Products** and enable:

### ✅ Required (MUST have):
```
[ ] Auth - Account/routing numbers
[ ] Transactions - Bank transactions ⚠️ CRITICAL
[ ] Identity - Account holder info ⚠️ REQUIRED  
[ ] Balance - Real-time balances
[ ] Accounts - Account metadata
```

### 🔶 Optional (Recommended):
```
[ ] Liabilities - Credit cards, loans (recommended)
[ ] Investments - Brokerage accounts (optional)
[ ] Assets - Asset reports (optional)
```

**How to check:**
1. Go to https://dashboard.plaid.com/team/products
2. Scroll through product cards
3. Verify each has "Enabled" badge or green checkmark

---

## 🔌 Step 3: Ngrok Setup (Local Dev)

```
[ ] ngrok installed: npm install -g ngrok
[ ] ngrok authenticated with auth token
[ ] ngrok started: ngrok http 3000
[ ] HTTPS URL copied (e.g., https://abc123.ngrok-free.app)
[ ] .env.local updated with ngrok webhook URL
[ ] Plaid Dashboard webhook updated with ngrok URL
[ ] Webhook test successful: curl test returned {"received":true}
```

---

## ✅ Step 4: Plaid Dashboard Configuration

### Developers → API
```
[ ] Redirect URI added: http://localhost:3000/plaid/oauth
[ ] Redirect URI saved
```

### Developers → Link
```
[ ] Use case selected: Personal Financial Management
[ ] Company name set: LedgerLens
[ ] Logo uploaded (optional)
```

### Developers → Webhooks
```
[ ] Webhook endpoint set to ngrok URL
[ ] Webhook endpoint saved
[ ] Webhook shows "Active" status
```

---

## 📦 Step 5: Install Dependencies

```
[ ] Plaid SDK installed: pnpm install plaid
[ ] Installation verified: pnpm list plaid
[ ] No errors in package.json
```

---

## 🧪 Step 6: Test the Integration

### Terminal Setup
```
[ ] Terminal 1: ngrok running (ngrok http 3000)
[ ] Terminal 2: Dev server running (pnpm dev)
[ ] Server accessible at http://localhost:3000
```

### API Endpoint Tests
```
[ ] Test link token: curl http://localhost:3000/api/plaid/link-token
[ ] Test returns link_token successfully
[ ] No errors in dev server logs
```

### Plaid Link Flow Test
```
[ ] Navigate to http://localhost:3000/workspace/documents
[ ] Click "Connect Bank Account" button
[ ] Plaid Link modal opens
[ ] Select "First Platypus Bank"
[ ] Login: user_good / pass_good
[ ] Select all accounts
[ ] Click "Continue"
[ ] Success message appears
[ ] Accounts listed in UI
```

### Transaction Sync Test
```
[ ] Transactions automatically fetched (check logs)
[ ] Transaction count displayed (e.g., "Fetched 25 transactions")
[ ] No errors in console
```

### Review Interface Test
```
[ ] Transaction review table appears
[ ] All transactions visible
[ ] Military dates displayed (YYYY-MM-DD)
[ ] Merchant names populated
[ ] Locations shown
[ ] Amounts color-coded (red/green)
```

### Edit Functionality Test
```
[ ] Click a date field → Opens editor
[ ] Edit date → Saves successfully
[ ] Click merchant field → Opens editor
[ ] Invalid input shows red error
[ ] Valid input saves with green checkmark
```

### Import Flow Test
```
[ ] Check/uncheck transactions
[ ] Dismiss a transaction (trash icon)
[ ] Undo dismiss (checkmark icon)
[ ] Summary updates correctly
[ ] Click "Confirm & Import" button
[ ] Success message appears
[ ] Transactions saved to database
```

---

## 🚨 Common Issues Checklist

If something doesn't work, check these:

### "Invalid credentials" Error
```
[ ] PLAID_CLIENT_ID correct in .env.local
[ ] PLAID_SECRET correct (new rotated secret)
[ ] PLAID_ENV set to "sandbox"
[ ] Old secret deleted from Dashboard
[ ] Dev server restarted after .env change
```

### "Product not enabled" Error
```
[ ] Transactions product enabled in Dashboard
[ ] Identity product enabled in Dashboard
[ ] Waited 30 seconds after enabling
[ ] Dashboard shows "Enabled" badge on product cards
```

### "Webhook unreachable" Error
```
[ ] ngrok is running
[ ] ngrok URL is HTTPS (not HTTP)
[ ] .env.local has correct ngrok URL
[ ] Plaid Dashboard has correct ngrok URL
[ ] /api/plaid/webhook added to ngrok URL
[ ] Webhook test returns {"received":true}
```

### "No transactions returned"
```
[ ] Transactions product enabled
[ ] Using correct test credentials (user_good/pass_good)
[ ] Selected accounts with transactions
[ ] Date range is last 30 days
[ ] Checked dev server logs for errors
```

### "Link won't open"
```
[ ] Redirect URI correct in Dashboard
[ ] Browser allows popups
[ ] No JS errors in browser console
[ ] Link token generated successfully
[ ] Tried clearing browser cache
```

---

## ✅ Final Verification

**Run this complete test:**

1. **Fresh start**:
   ```bash
   [ ] Kill all processes: pkill -f "ngrok|next"
   [ ] Start ngrok: ngrok http 3000
   [ ] Start dev: pnpm dev
   ```

2. **Connect bank**:
   ```
   [ ] Visit http://localhost:3000
   [ ] Connect "First Platypus Bank"
   [ ] Login: user_good / pass_good
   [ ] Verify 3 accounts linked
   ```

3. **Review transactions**:
   ```
   [ ] Transaction table appears
   [ ] 25+ transactions loaded
   [ ] Edit a merchant name
   [ ] Edit an amount
   [ ] Dismiss a transaction
   ```

4. **Import**:
   ```
   [ ] Select 20 transactions
   [ ] Click "Confirm & Import"
   [ ] Success message appears
   [ ] Data in database
   ```

---

## 🎉 Success Criteria

**You're done when:**
```
✅ .env.local created with correct credentials
✅ Transactions product enabled in Plaid Dashboard
✅ Identity product enabled in Plaid Dashboard
✅ ngrok running with HTTPS URL
✅ Webhook URL updated in Dashboard
✅ Dev server running without errors
✅ Can connect to Plaid test bank
✅ Transactions sync automatically
✅ Can edit transaction fields
✅ Can import transactions to database
✅ No errors in browser console or server logs
```

---

## 📞 Need Help?

- **Plaid Dashboard**: https://dashboard.plaid.com
- **Plaid Support**: https://dashboard.plaid.com/support/new
- **Plaid Docs**: https://plaid.com/docs/
- **Status Page**: https://status.plaid.com/

**Debug commands:**
```bash
# Check .env.local
cat .env.local | grep PLAID

# Check ngrok status
curl http://localhost:4040/api/tunnels | jq

# Test API
curl http://localhost:3000/api/plaid/link-token | jq

# Check logs
tail -f ~/Library/Logs/ledgerlens/*.log
```
